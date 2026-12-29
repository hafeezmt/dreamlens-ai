import type { Language } from "@/lib/i18n/types";

export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

export const ACCEPTED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type AcceptedImageType = (typeof ACCEPTED_IMAGE_TYPES)[number];

export interface ImageValidationOptions {
  maxBytes?: number;
  allowedTypes?: readonly string[];
}

export type ImageValidationErrorCode =
  | "empty_image"
  | "image_too_large"
  | "unsupported_type"
  | "invalid_image";

export interface ValidatedImage {
  bytes: Uint8Array;
  mimeType: AcceptedImageType;
  size: number;
  language: Language;
}

export type ImageValidationFailure = {
  ok: false;
  code: ImageValidationErrorCode;
  message: string;
};

export type ImageValidationSuccess = {
  ok: true;
  image: Omit<ValidatedImage, "language">;
};

export type ImageValidationResult = ImageValidationSuccess | ImageValidationFailure;

export function isAcceptedImageType(
  value: string,
  allowedTypes: readonly string[] = ACCEPTED_IMAGE_TYPES,
): value is AcceptedImageType {
  const normalized = value.split(";")[0].trim().toLowerCase();
  return allowedTypes.includes(normalized);
}

function startsWith(bytes: Uint8Array, signature: number[]): boolean {
  return signature.every((byte, index) => bytes[index] === byte);
}

/**
 * Detect an image format from magic bytes. Client-supplied MIME types are not
 * trusted on their own: a request must contain a real image of a supported type.
 */
export function detectImageType(bytes: Uint8Array): AcceptedImageType | null {
  if (bytes.length >= 3 && startsWith(bytes, [0xff, 0xd8, 0xff])) {
    return "image/jpeg";
  }

  if (
    bytes.length >= 8 &&
    startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  ) {
    return "image/png";
  }

  if (
    bytes.length >= 12 &&
    startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }

  return null;
}

export function validateImage(
  bytes: Uint8Array,
  declaredType: string,
  options: ImageValidationOptions = {},
): ImageValidationResult {
  const maxBytes = options.maxBytes ?? MAX_IMAGE_BYTES;
  const allowedTypes = options.allowedTypes ?? ACCEPTED_IMAGE_TYPES;

  if (bytes.byteLength === 0) {
    return {
      ok: false,
      code: "empty_image",
      message: "The image is empty.",
    };
  }

  if (bytes.byteLength > maxBytes) {
    return {
      ok: false,
      code: "image_too_large",
      message: `The image is larger than ${Math.round(maxBytes / (1024 * 1024))} MB.`,
    };
  }

  if (!isAcceptedImageType(declaredType, allowedTypes)) {
    return {
      ok: false,
      code: "unsupported_type",
      message: "Only JPEG, PNG, and WebP images are supported.",
    };
  }

  const detected = detectImageType(bytes);
  if (!detected || !allowedTypes.includes(detected)) {
    return {
      ok: false,
      code: "invalid_image",
      message: "The uploaded file is not a valid image.",
    };
  }

  // A mismatch between the declared and actual format is suspicious; use the
  // magic-byte result but only when it is also allowed.
  return {
    ok: true,
    image: {
      bytes,
      mimeType: detected,
      size: bytes.byteLength,
    },
  };
}
