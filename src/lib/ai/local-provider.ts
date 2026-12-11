import {
  LOCAL_MODEL_MANIFEST,
  type LocalModelManifest,
} from "@/lib/ai/local-model-manifest";
import {
  LocalModelError,
  localModelStore,
  type LocalModelProgress,
  type LocalModelStatus,
  type LocalModelStore,
} from "@/lib/ai/local-model-store";
import type {
  WorkerRequest,
  WorkerResponse,
} from "@/lib/ai/local-worker-protocol";
import {
  AIError,
  type AIAnalysis,
  type AnalyzeInput,
  type AnalyzeOptions,
  type VisionProvider,
} from "@/lib/ai/types";

export type LocalProviderState =
  | "checking"
  | "unsupported"
  | "not_installed"
  | "installed"
  | "installing"
  | "loading"
  | "ready"
  | "error";

export interface LocalLoadProgress {
  file: string;
  progress: number;
  loaded: number;
  total: number;
}

export interface LocalProviderStatus {
  state: LocalProviderState;
  installed: boolean;
  available: boolean;
  loading: boolean;
  modelId: string;
  modelName: string;
  languages: readonly string[];
  installedAt: string | null;
  totalBytes: number;
  cacheName: string;
  errorCode: string | null;
  errorMessage: string | null;
  installProgress: LocalModelProgress | null;
  loadProgress: LocalLoadProgress | null;
  device: LocalModelStatus["device"] | null;
  storage: LocalModelStatus["storage"] | null;
}

export interface LocalWorkerLike {
  postMessage: (message: WorkerRequest, transfer?: Transferable[]) => void;
  terminate: () => void;
  onmessage: ((event: MessageEvent<WorkerResponse>) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
}

export interface LocalProviderOptions {
  store?: LocalModelStore;
  manifest?: LocalModelManifest;
  createWorker?: () => LocalWorkerLike;
  /** Override for tests; defaults to the site's own /ort/ assets. */
  wasmBaseUrl?: string;
}

interface PendingRequest {
  resolve: (text: string) => void;
  reject: (error: unknown) => void;
  signal?: AbortSignal;
  onAbort?: () => void;
}

const LOAD_TIMEOUT_MS = 5 * 60 * 1000;

function defaultCreateWorker(): LocalWorkerLike {
  if (typeof Worker === "undefined") {
    throw new AIError(
      "local_unavailable",
      "Web Workers are not available in this browser.",
    );
  }
  return new Worker(new URL("./local-inference.worker.ts", import.meta.url), {
    type: "module",
  }) as unknown as LocalWorkerLike;
}

export class LocalVisionProvider implements VisionProvider {
  readonly mode = "local" as const;
  private readonly store: LocalModelStore;
  private readonly manifest: LocalModelManifest;
  private readonly createWorker: () => LocalWorkerLike;
  private readonly wasmBaseUrl: string;
  private readonly listeners = new Set<() => void>();
  private readonly pending = new Map<number, PendingRequest>();
  private worker: LocalWorkerLike | null = null;
  private workerReady = false;
  private loadPromise: Promise<void> | null = null;
  private loadResolve: (() => void) | null = null;
  private loadReject: ((error: unknown) => void) | null = null;
  private loadTimer: ReturnType<typeof setTimeout> | null = null;
  private nextRequestId = 1;
  private storeStatus: LocalModelStatus | null = null;
  private status: LocalProviderStatus;

  constructor(options: LocalProviderOptions = {}) {
    this.store = options.store ?? localModelStore;
    this.manifest = options.manifest ?? LOCAL_MODEL_MANIFEST;
    this.createWorker = options.createWorker ?? defaultCreateWorker;
    this.wasmBaseUrl =
      options.wasmBaseUrl ??
      (typeof location !== "undefined"
        ? new URL("/ort/", location.origin).href
        : "/ort/");
    this.status = this.baseStatus("checking");
  }

  private baseStatus(state: LocalProviderState): LocalProviderStatus {
    const storeStatus = this.storeStatus;
    return {
      state,
      installed: storeStatus?.installed ?? false,
      available: state === "ready",
      loading: state === "loading",
      modelId: this.manifest.id,
      modelName: this.manifest.name,
      languages: this.manifest.languages,
      installedAt: storeStatus?.installedAt ?? null,
      totalBytes: storeStatus?.totalBytes ?? 0,
      cacheName: this.manifest.cacheName,
      errorCode: storeStatus?.errorCode ?? null,
      errorMessage: storeStatus?.errorMessage ?? null,
      installProgress: null,
      loadProgress: null,
      device: storeStatus?.device ?? null,
      storage: storeStatus?.storage ?? null,
    };
  }

  private setStatus(
    state: LocalProviderState,
    patch: Partial<LocalProviderStatus> = {},
  ): void {
    this.status = {
      ...this.baseStatus(state),
      ...patch,
      state,
      installed: patch.installed ?? this.storeStatus?.installed ?? false,
      available: state === "ready",
      loading: state === "loading",
    };
    this.listeners.forEach((listener) => listener());
  }

  getStatus(): LocalProviderStatus {
    return this.status;
  }

