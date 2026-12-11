import type { InferenceSession } from "onnxruntime-web";

import {
  AIError,
  type AIAnalysis,
  type AnalyzeInput,
  type AnalyzeOptions,
  type VisionProvider,
} from "@/lib/ai/types";

export type LocalProviderState =
  | "unconfigured"
  | "idle"
  | "loading"
  | "ready"
  | "error"
  | "adapter_missing";

export interface LocalProviderStatus {
  state: LocalProviderState;
  available: boolean;
  modelUrl: string | null;
  /** Technical detail for developers; never shown as the only user feedback. */
  detail?: string;
}

/**
 * A model-specific adapter is required for real on-device image understanding.
 * It must transform the captured image into the model's input tensor, run the
 * session, and decode the generated tokens. DreamLens intentionally ships
 * without an adapter until a compatible vision-language model has been tested
 * on real devices; without one, the provider stays unavailable and never
 * invents a description.
 */
export interface LocalVisionAdapter {
  readonly name: string;
  describe(
    session: unknown,
    input: { image: Uint8Array; mimeType: string; language: string },
  ): Promise<string>;
}

export interface LocalOrtRuntime {
  InferenceSession: {
    create: (
      url: string,
      options?: InferenceSession.SessionOptions,
    ) => Promise<unknown>;
  };
}

export interface LocalProviderOptions {
  modelUrl?: string | null;
  adapter?: LocalVisionAdapter;
  loadRuntime?: () => Promise<LocalOrtRuntime>;
}

export function readLocalModelUrl(
  env: Record<string, string | undefined> = process.env,
): string | null {
  const url = env.NEXT_PUBLIC_DREAMLENS_LOCAL_MODEL_URL?.trim();
  return url || null;
}

export class LocalVisionProvider implements VisionProvider {
  readonly mode = "local" as const;
  private readonly modelUrl: string | null;
  private readonly adapter?: LocalVisionAdapter;
  private readonly loadRuntime: NonNullable<LocalProviderOptions["loadRuntime"]>;
  private session: unknown = null;
  private state: LocalProviderState;
  private detail?: string;
  private loadPromise: Promise<void> | null = null;

  constructor(options: LocalProviderOptions = {}) {
    this.modelUrl =
      options.modelUrl === undefined ? readLocalModelUrl() : options.modelUrl;
    this.adapter = options.adapter;
    this.loadRuntime = options.loadRuntime ?? defaultLoadRuntime;

    if (!this.modelUrl) {
      this.state = "unconfigured";
    } else if (!this.adapter) {
      this.state = "adapter_missing";
      this.detail =
        "A local model URL is configured, but no model adapter is installed.";
    } else {
      this.state = "idle";
    }
  }

  getStatus(): LocalProviderStatus {
    return {
      state: this.state,
      available: this.state === "ready",
      modelUrl: this.modelUrl,
      detail: this.detail,
    };
  }

  isAvailable(): boolean {
    return this.state === "ready" && this.session !== null;
  }

  /**
   * Load the ONNX model explicitly. Models are never downloaded automatically:
   * the user or developer must configure a URL and trigger loading.
   */
  async load(): Promise<void> {
    if (this.state === "ready") {
      return;
    }
    if (!this.modelUrl) {
      throw new AIError(
        "local_unavailable",
        "No local model is configured on this device.",
      );
    }
    if (!this.adapter) {
      throw new AIError(
        "local_unavailable",
        "No local model adapter is installed for on-device inference.",
      );
    }
    if (this.loadPromise) {
      return this.loadPromise;
    }

    this.state = "loading";
    this.detail = undefined;
    this.loadPromise = (async () => {
      try {
        const runtime = await this.loadRuntime();
        this.session = await runtime.InferenceSession.create(this.modelUrl!, {
          executionProviders: ["wasm"],
          graphOptimizationLevel: "all",
        });
        this.state = "ready";
      } catch (error) {
        this.session = null;
        this.state = "error";
        this.detail = error instanceof Error ? error.message : "Unknown error";
        throw new AIError(
          "local_model_error",
          "The on-device model could not be loaded.",
        );
      } finally {
        this.loadPromise = null;
      }
    })();

    return this.loadPromise;
  }

  async analyze(
    input: AnalyzeInput,
    options: AnalyzeOptions = {},
  ): Promise<AIAnalysis> {
    if (this.state === "loading") {
      throw new AIError(
        "local_loading",
        "The on-device model is still loading.",
      );
    }
    if (!this.isAvailable() || !this.adapter) {
      throw new AIError(
        "local_unavailable",
        "On-device analysis is not available on this device.",
      );
    }
    if (options.signal?.aborted) {
      throw new AIError("provider_timeout", "The request was cancelled.");
    }

    try {
      const description = await this.adapter.describe(this.session, {
        image: input.image.bytes,
        mimeType: input.image.mimeType,
        language: input.language,
      });
      const trimmed = description.trim();
      if (!trimmed) {
        throw new AIError(
          "local_model_error",
          "The on-device model returned an empty description.",
        );
      }
      return {
        description: trimmed,
        language: input.language,
        provider: "local",
        model: this.adapter.name,
      };
    } catch (error) {
      if (error instanceof AIError) {
        throw error;
      }
      throw new AIError(
        "local_model_error",
        "On-device inference failed.",
      );
    }
  }

  async dispose(): Promise<void> {
    const session = this.session as { release?: () => Promise<void> } | null;
    this.session = null;
    this.state = this.modelUrl
      ? this.adapter
        ? "idle"
        : "adapter_missing"
      : "unconfigured";
    if (session?.release) {
      try {
        await session.release();
      } catch {
        // Releasing the WASM session is best-effort.
      }
    }
  }
}

async function defaultLoadRuntime(): Promise<LocalOrtRuntime> {
  // Loaded lazily so the ONNX runtime is only fetched when a model is actually
  // configured. Next/Turbopack code-splits this dynamic import.
  const ort = await import("onnxruntime-web");
  return {
    InferenceSession: ort.InferenceSession,
  };
}

/** The local provider is opt-in; it is never treated as ready by default. */
export const localProvider = new LocalVisionProvider();
