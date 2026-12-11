import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { AIErrorCode } from "@/lib/ai/types";

export type ErrorMessageKey = keyof Dictionary["errors"];

const ERROR_KEY_MAP: Record<AIErrorCode, ErrorMessageKey> = {
  ai_not_configured: "ai_not_configured",
  network_error: "network_error",
  provider_error: "provider_error",
  provider_timeout: "provider_timeout",
  rate_limited: "rate_limited",
  image_too_large: "image_too_large",
  unsupported_type: "unsupported_type",
  invalid_image: "invalid_image",
  empty_image: "invalid_image",
  local_unavailable: "local_unavailable",
  local_loading: "local_loading",
  local_model_error: "local_model_error",
  unknown: "unknown",
};

export function errorMessageKey(code: AIErrorCode): ErrorMessageKey {
  return ERROR_KEY_MAP[code] ?? "unknown";
}
