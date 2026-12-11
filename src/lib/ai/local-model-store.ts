/**
 * Explicit, verifiable on-device model installation.
 *
 * The model is never downloaded automatically. This module downloads the pinned
 * files into Cache Storage only when the user asks for it, verifies each file's
 * SHA-256 digest, and records the installed revision. The inference worker then
 * reads exclusively from that cache, so an installed model works offline.
 */

import {
  formatBytes,
  LOCAL_MODEL_MANIFEST,
  type LocalModelFile,
  type LocalModelManifest,
} from "@/lib/ai/local-model-manifest";

export type LocalModelErrorCode =
  | "unsupported"
  | "device_unsupported"
  | "insufficient_storage"
  | "missing_runtime_assets"
  | "network_error"
  | "integrity_failed"
  | "storage_error"
  | "cancelled";

export class LocalModelError extends Error {
  readonly code: LocalModelErrorCode;

  constructor(code: LocalModelErrorCode, message: string) {
    super(message);
    this.name = "LocalModelError";
    this.code = code;
  }
}

export type LocalModelInstallState =
  | "unsupported"
  | "checking"
  | "not_installed"
  | "installing"
  | "verifying"
  | "installed"
  | "error";

export interface LocalModelProgress {
  phase: "downloading" | "verifying" | "saving";
  file: string;
  fileLoaded: number;
  fileTotal: number;
  loadedBytes: number;
  totalBytes: number;
  fraction: number;
}

export interface StorageEstimateView {
  usageBytes: number | null;
  quotaBytes: number | null;
  availableBytes: number | null;
}

export interface DeviceCapability {
  supported: boolean;
  warnings: string[];
  deviceMemoryGb: number | null;
  hardwareConcurrency: number | null;
  webAssembly: boolean;
  cacheStorage: boolean;
  cryptoSubtle: boolean;
}

export interface LocalModelStatus {
  state: LocalModelInstallState;
  installed: boolean;
  modelId: string;
  modelName: string;
  installedAt: string | null;
  totalBytes: number;
  cacheName: string;
  requiredLanguages: readonly string[];
  errorCode: LocalModelErrorCode | null;
  errorMessage: string | null;
  device: DeviceCapability;
  storage: StorageEstimateView;
}

export interface InstallLocalModelOptions {
  signal?: AbortSignal;
  onProgress?: (progress: LocalModelProgress) => void;
  /** Override for tests or a controlled deployment mirror. */
  manifest?: LocalModelManifest;
}

interface StoredModelFile extends LocalModelFile {
  /** Same-origin runtime files (ONNX Runtime Web) use their path as URL. */
  source: "model" | "runtime";
}

export interface LocalModelRecord {
  version: 1;
  modelId: string;
  revision: string;
  installedAt: string;
  verifiedAt: string;
  totalBytes: number;
  files: StoredModelFile[];
}

interface RuntimeManifestFile {
  path: string;
  bytes: number;
  sha256: string;
}

interface RuntimeManifest {
  files: RuntimeManifestFile[];
}

export interface LocalModelStoreOptions {
  manifest?: LocalModelManifest;
  cacheStorage?: CacheStorage | null;
  fetchImpl?: typeof fetch;
  hashImpl?: (bytes: Uint8Array) => Promise<string>;
  metadata?: Storage | null;
  now?: () => Date;
  origin?: string;
}

export const LOCAL_MODEL_RECORD_KEY = "dreamlens.local-model.v1";
export const LOCAL_MODEL_RECORD_VERSION = 1;

function contentTypeFor(path: string): string {
  if (path.endsWith(".json")) return "application/json";
  if (path.endsWith(".mjs") || path.endsWith(".js")) {
    return "text/javascript; charset=utf-8";
  }
  if (path.endsWith(".wasm")) return "application/wasm";
  if (path.endsWith(".onnx")) return "application/octet-stream";
  return "application/octet-stream";
}

function readNavigatorValue<T>(key: string): T | null {
  if (typeof navigator === "undefined") return null;
  const value = (navigator as unknown as Record<string, unknown>)[key];
  return value === undefined ? null : (value as T);
}

