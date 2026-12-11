import { describe, expect, it, vi } from "vitest";

import { AIOrchestrator } from "@/lib/ai/ai-orchestrator";
import { AIError, type AIAnalysis } from "@/lib/ai/types";

const input = {
  image: {
    bytes: Uint8Array.from([0xff, 0xd8, 0xff, 0xe0]),
    mimeType: "image/jpeg",
  },
  language: "en" as const,
};

function analysis(provider: "cloud" | "local"): AIAnalysis {
  return {
    description: `${provider} description`,
    language: "en",
    provider,
  };
}

function localStub(
  available: boolean,
  installed = available,
) {
  return {
    mode: "local" as const,
    isAvailable: () => available,
    isInstalled: () => installed,
    ensureReady: vi.fn(async () => undefined),
    analyze: vi.fn(async () => analysis("local")),
  };
}

describe("AIOrchestrator", () => {
  it("prefers configured cloud AI while online", async () => {
    const cloud = vi.fn(async () => analysis("cloud"));
    const local = localStub(true);
    const orchestrator = new AIOrchestrator({
      cloudConfigured: true,
      isOnline: () => true,
      analyzeCloud: cloud,
      localProvider: local,
    });

    await expect(orchestrator.analyze(input)).resolves.toMatchObject({
      provider: "cloud",
    });
    expect(cloud).toHaveBeenCalledOnce();
    expect(local.analyze).not.toHaveBeenCalled();
    expect(orchestrator.getActiveMode()).toBe("cloud");
  });

  it("uses the on-device model when offline", async () => {
    const cloud = vi.fn(async () => analysis("cloud"));
    const local = localStub(true);
    const orchestrator = new AIOrchestrator({
      cloudConfigured: true,
      isOnline: () => false,
      analyzeCloud: cloud,
      localProvider: local,
    });

    await expect(orchestrator.analyze(input)).resolves.toMatchObject({
      provider: "local",
    });
    expect(cloud).not.toHaveBeenCalled();
  });

  it("loads an installed but not-yet-ready local model on demand", async () => {
    const local = localStub(false, true);
    const orchestrator = new AIOrchestrator({
      cloudConfigured: false,
      isOnline: () => true,
      analyzeCloud: vi.fn(),
      localProvider: local,
    });

    await expect(orchestrator.analyze(input)).resolves.toMatchObject({
      provider: "local",
    });
    expect(local.ensureReady).toHaveBeenCalledOnce();
    expect(local.analyze).toHaveBeenCalledOnce();
    expect(orchestrator.getActiveMode()).toBe("local");
  });

  it("reports the provider it actually chose", async () => {
    const onProvider = vi.fn();
    const orchestrator = new AIOrchestrator({
      cloudConfigured: false,
      isOnline: () => true,
      analyzeCloud: vi.fn(),
      localProvider: localStub(true),
    });

    await orchestrator.analyze(input, { onProvider });
    expect(onProvider).toHaveBeenCalledWith("local");
  });

  it("reports a clear error when nothing is configured", async () => {
    const orchestrator = new AIOrchestrator({
      cloudConfigured: false,
      isOnline: () => true,
      analyzeCloud: vi.fn(),
      localProvider: localStub(false),
    });

    await expect(orchestrator.analyze(input)).rejects.toMatchObject({
      code: "ai_not_configured",
    });
  });

  it("reports network_error when cloud is configured but the device is offline", async () => {
    const orchestrator = new AIOrchestrator({
      cloudConfigured: true,
      isOnline: () => false,
      analyzeCloud: vi.fn(),
      localProvider: localStub(false),
    });

    await expect(orchestrator.analyze(input)).rejects.toMatchObject({
      code: "network_error",
    });
  });

  it("falls back to a ready local model after a network failure", async () => {
    const local = localStub(true);
    const orchestrator = new AIOrchestrator({
      cloudConfigured: true,
      isOnline: () => true,
      analyzeCloud: vi.fn(async () => {
        throw new AIError("network_error");
      }),
      localProvider: local,
    });

    await expect(orchestrator.analyze(input)).resolves.toMatchObject({
      provider: "local",
    });
    expect(local.analyze).toHaveBeenCalledOnce();
  });

  it("does not hide validation errors behind local fallback", async () => {
    const local = localStub(true);
    const orchestrator = new AIOrchestrator({
      cloudConfigured: true,
      isOnline: () => true,
      analyzeCloud: vi.fn(async () => {
        throw new AIError("unsupported_type");
      }),
      localProvider: local,
    });

    await expect(orchestrator.analyze(input)).rejects.toMatchObject({
      code: "unsupported_type",
    });
    expect(local.analyze).not.toHaveBeenCalled();
  });

  it("propagates the original cloud error when no local model is ready", async () => {
    const orchestrator = new AIOrchestrator({
      cloudConfigured: true,
      isOnline: () => true,
      analyzeCloud: vi.fn(async () => {
        throw new AIError("provider_error");
      }),
      localProvider: localStub(false),
    });

    await expect(orchestrator.analyze(input)).rejects.toMatchObject({
      code: "provider_error",
    });
  });
});
