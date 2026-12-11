import {
  AIError,
  toAIError,
  type AIAnalysis,
  type AnalyzeInput,
  type AnalyzeOptions,
  type VisionProvider,
} from "@/lib/ai/types";

export interface LocalProviderLike extends VisionProvider {
  readonly mode: "local";
  isAvailable(): boolean;
  /** True when a verified model is installed, even if it is not loaded yet. */
  isInstalled?: () => boolean;
  /** Load the installed model; resolves when inference is ready. */
  ensureReady?: (signal?: AbortSignal) => Promise<void>;
}

export interface AIOrchestratorDeps {
  cloudConfigured: boolean;
  isOnline?: () => boolean;
  analyzeCloud: (
    input: AnalyzeInput,
    options?: AnalyzeOptions,
  ) => Promise<AIAnalysis>;
  localProvider?: LocalProviderLike | null;
}

const FALLBACK_CODES = new Set([
  "network_error",
  "provider_timeout",
  "provider_error",
  "rate_limited",
]);

/**
 * Chooses a provider without inventing a result:
 *   1. online + configured cloud AI
 *   2. an installed on-device model (loaded on demand)
 *   3. a clearly reported "unavailable" error
 */
export class AIOrchestrator {
  private readonly deps: AIOrchestratorDeps;

  constructor(deps: AIOrchestratorDeps) {
    this.deps = deps;
  }

  private online(): boolean {
    return this.deps.isOnline ? this.deps.isOnline() : true;
  }

  private localInstalled(): boolean {
    const local = this.deps.localProvider;
    if (!local) return false;
    return local.isInstalled?.() ?? local.isAvailable();
  }

  private async prepareLocal(
    signal?: AbortSignal,
  ): Promise<LocalProviderLike | null> {
    const local = this.deps.localProvider;
    if (!local || !this.localInstalled()) return null;
    if (!local.isAvailable()) {
      if (!local.ensureReady) return null;
      await local.ensureReady(signal);
    }
    return local;
  }

  getActiveMode(): "cloud" | "local" | "none" {
    if (this.deps.cloudConfigured && this.online()) {
      return "cloud";
    }
    if (this.localInstalled()) {
      return "local";
    }
    return "none";
  }

  async analyze(
    input: AnalyzeInput,
    options: AnalyzeOptions = {},
  ): Promise<AIAnalysis> {
    if (this.deps.cloudConfigured && this.online()) {
      options.onProvider?.("cloud");
      try {
        return await this.deps.analyzeCloud(input, options);
      } catch (error) {
        const aiError = toAIError(error);
        if (!this.localInstalled() || !FALLBACK_CODES.has(aiError.code)) {
          throw aiError;
        }
        // Cloud failed for a transient reason; try the installed model.
      }
    }

    if (this.localInstalled()) {
      options.onProvider?.("local");
      const ready = await this.prepareLocal(options.signal);
      if (ready) {
        return ready.analyze(input, options);
      }
    }

    if (!this.deps.cloudConfigured) {
      throw new AIError(
        "ai_not_configured",
        "Cloud AI is not configured and no on-device model is installed.",
      );
    }

    throw new AIError(
      "network_error",
      "Cloud AI is configured but the device is offline.",
    );
  }
}
