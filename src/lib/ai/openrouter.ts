import {
  isOpenRouterBaseUrl,
  type CloudProviderConfig,
} from "@/lib/ai/cloud-provider";

interface OpenRouterModel {
  id?: unknown;
  name?: unknown;
  architecture?: {
    input_modalities?: unknown;
  };
}

const CACHE_TTL_MS = 10 * 60 * 1000;

interface CacheEntry {
  expiresAt: number;
  value: boolean | null;
}

const cache = new Map<string, CacheEntry>();

/**
 * Confirm, without exposing credentials, that the configured OpenRouter model
 * accepts images. Returns `null` when the provider is not OpenRouter or the
 * model cannot be found; callers must treat that as "unknown", not "supported".
 */
export async function checkOpenRouterModelSupportsImages(
  config: CloudProviderConfig,
  fetchImpl: typeof fetch = fetch,
): Promise<boolean | null> {
  if (!isOpenRouterBaseUrl(config.baseUrl)) {
    return null;
  }

  const key = `${config.baseUrl}::${config.model}`;
  const cached = cache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  let modelsUrl: string;
  try {
    const base = new URL(config.baseUrl);
    modelsUrl = `${base.origin}/api/v1/models`;
  } catch {
    return null;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5_000);
  let value: boolean | null = null;
  try {
    const response = await fetchImpl(modelsUrl, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
      cache: "no-store",
    });
    if (response.ok) {
      const payload = (await response.json()) as { data?: OpenRouterModel[] };
      const match = payload.data?.find(
        (model) => model.id === config.model,
      );
      if (match) {
        const modalities = match.architecture?.input_modalities;
        value = Array.isArray(modalities) && modalities.includes("image");
      }
    }
  } catch {
    value = null;
  } finally {
    clearTimeout(timer);
  }

  cache.set(key, { expiresAt: Date.now() + CACHE_TTL_MS, value });
  return value;
}