export async function sha256Hex(bytes: Uint8Array): Promise<string> {
  if (typeof crypto === "undefined" || !crypto.subtle) {
    throw new LocalModelError(
      "unsupported",
      "SHA-256 verification is not available in this browser.",
    );
  }
  // Avoid copying a multi-hundred-megabyte model file just to hash it.
  const digest = await crypto.subtle.digest(
    "SHA-256",
    bytes as unknown as BufferSource,
  );
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function isQuotaError(error: unknown): boolean {
  if (error instanceof DOMException) {
    return (
      error.name === "QuotaExceededError" ||
      error.name === "NS_ERROR_DOM_QUOTA_REACHED"
    );
  }
  return (
    error instanceof Error &&
    /quota/i.test(`${error.name} ${error.message}`)
  );
}

export class LocalModelStore {
  readonly manifest: LocalModelManifest;
  private readonly cacheStorage: CacheStorage | null;
  private readonly fetchImpl: typeof fetch;
  private readonly hashImpl: (bytes: Uint8Array) => Promise<string>;
  private readonly metadata: Storage | null;
  private readonly now: () => Date;
  private readonly origin: string;

  constructor(options: LocalModelStoreOptions = {}) {
    this.manifest = options.manifest ?? LOCAL_MODEL_MANIFEST;
    this.cacheStorage =
      options.cacheStorage !== undefined
        ? options.cacheStorage
        : typeof caches !== "undefined"
          ? caches
          : null;
    this.fetchImpl =
      options.fetchImpl ?? ((...args) => globalThis.fetch(...args));
    this.hashImpl = options.hashImpl ?? sha256Hex;
    this.metadata =
      options.metadata !== undefined
        ? options.metadata
        : typeof localStorage !== "undefined"
          ? localStorage
          : null;
    this.now = options.now ?? (() => new Date());
    this.origin =
      options.origin ??
      (typeof location !== "undefined"
        ? location.origin
        : "http://localhost");
  }

  private readRecord(): LocalModelRecord | null {
    if (!this.metadata) return null;
    try {
      const raw = this.metadata.getItem(LOCAL_MODEL_RECORD_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<LocalModelRecord>;
      if (
        parsed.version !== LOCAL_MODEL_RECORD_VERSION ||
        parsed.modelId !== this.manifest.id ||
        parsed.revision !== this.manifest.revision ||
        !Array.isArray(parsed.files) ||
        typeof parsed.installedAt !== "string" ||
        typeof parsed.verifiedAt !== "string"
      ) {
        return null;
      }
      return parsed as LocalModelRecord;
    } catch {
      return null;
    }
  }

  private writeRecord(record: LocalModelRecord): void {
    if (!this.metadata) return;
    try {
      this.metadata.setItem(LOCAL_MODEL_RECORD_KEY, JSON.stringify(record));
    } catch {
      // The cached model still works; the record is only for status display.
    }
  }

  private clearRecord(): void {
    try {
      this.metadata?.removeItem(LOCAL_MODEL_RECORD_KEY);
    } catch {
      // Ignore private-mode storage failures.
    }
  }

  async getDeviceCapability(): Promise<DeviceCapability> {
    const deviceMemoryGb = readNavigatorValue<number>("deviceMemory");
    const hardwareConcurrency = readNavigatorValue<number>(
      "hardwareConcurrency",
    );
    const webAssembly = typeof WebAssembly === "object";
    const cacheStorage = this.cacheStorage !== null;
    const cryptoSubtle =
      typeof crypto !== "undefined" && typeof crypto.subtle !== "undefined";

    const warnings: string[] = [];
    if (!webAssembly) {
      warnings.push("WebAssembly is required for on-device inference.");
    }
    if (!cacheStorage) {
      warnings.push("Cache Storage is required to install the model.");
    }
    if (!cryptoSubtle) {
      warnings.push("Secure hashing is required to verify the model.");
    }
    if (deviceMemoryGb !== null && deviceMemoryGb < 4) {
      warnings.push(
        "This device reports less than 4 GB of memory; inference may be slow or fail.",
      );
    }
    if (hardwareConcurrency !== null && hardwareConcurrency < 2) {
      warnings.push(
        "This device reports fewer than two CPU cores; inference may be slow.",
      );
    }

    return {
      supported: webAssembly && cacheStorage && cryptoSubtle,
      warnings,
      deviceMemoryGb,
      hardwareConcurrency,
      webAssembly,
      cacheStorage,
      cryptoSubtle,
    };
  }

  async getStorageEstimate(): Promise<StorageEstimateView> {
    if (
      typeof navigator === "undefined" ||
      !navigator.storage ||
      typeof navigator.storage.estimate !== "function"
    ) {
      return { usageBytes: null, quotaBytes: null, availableBytes: null };
    }
    try {
      const estimate = await navigator.storage.estimate();
      const usage = Number(estimate.usage ?? 0);
      const quota = Number(estimate.quota ?? 0);
      return {
        usageBytes: Number.isFinite(usage) ? usage : null,
        quotaBytes: Number.isFinite(quota) ? quota : null,
        availableBytes:
          Number.isFinite(usage) && Number.isFinite(quota)
            ? Math.max(0, quota - usage)
            : null,
      };
    } catch {
      return { usageBytes: null, quotaBytes: null, availableBytes: null };
    }
  }

  private async openCache(): Promise<Cache> {
    if (!this.cacheStorage) {
      throw new LocalModelError(
        "unsupported",
        "Cache Storage is not available in this browser.",
      );
    }
    try {
      return await this.cacheStorage.open(this.manifest.cacheName);
    } catch {
      throw new LocalModelError(
        "storage_error",
        "The browser could not open the model cache.",
      );
    }
  }

  private async runtimeFiles(
    signal?: AbortSignal,
  ): Promise<StoredModelFile[]> {
    let response: Response;
    try {
      response = await this.fetchImpl(this.manifest.ortManifestUrl, {
        signal,
        cache: "no-store",
      });
    } catch (error) {
      if (isAbort(error)) {
        throw new LocalModelError("cancelled", "The installation was cancelled.");
      }
      throw new LocalModelError(
        "missing_runtime_assets",
        "The on-device runtime assets could not be downloaded.",
      );
    }
    if (!response.ok) {
      throw new LocalModelError(
        "missing_runtime_assets",
        "The on-device runtime assets are missing. Build the app before installing the model.",
      );
    }
    let manifest: RuntimeManifest;
    try {
      manifest = (await response.json()) as RuntimeManifest;
    } catch {
      throw new LocalModelError(
        "missing_runtime_assets",
        "The on-device runtime manifest is unreadable.",
      );
    }
    if (!Array.isArray(manifest.files) || manifest.files.length === 0) {
      throw new LocalModelError(
        "missing_runtime_assets",
        "The on-device runtime manifest is empty.",
      );
    }
    return manifest.files.map((file) => ({
      path: file.path,
      url: new URL(file.path, this.origin).href,
      bytes: file.bytes,
      sha256: file.sha256,
      source: "runtime" as const,
    }));
  }

  async getStatus(): Promise<LocalModelStatus> {
    const device = await this.getDeviceCapability();
    const storage = await this.getStorageEstimate();
    const base = {
      modelId: this.manifest.id,
      modelName: this.manifest.name,
      cacheName: this.manifest.cacheName,
      requiredLanguages: this.manifest.languages,
      device,
      storage,
    };

    if (!device.supported) {
      return {
        ...base,
        state: "unsupported",
        installed: false,
        installedAt: null,
        totalBytes: 0,
        errorCode: "unsupported",
        errorMessage: "This browser cannot run the on-device model.",
      };
    }

    const record = this.readRecord();
    if (!record) {
      return {
        ...base,
        state: "not_installed",
        installed: false,
        installedAt: null,
        totalBytes: 0,
        errorCode: null,
        errorMessage: null,
      };
    }

    let cache: Cache;
    try {
      cache = await this.openCache();
    } catch (error) {
      return {
        ...base,
        state: "error",
        installed: false,
        installedAt: record.installedAt,
        totalBytes: record.totalBytes,
        errorCode: "storage_error",
        errorMessage:
          error instanceof Error ? error.message : "Cache unavailable.",
      };
    }

    for (const file of record.files) {
      try {
        const cached = await cache.match(file.url);
        if (!cached) {
          this.clearRecord();
          return {
            ...base,
            state: "not_installed",
            installed: false,
            installedAt: null,
            totalBytes: 0,
            errorCode: null,
            errorMessage: null,
          };
        }
      } catch {
        return {
          ...base,
          state: "error",
          installed: false,
          installedAt: record.installedAt,
          totalBytes: record.totalBytes,
          errorCode: "storage_error",
          errorMessage: "The browser could not read the model cache.",
        };
      }
    }

    return {
      ...base,
      state: "installed",
      installed: true,
      installedAt: record.installedAt,
      totalBytes: record.totalBytes,
      errorCode: null,
      errorMessage: null,
    };
  }

  async install(
    options: InstallLocalModelOptions = {},
  ): Promise<LocalModelStatus> {
    const manifest = options.manifest ?? this.manifest;
    const signal = options.signal;
    const device = await this.getDeviceCapability();
    if (!device.supported) {
      throw new LocalModelError(
        "device_unsupported",
        "This browser cannot run the on-device model.",
      );
    }

    const storage = await this.getStorageEstimate();
    const estimatedTotal = manifest.totalDownloadBytes;
    if (
      storage.availableBytes !== null &&
      storage.availableBytes < estimatedTotal * 1.1
    ) {
      throw new LocalModelError(
        "insufficient_storage",
        `The device needs about ${formatBytes(
          Math.ceil(estimatedTotal * 1.1),
        )} free, but only ${formatBytes(storage.availableBytes)} is available.`,
      );
    }

    const cache = await this.openCache();
    const runtime = await this.runtimeFiles(signal);
    const files: StoredModelFile[] = [
      ...manifest.files.map((file) => ({ ...file, source: "model" as const })),
      ...runtime,
    ];
    const totalBytes = files.reduce((total, file) => total + file.bytes, 0);

    let completedBytes = 0;
    for (const file of files) {
      if (signal?.aborted) {
        throw new LocalModelError("cancelled", "The installation was cancelled.");
      }

      const progress = (
        phase: LocalModelProgress["phase"],
        fileLoaded: number,
        fileTotal: number,
      ) => {
        const loadedBytes = completedBytes + Math.min(fileLoaded, fileTotal);
        options.onProgress?.({
          phase,
          file: file.path,
          fileLoaded: Math.min(fileLoaded, fileTotal),
          fileTotal,
          loadedBytes,
          totalBytes,
          fraction: totalBytes > 0 ? loadedBytes / totalBytes : 0,
        });
      };

      const bytes = await this.loadVerifiedFile(
        cache,
        file,
        signal,
        (phase, loaded) => progress(phase, loaded, file.bytes),
      );
      completedBytes += bytes;
    }

    const timestamp = this.now().toISOString();
    const record: LocalModelRecord = {
      version: LOCAL_MODEL_RECORD_VERSION,
      modelId: manifest.id,
      revision: manifest.revision,
      installedAt: timestamp,
      verifiedAt: timestamp,
      totalBytes,
      files,
    };
    this.writeRecord(record);
    await this.requestPersistence();
    return this.getStatus();
  }

  private async loadVerifiedFile(
    cache: Cache,
    file: StoredModelFile,
    signal: AbortSignal | undefined,
    report: (phase: LocalModelProgress["phase"], loaded: number) => void,
  ): Promise<number> {
    // Re-use a previously cached file only if it still verifies.
    const cached = await cache.match(file.url);
    if (cached) {
      try {
        const cachedBytes = new Uint8Array(await cached.arrayBuffer());
        if (
          cachedBytes.byteLength === file.bytes &&
          (await this.hashImpl(cachedBytes)) === file.sha256
        ) {
          report("verifying", file.bytes);
          return file.bytes;
        }
      } catch {
        // Fall through to a fresh download.
      }
      await cache.delete(file.url).catch(() => false);
    }

    let response: Response;
    try {
      response = await this.fetchImpl(file.url, {
        signal,
        cache: "no-store",
      });
    } catch (error) {
      if (isAbort(error)) {
        throw new LocalModelError("cancelled", "The installation was cancelled.");
      }
      throw new LocalModelError(
        "network_error",
        `Could not download ${file.path}.`,
      );
    }
    if (!response.ok) {
      throw new LocalModelError(
        "network_error",
        `Could not download ${file.path} (HTTP ${response.status}).`,
      );
    }

    let bytes: Uint8Array;
    try {
      bytes = await this.readWithProgress(response, file.bytes, (loaded) =>
        report("downloading", loaded),
      );
    } catch (error) {
      if (isAbort(error)) {
        throw new LocalModelError("cancelled", "The installation was cancelled.");
      }
      throw new LocalModelError(
        "network_error",
        `The download of ${file.path} was interrupted.`,
      );
    }

    if (bytes.byteLength !== file.bytes) {
      throw new LocalModelError(
        "integrity_failed",
        `${file.path} was ${bytes.byteLength} bytes; expected ${file.bytes}.`,
      );
    }

    report("verifying", file.bytes);
    let digest: string;
    try {
      digest = await this.hashImpl(bytes);
    } catch {
      throw new LocalModelError(
        "unsupported",
        "This browser cannot verify the downloaded model.",
      );
    }
    if (digest !== file.sha256) {
      throw new LocalModelError(
        "integrity_failed",
        `${file.path} failed its integrity check.`,
      );
    }

    report("saving", file.bytes);
    try {
      await cache.put(
        file.url,
        new Response(bytes.buffer as ArrayBuffer, {
          headers: {
            "Content-Type": contentTypeFor(file.path),
            "Content-Length": String(bytes.byteLength),
          },
        }),
      );
    } catch (error) {
      if (isQuotaError(error)) {
        throw new LocalModelError(
          "insufficient_storage",
          "The browser ran out of storage while saving the model.",
        );
      }
      throw new LocalModelError(
        "storage_error",
        "The browser could not save the model.",
      );
    }

    return bytes.byteLength;
  }

  private async readWithProgress(
    response: Response,
    expectedBytes: number,
    report: (loaded: number) => void,
  ): Promise<Uint8Array> {
    if (!response.body) {
      const buffer = new Uint8Array(await response.arrayBuffer());
      report(Math.min(buffer.byteLength, expectedBytes));
      return buffer;
    }

    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let loaded = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          chunks.push(value);
          loaded += value.byteLength;
          report(Math.min(loaded, expectedBytes));
        }
      }
    } finally {
      reader.releaseLock();
    }

    const bytes = new Uint8Array(loaded);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return bytes;
  }

  private async requestPersistence(): Promise<void> {
    if (
      typeof navigator === "undefined" ||
      !navigator.storage ||
      typeof navigator.storage.persist !== "function"
    ) {
      return;
    }
    try {
      await navigator.storage.persist();
    } catch {
      // Persistence is a request, not a guarantee.
    }
  }

  async verify(): Promise<{ ok: boolean; failed: string[] }> {
    const record = this.readRecord();
    if (!record) {
      return { ok: false, failed: ["not-installed"] };
    }
    let cache: Cache;
    try {
      cache = await this.openCache();
    } catch {
      return { ok: false, failed: ["cache-unavailable"] };
    }

    const failed: string[] = [];
    for (const file of record.files) {
      try {
        const cached = await cache.match(file.url);
        if (!cached) {
          failed.push(file.path);
          continue;
        }
        const bytes = new Uint8Array(await cached.arrayBuffer());
        if (
          bytes.byteLength !== file.bytes ||
          (await this.hashImpl(bytes)) !== file.sha256
        ) {
          failed.push(file.path);
        }
      } catch {
        failed.push(file.path);
      }
    }

    if (failed.length === 0) {
      this.writeRecord({ ...record, verifiedAt: this.now().toISOString() });
    }
    return { ok: failed.length === 0, failed };
  }

  async remove(): Promise<void> {
    this.clearRecord();
    if (!this.cacheStorage) return;
    try {
      await this.cacheStorage.delete(this.manifest.cacheName);
    } catch {
      throw new LocalModelError(
        "storage_error",
        "The browser could not delete the model cache.",
      );
    }
  }
}

function isAbort(error: unknown): boolean {
  return (
    (error instanceof DOMException && error.name === "AbortError") ||
    (error instanceof Error && error.name === "AbortError")
  );
}

/** Exported for tests and for display in the installation panel. */
export function formatStorageEstimate(
  estimate: StorageEstimateView,
): string | null {
  if (estimate.availableBytes === null) return null;
  return formatBytes(estimate.availableBytes);
}

export const localModelStore = new LocalModelStore();
