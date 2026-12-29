import { describe, expect, it } from "vitest";

import {
  detectImageType,
  MAX_IMAGE_BYTES,
  validateImage,
} from "@/lib/validation/image";

const PNG = Uint8Array.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
]);
const JPEG = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46]);
const WEBP = Uint8Array.from([
  0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
]);

describe("detectImageType", () => {
  it("detects supported formats from magic bytes", () => {
    expect(detectImageType(PNG)).toBe("image/png");
    expect(detectImageType(JPEG)).toBe("image/jpeg");
    expect(detectImageType(WEBP)).toBe("image/webp");
  });

  it("rejects unknown content", () => {
    expect(detectImageType(Uint8Array.from([1, 2, 3, 4]))).toBeNull();
    expect(detectImageType(new Uint8Array())).toBeNull();
  });
});

describe("validateImage", () => {
  it("accepts a valid JPEG", () => {
    const result = validateImage(JPEG, "image/jpeg");
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.image.mimeType).toBe("image/jpeg");
      expect(result.image.size).toBe(JPEG.byteLength);
    }
  });

  it("uses detected bytes rather than trusting the declared type", () => {
    const result = validateImage(PNG, "image/jpeg");
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.image.mimeType).toBe("image/png");
    }
  });

  it("rejects empty images", () => {
    const result = validateImage(new Uint8Array(), "image/jpeg");
    expect(result).toMatchObject({ ok: false, code: "empty_image" });
  });

  it("rejects files over the size limit", () => {
    const result = validateImage(JPEG, "image/jpeg", { maxBytes: 4 });
    expect(result).toMatchObject({ ok: false, code: "image_too_large" });
  });

  it("rejects unsupported MIME types", () => {
    const result = validateImage(JPEG, "image/gif");
    expect(result).toMatchObject({ ok: false, code: "unsupported_type" });
  });

  it("rejects spoofed files that are not images", () => {
    const result = validateImage(
      Uint8Array.from([0x25, 0x50, 0x44, 0x46]),
      "image/png",
    );
    expect(result).toMatchObject({ ok: false, code: "invalid_image" });
  });

  it("defaults to an 8 MB limit", () => {
    expect(MAX_IMAGE_BYTES).toBe(8 * 1024 * 1024);
  });

  it("normalizes uppercase and parameterized MIME types", () => {
    const result = validateImage(JPEG, "IMAGE/JPEG; charset=binary");
    expect(result).toMatchObject({ ok: true, image: { mimeType: "image/jpeg" } });
  });
});
