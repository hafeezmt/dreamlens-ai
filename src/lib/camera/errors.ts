export type CameraErrorKey =
  | "permissionDenied"
  | "noCamera"
  | "inUse"
  | "insecure"
  | "unsupported"
  | "cameraError";

/**
 * Map browser camera errors to stable message keys. Browsers report these
 * differently (NotAllowedError, NotFoundError, NotReadableError, ...), and some
 * bonus cases are mapped to a generic message rather than shown raw.
 */
export function cameraErrorToKey(error: unknown): CameraErrorKey {
  const name =
    error && typeof error === "object" && "name" in error
      ? String((error as { name?: unknown }).name)
      : "";

  switch (name) {
    case "NotAllowedError":
    case "PermissionDeniedError":
    case "SecurityError":
      return "permissionDenied";
    case "NotFoundError":
    case "DevicesNotFoundError":
      return "noCamera";
    case "NotReadableError":
    case "TrackStartError":
      return "inUse";
    default:
      return "cameraError";
  }
}

export function isCameraSupported(): boolean {
  return (
    typeof navigator !== "undefined" &&
    typeof navigator.mediaDevices !== "undefined" &&
    typeof navigator.mediaDevices.getUserMedia === "function"
  );
}

export function isSecureCameraContext(): boolean {
  if (typeof window === "undefined") {
    return true;
  }
  if (window.isSecureContext) {
    return true;
  }
  const { hostname } = window.location;
  return hostname === "localhost" || hostname === "127.0.0.1";
}
