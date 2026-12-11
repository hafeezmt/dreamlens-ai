import { describe, expect, it, vi } from "vitest";

import { LocalVisionProvider, type LocalWorkerLike } from "@/lib/ai/local-provider";
import type { LocalModelStatus, LocalModelStore } from "@/lib/ai/local-model-store";
import type {
  WorkerRequest,
  WorkerResponse,
} from "@/lib/ai/local-worker-protocol";

const input = {
  image: {
    bytes: Uint8Array.from([0xff, 0xd8, 0xff, 0xe0]),
    mimeType: "image/jpeg",
  },
  language: "en" as const,
};

function status(
  patch: Partial<LocalModelStatus> = {},
): LocalModelStatus {
  return {
    state: "not_installed",
    installed: false,
    modelId: "Xenova/vit-gpt2-image-captioning",
    modelName: "ViT-GPT2 image captioning (quantized)",
    installedAt: null,
    totalBytes: 0,
    cacheName: "dreamlens-model-v1",
    requiredLanguages: ["en"],
    errorCode: null,
    errorMessage: null,
    device: {
      supported: true,
      warnings: [],
      deviceMemoryGb: 8,
      hardwareConcurrency: 8,
      webAssembly: true,
      cacheStorage: true,
      cryptoSubtle: true,
    },
    storage: { usageBytes: 0, quotaBytes: 1_000_000, availableBytes: 1_000_000 },
    ...patch,
  };
}

function fakeStore(initial: LocalModelStatus = status()) {
  let current = initial;
  const store = {
    getStatus: vi.fn(async () => current),
    getDeviceCapability: vi.fn(async () => current.device),
    getStorageEstimate: vi.fn(async () => current.storage),
    install: vi.fn(async () => {
      current = status({
        state: "installed",
        installed: true,
        installedAt: "2026-01-01T00:00:00.000Z",
        totalBytes: 100,
      });
      return current;
    }),
    remove: vi.fn(async () => {
      current = status();
    }),
    verify: vi.fn(async () => ({ ok: true, failed: [] })),
  };
  return { store: store as unknown as LocalModelStore, mock: store };
}

class FakeWorker implements LocalWorkerLike {
  onmessage: ((event: MessageEvent<WorkerResponse>) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  readonly sent: WorkerRequest[] = [];
  terminated = false;

  postMessage(message: WorkerRequest): void {
    this.sent.push(message);
  }

  terminate(): void {
    this.terminated = true;
  }

  emit(message: WorkerResponse): void {
    this.onmessage?.({ data: message } as MessageEvent<WorkerResponse>);
  }
}

describe("LocalVisionProvider", () => {
  it("reports not installed and refuses analysis without a model", async () => {
    const { store } = fakeStore();
    const provider = new LocalVisionProvider({ store });
    await provider.refreshStatus();

    expect(provider.getStatus()).toMatchObject({
      state: "not_installed",
      installed: false,
      available: false,
    });
    await expect(provider.analyze(input)).rejects.toMatchObject({
      code: "local_unavailable",
    });
  });

  it("installs a model only when asked", async () => {
    const { store, mock } = fakeStore();
    const provider = new LocalVisionProvider({ store });
    await provider.refreshStatus();
    expect(mock.install).not.toHaveBeenCalled();

    await provider.install();
    expect(mock.install).toHaveBeenCalledOnce();
    expect(provider.getStatus()).toMatchObject({
      state: "installed",
      installed: true,
    });
  });

  it("loads the worker and describes an image", async () => {
    const { store } = fakeStore(
      status({ state: "installed", installed: true, totalBytes: 100 }),
    );
    const worker = new FakeWorker();
    const provider = new LocalVisionProvider({
      store,
      createWorker: () => worker,
    });
    await provider.refreshStatus();

    const pending = provider.analyze(input);
    await vi.waitFor(() =>
      expect(worker.sent).toContainEqual(
        expect.objectContaining({ type: "init" }),
      ),
    );

    worker.emit({ type: "ready" });
    await vi.waitFor(() =>
      expect(worker.sent.some((message) => message.type === "analyze")).toBe(
        true,
      ),
    );
    const analyze = worker.sent.find(
      (message) => message.type === "analyze",
    );
    expect(analyze).toBeDefined();
    worker.emit({
      type: "result",
      requestId: analyze && "requestId" in analyze ? analyze.requestId : 1,
      text: "A chair beside a table.",
      durationMs: 120,
    });

    await expect(pending).resolves.toMatchObject({
      description: "A chair beside a table.",
      provider: "local",
    });
  });

  it("labels Hausa requests because the model is English-only", async () => {
    const { store } = fakeStore(
      status({ state: "installed", installed: true }),
    );
    const worker = new FakeWorker();
    const provider = new LocalVisionProvider({
      store,
      createWorker: () => worker,
    });
    await provider.refreshStatus();

    const pending = provider.analyze({ ...input, language: "ha" });
    await vi.waitFor(() => expect(worker.sent.length).toBeGreaterThan(0));
    worker.emit({ type: "ready" });
    await vi.waitFor(() =>
      expect(worker.sent.some((message) => message.type === "analyze")).toBe(
        true,
      ),
    );
    const analyze = worker.sent.find(
      (message) => message.type === "analyze",
    );
    worker.emit({
      type: "result",
      requestId: analyze && "requestId" in analyze ? analyze.requestId : 1,
      text: "A cat.",
      durationMs: 10,
    });

    await expect(pending).resolves.toMatchObject({
      description: "A cat.",
      language: "en",
      noticeCode: "local_english_only",
    });
  });

  it("surfaces a worker loading failure", async () => {
    const { store } = fakeStore(
      status({ state: "installed", installed: true }),
    );
    const worker = new FakeWorker();
    const provider = new LocalVisionProvider({
      store,
      createWorker: () => worker,
    });
    await provider.refreshStatus();

    const pending = provider.ensureReady();
    await vi.waitFor(() => expect(worker.sent.length).toBeGreaterThan(0));
    worker.emit({
      type: "error",
      message: "The on-device model could not be loaded.",
      code: "local_model_error",
    });

    await expect(pending).rejects.toMatchObject({
      code: "local_model_error",
    });
    expect(provider.getStatus()).toMatchObject({
      state: "error",
      available: false,
    });
    expect(worker.terminated).toBe(true);
  });

  it("terminates the worker when an analysis is cancelled", async () => {
    const { store } = fakeStore(
      status({ state: "installed", installed: true }),
    );
    const worker = new FakeWorker();
    const provider = new LocalVisionProvider({
      store,
      createWorker: () => worker,
    });
    await provider.refreshStatus();

    const controller = new AbortController();
    const pending = provider.analyze(input, { signal: controller.signal });
    await vi.waitFor(() => expect(worker.sent.length).toBeGreaterThan(0));
    worker.emit({ type: "ready" });
    await vi.waitFor(() =>
      expect(worker.sent.some((message) => message.type === "analyze")).toBe(
        true,
      ),
    );

    controller.abort();
    await expect(pending).rejects.toMatchObject({ code: "provider_timeout" });
    expect(worker.terminated).toBe(true);
  });
});
