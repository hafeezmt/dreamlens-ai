"use client";

import { useRef, useState } from "react";
import {
  Camera,
  CameraOff,
  Loader2,
  RefreshCw,
  SwitchCamera,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { useCamera } from "@/hooks/useCamera";
import { captureVideoFrame } from "@/lib/camera/capture";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

export function CameraPanel({
  onCapture,
}: {
  onCapture: (blob: Blob) => void;
}) {
  const { t } = useLanguage();
  const videoRef = useRef<HTMLVideoElement>(null);
  const camera = useCamera(videoRef);
  const [captureError, setCaptureError] = useState<string | null>(null);
  const [capturing, setCapturing] = useState(false);

  const isActive = camera.status === "active";
  const isStarting = camera.status === "starting";
  const errorKey = camera.errorKey;

  async function handleCapture() {
    if (!videoRef.current || capturing) {
      return;
    }
    setCaptureError(null);
    setCapturing(true);
    try {
      const blob = await captureVideoFrame(videoRef.current);
      onCapture(blob);
    } catch {
      setCaptureError(t.camera.captureFailed);
    } finally {
      setCapturing(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-line bg-black">
        <video
          ref={videoRef}
          muted
          playsInline
          autoPlay
          aria-label={t.camera.previewLabel}
          className={
            isActive || isStarting
              ? "size-full object-cover"
              : "invisible size-full"
          }
        >
          <track kind="captions" />
        </video>

        {!isActive && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-panel-2/80 px-6 text-center">
            <Camera aria-hidden="true" className="size-10 text-muted" />
            <p className="max-w-xs text-sm text-muted">
              {isStarting ? t.camera.starting : t.camera.previewLabel}
            </p>
          </div>
        )}
      </div>

      {errorKey && (
        <p
          role="alert"
          className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm font-medium text-danger"
        >
          {t.camera[errorKey]}
        </p>
      )}

      {captureError && (
        <p
          role="alert"
          className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm font-medium text-danger"
        >
          {captureError}
        </p>
      )}

      {isActive ? (
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button
            size="lg"
            onClick={handleCapture}
            disabled={capturing}
            className="flex-1"
          >
            {capturing ? (
              <Loader2 aria-hidden="true" className="size-5 animate-spin" />
            ) : (
              <Camera aria-hidden="true" className="size-5" />
            )}
            {t.camera.capture}
          </Button>

          {camera.hasMultipleCameras && (
            <Button
              variant="secondary"
              size="lg"
              onClick={() => {
                void camera.switchCamera();
              }}
              aria-label={t.camera.switch}
            >
              <SwitchCamera aria-hidden="true" className="size-5" />
              <span className="hidden sm:inline">{t.camera.switch}</span>
            </Button>
          )}

          <Button
            variant="secondary"
            size="lg"
            onClick={camera.stop}
            aria-label={t.camera.stop}
          >
            <CameraOff aria-hidden="true" className="size-5" />
            <span className="hidden sm:inline">{t.camera.stop}</span>
          </Button>
        </div>
      ) : (
        <Button
          size="lg"
          onClick={() => {
            void camera.start();
          }}
          disabled={isStarting}
          className="w-full"
        >
          {isStarting ? (
            <Loader2 aria-hidden="true" className="size-5 animate-spin" />
          ) : (
            <RefreshCw aria-hidden="true" className="size-5" />
          )}
          {isStarting ? t.camera.starting : t.camera.start}
        </Button>
      )}

      <p className="text-sm text-muted">{t.photo.privacyNotice}</p>
    </div>
  );
}
