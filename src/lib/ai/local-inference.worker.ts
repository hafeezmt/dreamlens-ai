/**
 * Dedicated inference worker.
 *
 * Keeping Transformers.js off the main thread means:
 *  - the camera preview and screen reader stay responsive while a caption is
 *    generated;
 *  - cancelling an analysis can terminate the worker and release its WASM
 *    memory immediately;
 *  - a crashed model cannot take the whole interface down.
 */

import { LOCAL_MODEL_MANIFEST } from "@/lib/ai/local-model-manifest";
import type {
  WorkerAnalyzeMessage,
  WorkerInitMessage,
  WorkerRequest,
  WorkerResponse,
} from "@/lib/ai/local-worker-protocol";

type CaptionOutput =
  | { generated_text?: string }
  | Array<{ generated_text?: string }>;

type Captioner = (
  image: Blob,
  options?: Record<string, unknown>,
) => Promise<CaptionOutput>;

type DisposableCaptioner = Captioner & { dispose?: () => Promise<void> };

interface WorkerScope {
  postMessage: (message: WorkerResponse) => void;
  onmessage: ((event: MessageEvent<WorkerRequest>) => void) | null;
  close: () => void;
}

const scope = self as unknown as WorkerScope;

let captioner: DisposableCaptioner | null = null;
let initPromise: Promise<DisposableCaptioner> | null = null;
let initConfig: WorkerInitMessage | null = null;
let requestQueue: Promise<void> = Promise.resolve();

function post(message: WorkerResponse): void {
  scope.postMessage(message);
}

async function initialise(config: WorkerInitMessage): Promise<DisposableCaptioner> {
  if (captioner) return captioner;
  if (initPromise) return initPromise;
  initConfig = config;
  post({ type: "loading" });

  initPromise = (async () => {
    const { env, pipeline, LogLevel } = await import("@huggingface/transformers");

    // The installer has already placed every required file in Cache Storage.
    // Transformers.js requires one source to be enabled; local-file access is
    // harmless in a browser and remote loading stays disabled, so inference
    // reads the verified cache and can never fall back to the network.
    env.allowRemoteModels = false;
    env.allowLocalModels = true;
    env.useBrowserCache = true;
    env.useWasmCache = true;
    env.cacheKey = config.cacheName;
    env.logLevel = LogLevel.ERROR;

    const wasmBase = config.wasmBaseUrl.endsWith("/")
      ? config.wasmBaseUrl
      : `${config.wasmBaseUrl}/`;
    const onnxEnv = env.backends.onnx as unknown as {
      wasm?: Record<string, unknown>;
    };
    const wasm = onnxEnv.wasm ?? {};
    wasm.wasmPaths = {
      wasm: `${wasmBase}ort-wasm-simd-threaded.asyncify.wasm`,
      mjs: `${wasmBase}ort-wasm-simd-threaded.asyncify.mjs`,
    };
    // Threads require cross-origin isolation. Single-threaded WASM works on a
    // normal HTTPS page and on localhost.
    wasm.numThreads = 1;
    wasm.proxy = false;
    wasm.simd = true;
    onnxEnv.wasm = wasm;

    const pipe = await pipeline("image-to-text", config.modelId, {
      device: "wasm",
      dtype: "q8",
      progress_callback: (event: {
        status?: string;
        file?: string;
        progress?: number;
        loaded?: number;
        total?: number;
      }) => {
        if (event?.status === "progress" && event.file) {
          post({
            type: "progress",
            file: event.file,
            progress: event.progress ?? 0,
            loaded: event.loaded ?? 0,
            total: event.total ?? 0,
          });
        }
      },
    });

    captioner = pipe as unknown as DisposableCaptioner;
    post({ type: "ready" });
    return captioner;
  })();

  try {
    return await initPromise;
  } catch (error) {
    initPromise = null;
    captioner = null;
    post({
      type: "error",
      message:
        error instanceof Error
          ? error.message
          : "The on-device model could not be loaded.",
      code: "local_model_error",
    });
    throw error;
  }
}

async function describe(message: WorkerAnalyzeMessage): Promise<void> {
  const startedAt = performance.now();
  try {
    if (!initConfig) {
      throw new Error("The on-device model has not been initialised.");
    }
    const pipe = await initialise(initConfig);
    const blob = new Blob([message.bytes], { type: message.mimeType });
    const output = await pipe(blob, {
      max_new_tokens: message.maxNewTokens ?? 40,
      num_beams: 1,
      do_sample: false,
    });
    const first = Array.isArray(output) ? output[0] : output;
    const text = first?.generated_text?.trim();
    if (!text) {
      throw new Error("The on-device model returned an empty description.");
    }
    post({
      type: "result",
      requestId: message.requestId,
      text,
      durationMs: Math.round(performance.now() - startedAt),
    });
  } catch (error) {
    post({
      type: "error",
      requestId: message.requestId,
      message:
        error instanceof Error
          ? error.message
          : "On-device inference failed.",
      code: "local_model_error",
    });
  }
}

async function dispose(): Promise<void> {
  try {
    if (captioner?.dispose) {
      await captioner.dispose();
    }
  } catch {
    // Release is best-effort; terminating the worker frees the memory anyway.
  } finally {
    captioner = null;
    initPromise = null;
    post({ type: "disposed" });
    scope.close();
  }
}

scope.onmessage = (event) => {
  const message = event.data;
  if (!message || typeof message !== "object") return;

  if (message.type === "init") {
    void initialise(message).catch(() => {
      // The error has already been reported to the main thread.
    });
    return;
  }

  if (message.type === "analyze") {
    requestQueue = requestQueue
      .then(() => describe(message))
      .catch(() => {
        // describe() reports its own error.
      });
    return;
  }

  if (message.type === "dispose") {
    void dispose();
  }
};

export const WORKER_MODEL_ID = LOCAL_MODEL_MANIFEST.id;
