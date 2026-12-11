import {
  AIError,
  type AIAnalysis,
  type AnalyzeInput,
  type AnalyzeOptions,
  type AIErrorCode,
} from "@/lib/ai/types";

interface ErrorPayload {
  error?: {
    code?: string;
    message?: string;
    retryAfterSeconds?: number;
  };
}

function isErrorCode(value: unknown): value is AIErrorCode {
  return typeof value === "string" && value.length > 0;
}

/** Call the server-side analysis route. The API key never reaches the browser. */
export async function analyzeImageViaCloud(
  input: AnalyzeInput,
  options: AnalyzeOptions = {},
): Promise<AIAnalysis> {
  const form = new FormData();
  const imageBytes = new Uint8Array(input.image.bytes);
  const blob = new Blob([imageBytes], { type: input.image.mimeType });
  form.append("image", blob, input.image.fileName ?? "capture.jpg");
  form.append("language", input.language);

  let response: Response;
  try {
    response = await fetch("/api/analyze", {
      method: "POST",
      body: form,
      signal: options.signal,
    });
  } catch {
    if (options.signal?.aborted) {
      throw new AIError("provider_timeout", "The request was cancelled.");
    }
    throw new AIError("network_error", "The server could not be reached.");
  }

  if (!response.ok) {
    let payload: ErrorPayload | null = null;
    try {
      payload = (await response.json()) as ErrorPayload;
    } catch {
      payload = null;
    }
    const code = payload?.error?.code;
    const retryAfter = payload?.error?.retryAfterSeconds;
    throw new AIError(
      isErrorCode(code) ? code : "provider_error",
      payload?.error?.message ?? "Image analysis failed.",
      response.status,
      typeof retryAfter === "number" && retryAfter >= 0
        ? retryAfter
        : undefined,
    );
  }

  const payload = (await response.json()) as Partial<AIAnalysis>;
  if (typeof payload.description !== "string" || !payload.description.trim()) {
    throw new AIError(
      "provider_error",
      "The server returned an empty description.",
    );
  }

  return {
    description: payload.description.trim(),
    language: input.language,
    provider: "cloud",
    model: typeof payload.model === "string" ? payload.model : undefined,
  };
}
