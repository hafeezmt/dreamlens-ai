export interface CaptureOptions {
  maxDimension?: number;
  quality?: number;
  mimeType?: "image/jpeg" | "image/webp";
}

export class CaptureError extends Error {
  readonly reason: "empty_frame" | "canvas_unavailable" | "encode_failed";

  constructor(reason: CaptureError["reason"], message: string) {
    super(message);
    this.name = "CaptureError";
    this.reason = reason;
  }
}

/**
 * Draw the current video frame to an offscreen canvas and encode it.
 * Large frames are scaled down to keep uploads small without losing context.
 */
export async function captureVideoFrame(
  video: HTMLVideoElement,
  options: CaptureOptions = {},
): Promise<Blob> {
  const width = video.videoWidth;
  const height = video.videoHeight;

  if (!width || !height) {
    throw new CaptureError(
      "empty_frame",
      "The camera did not provide a frame to capture.",
    );
  }

  const maxDimension = options.maxDimension ?? 1600;
  const scale = Math.min(1, maxDimension / Math.max(width, height));
  const targetWidth = Math.max(1, Math.round(width * scale));
  const targetHeight = Math.max(1, Math.round(height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const context = canvas.getContext("2d");
  if (!context) {
    throw new CaptureError(
      "canvas_unavailable",
      "This browser cannot prepare the captured image.",
    );
  }

  context.drawImage(video, 0, 0, targetWidth, targetHeight);

  const mimeType = options.mimeType ?? "image/jpeg";
  const quality = options.quality ?? 0.85;

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, mimeType, quality);
  });

  if (!blob) {
    throw new CaptureError(
      "encode_failed",
      "The captured frame could not be encoded.",
    );
  }

  return blob;
}

/** Stop every track on a media stream, releasing the camera. */
export function stopStream(stream: MediaStream | null | undefined): void {
  stream?.getTracks().forEach((track) => {
    try {
      track.stop();
    } catch {
      // A track that is already stopped throws in some browsers.
    }
  });
}
