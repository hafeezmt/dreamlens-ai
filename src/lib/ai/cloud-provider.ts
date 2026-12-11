import { getSystemPrompt, getUserPrompt } from "@/lib/ai/prompts";
import {
  AIError,
  type AIAnalysis,
  type AnalyzeInput,
  type AnalyzeOptions,
  type VisionProvider,
} from "@/lib/ai/types";

export interface CloudProviderConfig {
  baseUrl: string;
  apiKey: string;
  model: string;
  timeoutMs: number;
  fetchImpl?: typeof fetch;
}

const DEFAULT_TIMEOUT_MS = 45_000;

/**
 * Build the chat-completions endpoint from a provider base URL.
 * Owners may supply either `https://host/v1` or a full completions URL.
 */
export function chatCompletionsUrl(baseUrl: string): string {
  const trimmed = baseUrl.replace(/\/+$/, "");
  if (trimmed.endsWith("/chat/completions")) {
    return trimmed;
  }
  return `${trimmed}/chat/completions`;
}

export function readCloudProviderConfig(
  env: Record<string, string | undefined> = process.env,
): CloudProviderConfig | null {
  const baseUrl = env.DREAMLENS_AI_BASE_URL?.trim();
  const apiKey = env.DREAMLENS_AI_API_KEY?.trim();
  const model = env.DREAMLENS_AI_MODEL?.trim();

  if (!baseUrl || !apiKey || !model) {
    return null;
  }

  const parsedTimeout = Number(env.DREAMLENS_AI_TIMEOUT_MS);
  const timeoutMs =
    Number.isFinite(parsedTimeout) && parsedTimeout >= 5_000
      ? parsedTimeout
      : DEFAULT_TIMEOUT_MS;

  return { baseUrl, apiKey, model, timeoutMs };
}

function extractTextContent(content: unknown): string | null {
  if (typeof content === "string") {
    return content.trim() || null;
  }

  if (Array.isArray(content)) {
    const text = content
      .map((part) => {
        if (
          part &&
          typeof part === "object" &&
          "type" in part &&
          "text" in part &&
          (part as { type?: unknown }).type === "text" &&
          typeof (part as { text?: unknown }).text === "string"
        ) {
          return (part as { text: string }).text;
        }
        return "";
      })
      .join(" ")
      .trim();
    return text || null;
  }

  return null;
}

export class CloudVisionProvider implements VisionProvider {
  readonly mode = "cloud" as const;
  readonly model: string;
  private readonly config: CloudProviderConfig;
  private readonly fetchImpl: typeof fetch;

  constructor(config: CloudProviderConfig) {
    this.config = config;
    this.model = config.model;
    this.fetchImpl = config.fetchImpl ?? fetch;
  }

  async analyze(
    input: AnalyzeInput,
    options: AnalyzeOptions = {},
  ): Promise<AIAnalysis> {
    const { image, language } = input;
    const dataUrl = `data:${image.mimeType};base64,${Buffer.from(
      image.bytes,
    ).toString("base64")}`;

    const controller = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, this.config.timeoutMs);

    const onExternalAbort = () => controller.abort();
    options.signal?.addEventListener("abort", onExternalAbort, { once: true });

    let response: Response;
    try {
      response = await this.fetchImpl(chatCompletionsUrl(this.config.baseUrl), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.config.apiKey}`,
        },
        body: JSON.stringify({
          model: this.config.model,
          temperature: 0.2,
          max_tokens: 260,
          messages: [
            { role: "system", content: getSystemPrompt(language) },
            {
              role: "user",
              content: [
                { type: "text", text: getUserPrompt(language) },
                { type: "image_url", image_url: { url: dataUrl } },
              ],
            },
          ],
        }),
        signal: controller.signal,
      });
    } catch {
      if (timedOut) {
        throw new AIError(
          "provider_timeout",
          "The AI service did not respond in time.",
        );
      }
      if (options.signal?.aborted) {
        throw new AIError("provider_timeout", "The request was cancelled.");
      }
      throw new AIError("network_error", "The AI service could not be reached.");
    } finally {
      clearTimeout(timer);
      options.signal?.removeEventListener("abort", onExternalAbort);
    }

    if (response.status === 429) {
      throw new AIError(
        "rate_limited",
        "The AI service is receiving too many requests.",
      );
    }
    if (response.status === 408 || response.status === 504) {
      throw new AIError("provider_timeout", "The AI service timed out.");
    }
    if (!response.ok) {
      throw new AIError(
        "provider_error",
        `The AI service returned HTTP ${response.status}.`,
      );
    }

    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      throw new AIError(
        "provider_error",
        "The AI service returned an unreadable response.",
      );
    }

    const content = extractTextContent(
      (
        payload as {
          choices?: Array<{ message?: { content?: unknown } }>;
        }
      )?.choices?.[0]?.message?.content,
    );

    if (!content) {
      throw new AIError(
        "provider_error",
        "The AI service returned an empty description.",
      );
    }

    const responseModel =
      payload &&
      typeof payload === "object" &&
      typeof (payload as { model?: unknown }).model === "string"
        ? (payload as { model: string }).model
        : this.config.model;

    return {
      description: content,
      language,
      provider: "cloud",
      model: responseModel,
    };
  }
}

export function createCloudProvider(
  config: CloudProviderConfig | null = readCloudProviderConfig(),
): CloudVisionProvider | null {
  return config ? new CloudVisionProvider(config) : null;
}
