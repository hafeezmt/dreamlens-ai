import { NextResponse } from "next/server";

import {
  createCloudProvider,
  isOpenRouterBaseUrl,
  readCloudProviderConfig,
} from "@/lib/ai/cloud-provider";
import { checkOpenRouterModelSupportsImages } from "@/lib/ai/openrouter";
import { AIError, toAIError } from "@/lib/ai/types";
import { isLanguage, DEFAULT_LANGUAGE } from "@/lib/i18n/types";
import { MAX_IMAGE_BYTES, validateImage } from "@/lib/validation/image";

export const maxDuration = 60;

const FORM_OVERHEAD_BYTES = 512 * 1024;

export async function POST(request: Request) {
  const config = readCloudProviderConfig();
  const provider = createCloudProvider(config);
  if (!provider || !config) {
    return errorResponse(
      new AIError(
        "ai_not_configured",
        "Cloud AI is not configured for this deployment.",
      ),
    );
  }

  const contentLength = Number(request.headers.get("content-length"));
  if (
    Number.isFinite(contentLength) &&
    contentLength > MAX_IMAGE_BYTES + FORM_OVERHEAD_BYTES
  ) {
    return errorResponse(
      new AIError("image_too_large", "The uploaded photo is too large."),
    );
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return errorResponse(
      new AIError("invalid_image", "The request did not contain a valid image."),
    );
  }

  const imageEntry = form.get("image");
  const languageValue = form.get("language");
  const language = isLanguage(languageValue)
    ? languageValue
    : DEFAULT_LANGUAGE;

  if (!(imageEntry instanceof File)) {
    return errorResponse(
      new AIError("invalid_image", "No image file was supplied."),
    );
  }

  if (imageEntry.size > MAX_IMAGE_BYTES) {
    return errorResponse(
      new AIError("image_too_large", "The uploaded photo is too large."),
    );
  }

  let bytes: Uint8Array;
  try {
    bytes = new Uint8Array(await imageEntry.arrayBuffer());
  } catch {
    return errorResponse(
      new AIError("invalid_image", "The image could not be read."),
    );
  }

  const validation = validateImage(bytes, imageEntry.type);
  if (!validation.ok) {
    return errorResponse(
      new AIError(validation.code as AIError["code"], validation.message),
    );
  }

  if (isOpenRouterBaseUrl(config.baseUrl)) {
    // Never send an image to a model that has declared itself text-only. An
    // unknown result (catalogue unreachable) is allowed through so a temporary
    // outage of the catalogue does not disable a working vision model.
    const effectiveConfig =
      language === "ha" && config.hausaModel
        ? { ...config, model: config.hausaModel }
        : config;
    const supportsImages =
      await checkOpenRouterModelSupportsImages(effectiveConfig);
    if (supportsImages === false) {
      return errorResponse(
        new AIError(
          "provider_error",
          "The configured AI model does not accept image input. Choose a vision-capable model.",
        ),
      );
    }
  }

  try {
    const analysis = await provider.analyze(
      {
        image: {
          bytes: validation.image.bytes,
          mimeType: validation.image.mimeType,
          fileName: imageEntry.name || "upload.jpg",
        },
        language,
      },
      { signal: request.signal },
    );

    return NextResponse.json(
      {
        description: analysis.description,
        provider: analysis.provider,
        language: analysis.language,
        model: analysis.model,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return errorResponse(toAIError(error));
  }
}

function errorResponse(error: AIError) {
  return NextResponse.json(
    {
      error: {
        code: error.code,
        message: error.message,
        retryAfterSeconds: error.retryAfterSeconds,
      },
    },
    {
      status: error.status,
      headers: { "Cache-Control": "no-store" },
    },
  );
}
