import type { Language } from "@/lib/i18n/types";

export type ProviderMode = "cloud" | "local";

export interface ImageInput {
  bytes: Uint8Array;
  mimeType: string;
  fileName?: string;
}

export interface AnalyzeInput {
  image: ImageInput;
  language: Language;
}

export interface AIAnalysis {
  description: string;
  language: Language;
  provider: ProviderMode;
  model?: string;
  /**
   * A visible limitation of the result. For example, the on-device model is
   * English-only, so a Hausa request is answered in English and labelled.
   */
  noticeCode?: "local_english_only";
}

export interface AnalyzeOptions {
  signal?: AbortSignal;
  /**
   * Called as soon as the orchestrator chooses a provider, including when it
   * falls back from the cloud to the on-device model.
   */
  onProvider?: (provider: ProviderMode) => void;
}

export interface VisionProvider {
  readonly mode: ProviderMode;
  analyze(
    input: AnalyzeInput,
    options?: AnalyzeOptions,
  ): Promise<AIAnalysis>;
}

export type AIErrorCode =
  | "ai_not_configured"
  | "network_error"
  | "provider_error"
  | "provider_timeout"
  | "rate_limited"
  | "image_too_large"
  | "unsupported_type"
  | "invalid_image"
  | "empty_image"
  | "local_unavailable"
  | "local_loading"
  | "local_model_error"
  | "unknown";

const DEFAULT_ERROR_STATUS: Record<AIErrorCode, number> = {
  ai_not_configured: 503,
  network_error: 502,
  provider_error: 502,
  provider_timeout: 504,
  rate_limited: 429,
  image_too_large: 413,
  unsupported_type: 415,
  invalid_image: 400,
  empty_image: 400,
  local_unavailable: 503,
  local_loading: 409,
  local_model_error: 502,
  unknown: 500,
};

export class AIError extends Error {
  readonly code: AIErrorCode;
  readonly status: number;
  /** Seconds a provider asked the caller to wait, when supplied. */
  readonly retryAfterSeconds?: number;

  constructor(
    code: AIErrorCode,
    message?: string,
    status?: number,
    retryAfterSeconds?: number,
  ) {
    super(message ?? code);
    this.name = "AIError";
    this.code = code;
    this.status = status ?? DEFAULT_ERROR_STATUS[code];
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export function isAIError(error: unknown): error is AIError {
  return error instanceof AIError;
}

export function toAIError(error: unknown): AIError {
  if (isAIError(error)) {
    return error;
  }
  if (error instanceof DOMException && error.name === "AbortError") {
    return new AIError("provider_timeout", "The request was aborted.");
  }
  if (error instanceof Error && error.name === "AbortError") {
    return new AIError("provider_timeout", "The request was aborted.");
  }
  return new AIError("unknown", "An unexpected error occurred.");
}