  isInstalled(): boolean {
    return this.storeStatus?.installed === true;
  }

  isAvailable(): boolean {
    return this.status.state === "ready" && this.workerReady;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  async refreshStatus(): Promise<LocalProviderStatus> {
    if (this.status.state === "installing" || this.status.state === "ready") {
      return this.status;
    }
    if (this.status.state === "loading") {
      return this.status;
    }

    let next: LocalModelStatus;
    try {
      next = await this.store.getStatus();
    } catch (error) {
      this.setStatus("error", {
        errorCode:
          error instanceof LocalModelError ? error.code : "storage_error",
        errorMessage:
          error instanceof Error
            ? error.message
            : "The on-device model status could not be read.",
      });
      return this.status;
    }

    this.storeStatus = next;
    if (next.state === "installed") {
      this.setStatus("installed");
    } else if (next.state === "unsupported") {
      this.setStatus("unsupported", {
        errorCode: next.errorCode,
        errorMessage: next.errorMessage,
      });
    } else if (next.state === "error") {
      this.setStatus("error", {
        errorCode: next.errorCode,
        errorMessage: next.errorMessage,
      });
    } else {
      this.setStatus("not_installed");
    }
    return this.status;
  }

  async install(options: {
    signal?: AbortSignal;
    onProgress?: (progress: LocalModelProgress) => void;
  } = {}): Promise<LocalProviderStatus> {
    if (this.status.state === "installing") {
      return this.status;
    }

    this.setStatus("installing", { installProgress: null });
    try {
      const next = await this.store.install({
        signal: options.signal,
        onProgress: (progress) => {
          this.setStatus("installing", { installProgress: progress });
          options.onProgress?.(progress);
        },
      });
      this.storeStatus = next;
      this.setStatus("installed", { installProgress: null });
      return this.status;
    } catch (error) {
      if (error instanceof LocalModelError && error.code === "cancelled") {
        this.storeStatus = await this.store.getStatus();
        this.setStatus(this.storeStatus.installed ? "installed" : "not_installed", {
          installProgress: null,
        });
        throw error;
      }
      this.setStatus("error", {
        errorCode:
          error instanceof LocalModelError ? error.code : "storage_error",
        errorMessage:
          error instanceof Error
            ? error.message
            : "The model could not be installed.",
        installProgress: null,
      });
      throw error;
    }
  }

  async remove(): Promise<void> {
    this.disposeSync();
    await this.store.remove();
    this.storeStatus = await this.store.getStatus();
    this.setStatus("not_installed");
  }

  async verify(): Promise<{ ok: boolean; failed: string[] }> {
    return this.store.verify();
  }

  /** Load an installed model into memory without running an analysis. */
  async ensureReady(signal?: AbortSignal): Promise<void> {
    await this.waitForReady(signal);
  }

  private async waitForReady(signal?: AbortSignal): Promise<void> {
    if (this.status.state === "ready" && this.workerReady && this.worker) {
      return;
    }
    if (this.loadPromise) {
      await this.loadPromise;
      return;
    }

    if (!this.isInstalled()) {
      await this.refreshStatus();
    }
    if (!this.isInstalled()) {
      throw new AIError(
        "local_unavailable",
        "On-device analysis is not installed on this device.",
      );
    }

    this.setStatus("loading", { loadProgress: null });
    let worker: LocalWorkerLike;
    try {
      worker = this.createWorker();
    } catch (error) {
      this.setStatus("error", {
        errorCode: "local_model_error",
        errorMessage:
          error instanceof Error
            ? error.message
            : "The inference worker could not be started.",
      });
      throw new AIError(
        "local_model_error",
        "The inference worker could not be started.",
      );
    }

    this.worker = worker;
    this.workerReady = false;
    worker.onmessage = (event) => this.handleWorkerMessage(event.data);
    worker.onerror = (event) => {
      this.failLoad(event.message || "The inference worker crashed.");
    };

    this.loadPromise = new Promise<void>((resolve, reject) => {
      this.loadResolve = resolve;
      this.loadReject = reject;
      this.loadTimer = setTimeout(() => {
        this.failLoad("The on-device model took too long to load.");
      }, LOAD_TIMEOUT_MS);

      if (signal?.aborted) {
        this.cancelLoading();
        return;
      }
      const onAbort = () => this.cancelLoading();
      signal?.addEventListener("abort", onAbort, { once: true });

      try {
        worker.postMessage({
          type: "init",
          cacheName: this.manifest.cacheName,
          modelId: this.manifest.id,
          wasmBaseUrl: this.wasmBaseUrl,
        });
      } catch (error) {
        this.failLoad(
          error instanceof Error
            ? error.message
            : "The inference worker could not be initialised.",
        );
      }
    });

    try {
      await this.loadPromise;
    } finally {
      this.loadPromise = null;
    }
  }

  private handleWorkerMessage(message: WorkerResponse): void {
    if (!message || typeof message !== "object") return;

    switch (message.type) {
      case "loading":
        this.setStatus("loading");
        return;
      case "progress":
        this.setStatus("loading", {
          loadProgress: {
            file: message.file,
            progress: message.progress,
            loaded: message.loaded,
            total: message.total,
          },
        });
        return;
      case "ready": {
        this.clearLoadTimer();
        this.workerReady = true;
        const resolve = this.loadResolve;
        this.loadResolve = null;
        this.loadReject = null;
        this.setStatus("ready", { loadProgress: null });
        resolve?.();
        return;
      }
      case "result": {
        const pending = this.pending.get(message.requestId);
        if (!pending) return;
        this.pending.delete(message.requestId);
        this.detachAbort(pending);
        pending.resolve(message.text);
        return;
      }
      case "error": {
        const error = new AIError(
          message.code ?? "local_model_error",
          message.message,
        );
        if (message.requestId !== undefined) {
          const pending = this.pending.get(message.requestId);
          if (!pending) return;
          this.pending.delete(message.requestId);
          this.detachAbort(pending);
          pending.reject(error);
          return;
        }
        this.failLoad(message.message, message.code ?? "local_model_error");
        return;
      }
      default:
        return;
    }
  }

  private detachAbort(pending: PendingRequest): void {
    if (pending.signal && pending.onAbort) {
      pending.signal.removeEventListener("abort", pending.onAbort);
    }
  }

  private clearLoadTimer(): void {
    if (this.loadTimer) {
      clearTimeout(this.loadTimer);
      this.loadTimer = null;
    }
  }

  private failLoad(
    message: string,
    code: "local_model_error" | "local_unavailable" = "local_model_error",
  ): void {
    this.clearLoadTimer();
    const reject = this.loadReject;
    this.loadResolve = null;
    this.loadReject = null;
    this.workerReady = false;
    this.terminateWorker();
    this.setStatus("error", {
      errorCode: code,
      errorMessage: message,
      loadProgress: null,
    });
    reject?.(new AIError(code, message));
    this.rejectPending(new AIError(code, message));
  }

  private cancelLoading(): void {
    this.clearLoadTimer();
    const reject = this.loadReject;
    this.loadResolve = null;
    this.loadReject = null;
    this.workerReady = false;
    this.terminateWorker();
    this.setStatus(this.isInstalled() ? "installed" : "not_installed", {
      loadProgress: null,
    });
    reject?.(
      new AIError("provider_timeout", "The on-device request was cancelled."),
    );
  }

  private rejectPending(error: AIError): void {
    for (const [id, pending] of this.pending) {
      this.pending.delete(id);
      this.detachAbort(pending);
      pending.reject(error);
    }
  }

  private terminateWorker(): void {
    const worker = this.worker;
    this.worker = null;
    if (worker) {
      try {
        worker.terminate();
      } catch {
        // Terminating an already-closed worker is harmless.
      }
    }
  }

  private disposeSync(): void {
    this.clearLoadTimer();
    this.workerReady = false;
    this.terminateWorker();
  }

  async analyze(
    input: AnalyzeInput,
    options: AnalyzeOptions = {},
  ): Promise<AIAnalysis> {
    if (options.signal?.aborted) {
      throw new AIError("provider_timeout", "The request was cancelled.");
    }

    try {
      await this.waitForReady(options.signal);
    } catch (error) {
      if (error instanceof AIError) throw error;
      throw new AIError(
        "local_model_error",
        "The on-device model could not be loaded.",
      );
    }

    if (options.signal?.aborted) {
      throw new AIError("provider_timeout", "The request was cancelled.");
    }
    if (!this.worker || !this.workerReady) {
      throw new AIError(
        "local_unavailable",
        "On-device analysis is not ready on this device.",
      );
    }

    const requestId = this.nextRequestId++;
    const bytes = input.image.bytes.slice().buffer;
    const result = await new Promise<string>((resolve, reject) => {
      const pending: PendingRequest = {
        resolve,
        reject,
        signal: options.signal,
      };
      if (options.signal) {
        pending.onAbort = () => {
          if (!this.pending.has(requestId)) return;
          this.pending.delete(requestId);
          this.detachAbort(pending);
          this.cancelLoading();
          reject(new AIError("provider_timeout", "The request was cancelled."));
        };
        options.signal.addEventListener("abort", pending.onAbort, {
          once: true,
        });
      }
      this.pending.set(requestId, pending);
      try {
        this.worker?.postMessage(
          {
            type: "analyze",
            requestId,
            bytes,
            mimeType: input.image.mimeType,
          },
          [bytes],
        );
      } catch {
        this.pending.delete(requestId);
        this.detachAbort(pending);
        this.cancelLoading();
        reject(new AIError("local_model_error", "On-device inference failed."));
      }
    });

    return {
      description: result.trim(),
      language: "en",
      provider: "local",
      model: this.manifest.name,
      noticeCode: input.language === "ha" ? "local_english_only" : undefined,
    };
  }

  async dispose(): Promise<void> {
    this.disposeSync();
    this.rejectPending(
      new AIError("provider_timeout", "The on-device request was cancelled."),
    );
    this.setStatus(this.isInstalled() ? "installed" : "not_installed");
  }
}

/** Shared provider instance; installation is still explicitly user-driven. */
export const localProvider = new LocalVisionProvider();
