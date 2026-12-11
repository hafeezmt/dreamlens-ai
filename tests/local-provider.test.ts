import { describe, expect, it, vi } from "vitest";

import type { InferenceSession } from "onnxruntime-web";

import {
  LocalVisionProvider,
  readLocalModelUrl,
  type LocalOrtRuntime,
  type LocalVisionAdapter,
} from "@/lib/ai/local-provider";

const input = {
  image: {
    bytes: Uint8Array.from([0xff, 0xd8, 0xff, 0xe0]),
    mimeType: "image/jpeg",
  },
  language: "en" as const,
};

function fakeRuntime(
  create: (
    url: string,
    options?: InferenceSession.SessionOptions,
  ) => Promise<unknown> = async () => ({}),
): LocalOrtRuntime {
  return { InferenceSession: { create } };
}

describe("local provider configuration", () => {
  it("reads the public model URL", () => {
    expect(
      readLocalModelUrl({
        NEXT_PUBLIC_DREAMLENS_LOCAL_MODEL_URL: "https://cdn.example.com/m.onnx",
      }),
    ).toBe("https://cdn.example.com/m.onnx");
    expect(readLocalModelUrl({})).toBeNull();
  });

  it("is unconfigured and unavailable by default", () => {
    const provider = new LocalVisionProvider({ modelUrl: null });
    expect(provider.getStatus()).toMatchObject({
      state: "unconfigured",
      available: false,
    });
    expect(provider.isAvailable()).toBe(false);
  });

  it("refuses to pretend a model works without an adapter", async () => {
    const provider = new LocalVisionProvider({
      modelUrl: "https://cdn.example.com/model.onnx",
    });
    expect(provider.getStatus().state).toBe("adapter_missing");
    await expect(provider.analyze(input)).rejects.toMatchObject({
      code: "local_unavailable",
    });
  });
});

describe("LocalVisionProvider with an adapter", () => {
  it("loads an ONNX session explicitly and describes images", async () => {
    const create = vi.fn(async () => ({ release: vi.fn() }));
    const adapter: LocalVisionAdapter = {
      name: "test-adapter",
      describe: vi.fn(async () => "A chair beside a table."),
    };
    const provider = new LocalVisionProvider({
      modelUrl: "https://cdn.example.com/model.onnx",
      adapter,
      loadRuntime: async () => fakeRuntime(create),
    });

    await provider.load();
    expect(create).toHaveBeenCalledWith(
      "https://cdn.example.com/model.onnx",
      expect.objectContaining({ executionProviders: ["wasm"] }),
    );
    expect(provider.isAvailable()).toBe(true);

    await expect(provider.analyze(input)).resolves.toMatchObject({
      description: "A chair beside a table.",
      provider: "local",
      model: "test-adapter",
    });
  });

  it("rejects empty model output instead of inventing a description", async () => {
    const provider = new LocalVisionProvider({
      modelUrl: "https://cdn.example.com/model.onnx",
      adapter: { name: "empty", describe: async () => "   " },
      loadRuntime: async () => fakeRuntime(),
    });
    await provider.load();
    await expect(provider.analyze(input)).rejects.toMatchObject({
      code: "local_model_error",
    });
  });

  it("surfaces model loading failures", async () => {
    const provider = new LocalVisionProvider({
      modelUrl: "https://cdn.example.com/model.onnx",
      adapter: { name: "a", describe: async () => "x" },
      loadRuntime: async () =>
        fakeRuntime(async () => {
          throw new Error("bad model");
        }),
    });

    await expect(provider.load()).rejects.toMatchObject({
      code: "local_model_error",
    });
    expect(provider.getStatus()).toMatchObject({
      state: "error",
      available: false,
    });
  });
});
