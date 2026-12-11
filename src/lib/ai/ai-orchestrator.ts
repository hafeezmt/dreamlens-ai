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
 *   2. an installed and loaded on-device model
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

  getActiveMode(): "cloud" | "local" | "none" {
    if (this.deps.cloudConfigured && this.online()) {
      return "cloud";
    }
    if (this.deps.localProvider?.isAvailable()) {
      return "local";
    }
    return "none";
  }

  async analyze(
    input: AnalyzeInput,
    options: AnalyzeOptions = {},
  ): Promise<AIAnalysis> {
    const local = this.deps.localProvider;

    if (this.deps.cloudConfigured && this.online()) {
      try {
        return await this.deps.analyzeCloud(input, options);
      } catch (error) {
        const aiError = toAIError(error);
        if (!local?.isAvailable() || !FALLBACK_CODES.has(aiError.code)) {
          throw aiError;
        }
        // Cloud failed; fall through to on-device inference if it is really ready.
      }
    }

    if (local?.isAvailable()) {
      return local.analyze(input, options);
    }

    if (!this.deps.cloudConfigured) {
      throw new AIError(
        "ai_not_configured",
        "Cloud AI is not configured and no on-device model is available.",
      );
    }

    throw new AIError(
      "network_error",
      "Cloud AI is configured but the device is offline.",
    );
  }
}
