"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Camera,
  CameraOff,
  Flashlight,
  ImagePlus,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  ScanEye,
  Square,
  SwitchCamera,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { useCamera } from "@/hooks/useCamera";
import { captureVideoFrame } from "@/lib/camera/capture";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

const MAX_CONTINUOUS_SCANS = 10;
const INTERVAL_OPTIONS = [5, 10, 20] as const;

export interface CaptureOptions {
  continuous?: boolean;
}

export function CameraPanel({
  onCapture,
  busy = false,
  autoStart = false,
}: {
  onCapture: (
    blob: Blob,
    options?: CaptureOptions,
  ) => boolean | void | Promise<boolean | void>;
  busy?: boolean;
  /** Start the camera immediately, for example after choosing to retake. */
  autoStart?: boolean;
}) {
  const { t, format } = useLanguage();
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const camera = useCamera(videoRef);
  const [captureError, setCaptureError] = useState<string | null>(null);
  const [capturing, setCapturing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [continuousEnabled, setContinuousEnabled] = useState(false);
  const [continuousRunning, setContinuousRunning] = useState(false);
  const [continuousPaused, setContinuousPaused] = useState(false);
  const [intervalSeconds, setIntervalSeconds] = useState<number>(10);
  const [scanCount, setScanCount] = useState(0);
  const [continuousMessage, setContinuousMessage] = useState<{
    text: string;
    error: boolean;
  } | null>(null);
  const inFlight = useRef(false);
  const busyRef = useRef(busy);
  const autoStarted = useRef(false);
  const startCamera = camera.start;

  useEffect(() => {
    busyRef.current = busy;
  }, [busy]);

  useEffect(() => {
    if (!autoStart || autoStarted.current) {
      return;
    }
    autoStarted.current = true;
    void startCamera();
  }, [autoStart, startCamera]);

  const isActive = camera.status === "active";
  const isStarting = camera.status === "starting";
  const errorKey = camera.errorKey;

  const stopContinuous = useCallback((announce: boolean) => {
    setContinuousRunning(false);
    setContinuousPaused(false);
    if (announce) {
      setContinuousMessage({ text: t.camera.continuousStopped, error: false });
    }
  }, [t]);

  useEffect(() => {
    if (isActive || !continuousRunning) {
      return;
    }
    // Stop after the camera has actually gone away, not during render.
    const timer = setTimeout(() => stopContinuous(false), 0);
    return () => clearTimeout(timer);
  }, [isActive, continuousRunning, stopContinuous]);

  const runCapture = useCallback(
    async (continuous: boolean): Promise<boolean> => {
      if (!videoRef.current || inFlight.current) {
        return false;
      }
      if (busyRef.current) {
        // The previous scan is still being described. Skip this tick rather
        // than overlapping uploads.
        return true;
      }
      inFlight.current = true;
      if (!continuous) setCapturing(true);
      setCaptureError(null);
      try {
        const blob = await captureVideoFrame(videoRef.current);
        const outcome = await onCapture(blob, { continuous });
        return outcome !== false;
      } catch {
        setCaptureError(t.camera.captureFailed);
        return false;
      } finally {
        inFlight.current = false;
        if (!continuous) setCapturing(false);
      }
    },
    [onCapture, t],
  );

  useEffect(() => {
    if (!continuousRunning || continuousPaused || !isActive) {
      return;
    }

    const timer = setInterval(() => {
      if (busyRef.current || inFlight.current) {
        return;
      }
      if (scanCount >= MAX_CONTINUOUS_SCANS) {
        stopContinuous(true);
        return;
      }
      void runCapture(true).then((ok) => {
        if (!ok) {
          setContinuousPaused(true);
          setContinuousMessage({
            text: t.camera.continuousError,
            error: true,
          });
          return;
        }
        const next = Math.min(scanCount + 1, MAX_CONTINUOUS_SCANS);
        setScanCount(next);
        if (next >= MAX_CONTINUOUS_SCANS) {
          stopContinuous(true);
        }
      });
    }, intervalSeconds * 1000);

    return () => clearInterval(timer);
  }, [
    continuousRunning,
    continuousPaused,
    intervalSeconds,
    isActive,
    runCapture,
    scanCount,
    stopContinuous,
    t,
  ]);

  useEffect(() => {
    if (!isActive) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Enter" || (!event.ctrlKey && !event.metaKey)) {
        return;
      }
      if (busyRef.current || inFlight.current) {
        return;
      }
      event.preventDefault();
      void runCapture(false);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isActive, runCapture]);

  function startContinuous() {
    setScanCount(0);
    setContinuousPaused(false);
    setContinuousRunning(true);
    setContinuousMessage({ text: t.camera.continuousStarted, error: false });
  }

  function handleStopCamera() {
    stopContinuous(false);
    camera.stop();
  }

  function submitFile(file: File | undefined) {
    if (!file || busyRef.current || inFlight.current) {
      return;
    }
    setCaptureError(null);
    void Promise.resolve(onCapture(file)).then((outcome) => {
      if (outcome === false) {
        setCaptureError(t.camera.captureFailed);
      }
    });
  }

  function handleFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Allow choosing the same file again after an error.
    event.target.value = "";
    submitFile(file);
  }

  function handleDragOver(event: React.DragEvent<HTMLDivElement>) {
    if (busy || capturing) return;
    event.preventDefault();
    setIsDragging(true);
  }

  function handleDragLeave(event: React.DragEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setIsDragging(false);
    }
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file && (!file.type || file.type.startsWith("image/"))) {
      submitFile(file);
    }
  }

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`flex flex-col gap-4 rounded-2xl transition-colors ${
        isDragging ? "bg-accent/5 ring-2 ring-accent/70 ring-offset-2 ring-offset-panel" : ""
      }`}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-line bg-black shadow-inner shadow-black/40">
        <video
          ref={videoRef}
          muted
          playsInline
          autoPlay
          aria-label={t.camera.previewLabel}
          className={`size-full object-cover ${
            camera.facingMode === "user" ? "-scale-x-100" : ""
          } ${isActive || isStarting ? "" : "invisible"}`}
        >
          <track kind="captions" />
        </video>

        {!isActive && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gradient-to-b from-panel-2/85 to-ink/90 px-6 text-center">
            <div className="flex size-14 items-center justify-center rounded-2xl bg-accent/10 ring-1 ring-accent/20">
              <Camera aria-hidden="true" className="size-7 text-accent" />
            </div>
            <p className="max-w-xs text-sm leading-relaxed text-muted">
              {isStarting ? t.camera.starting : t.camera.previewLabel}
            </p>
          </div>
        )}

        {continuousRunning && (
          <p className="absolute left-3 top-3 flex items-center gap-2 rounded-full bg-black/70 px-3 py-1.5 text-sm font-semibold text-white">
            <ScanEye aria-hidden="true" className="size-4" />
            {continuousPaused
              ? t.camera.continuousPaused
              : format(t.camera.continuousRunning, {
                  seconds: intervalSeconds,
                })}
          </p>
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
        <div className="flex flex-col gap-4">
          <Button
            size="lg"
            onClick={() => {
              void runCapture(false);
            }}
            disabled={capturing || busy}
            aria-keyshortcuts="Control+Enter Meta+Enter"
            className="w-full"
          >
            {capturing || busy ? (
              <Loader2 aria-hidden="true" className="size-5 animate-spin" />
            ) : (
              <Camera aria-hidden="true" className="size-5" />
            )}
            {capturing
              ? t.camera.capturing
              : busy
                ? t.camera.describing
                : t.camera.describe}
          </Button>
          <p className="text-center text-sm text-muted">
            {t.camera.describeHint}
          </p>

          <div className="flex flex-col gap-3 sm:flex-row">
            {camera.hasMultipleCameras && (
              <Button
                variant="secondary"
                size="lg"
                className="flex-1"
                onClick={() => {
                  stopContinuous(false);
                  void camera.switchCamera();
                }}
                aria-label={t.camera.switch}
                disabled={continuousRunning}
              >
                <SwitchCamera aria-hidden="true" className="size-5" />
                <span className="hidden sm:inline">{t.camera.switch}</span>
              </Button>
            )}

            {camera.torchSupported && (
              <Button
                variant="secondary"
                size="lg"
                className="flex-1"
                aria-pressed={camera.torchOn}
                onClick={() => {
                  void camera.toggleTorch();
                }}
              >
                <Flashlight aria-hidden="true" className="size-5" />
                {camera.torchOn ? t.camera.flashOff : t.camera.flashOn}
              </Button>
            )}

            <Button
              variant="secondary"
              size="lg"
              className="flex-1"
              onClick={handleStopCamera}
              aria-label={t.camera.stop}
            >
              <CameraOff aria-hidden="true" className="size-5" />
              <span>{t.camera.stop}</span>
            </Button>
          </div>

          <details className="rounded-xl border border-line bg-panel-2/50 p-4">
            <summary className="cursor-pointer text-base font-semibold text-fg">
              {t.camera.continuousTitle}
            </summary>
            <div className="mt-3 flex flex-col gap-4">
              <p className="text-sm leading-relaxed text-muted">
                {t.camera.continuousHint}
              </p>
              <p className="rounded-lg border border-warn/30 bg-warn/10 px-3 py-2 text-sm leading-relaxed text-warn">
                {t.camera.continuousDisclosure}
              </p>

              {!continuousRunning && (
                <label className="flex flex-col gap-2 text-sm font-semibold text-fg">
                  {t.camera.continuousEvery}
                  <select
                    value={intervalSeconds}
                    onChange={(event) =>
                      setIntervalSeconds(Number(event.target.value))
                    }
                    className="min-h-12 rounded-xl border border-line bg-panel px-3 text-base text-fg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/60"
                  >
                    {INTERVAL_OPTIONS.map((seconds) => (
                      <option key={seconds} value={seconds}>
                        {format(t.camera.continuousSeconds, { seconds })}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <label className="flex cursor-pointer items-start gap-3 rounded-lg p-1">
                <input
                  type="checkbox"
                  checked={continuousEnabled}
                  onChange={(event) => {
                    setContinuousEnabled(event.target.checked);
                    if (!event.target.checked) {
                      stopContinuous(false);
                      setContinuousMessage(null);
                    }
                  }}
                  disabled={continuousRunning}
                  className="mt-1 size-5 shrink-0 accent-accent-strong focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/60"
                />
                <span className="text-base text-fg">
                  {t.camera.continuousEnable}
                </span>
              </label>

              {continuousEnabled && (
                <p className="text-sm text-muted">
                  {format(t.camera.continuousLimit, {
                    count: MAX_CONTINUOUS_SCANS,
                  })}
                </p>
              )}

              {continuousEnabled && (
                <div className="flex flex-col gap-3 sm:flex-row">
                  {!continuousRunning ? (
                    <Button
                      size="lg"
                      className="flex-1"
                      onClick={startContinuous}
                      disabled={!continuousEnabled}
                    >
                      <Play aria-hidden="true" className="size-5" />
                      {t.camera.continuousStart}
                    </Button>
                  ) : (
                    <>
                      <Button
                        variant="secondary"
                        size="lg"
                        className="flex-1"
                        onClick={() => {
                          setContinuousPaused((paused) => !paused);
                          setContinuousMessage({
                            text: continuousPaused
                              ? t.camera.continuousStarted
                              : t.camera.continuousPaused,
                            error: false,
                          });
                        }}
                      >
                        {continuousPaused ? (
                          <Play aria-hidden="true" className="size-5" />
                        ) : (
                          <Pause aria-hidden="true" className="size-5" />
                        )}
                        {continuousPaused
                          ? t.camera.continuousResume
                          : t.camera.continuousPause}
                      </Button>
                      <Button
                        variant="danger"
                        size="lg"
                        className="flex-1"
                        onClick={() => stopContinuous(true)}
                      >
                        <Square aria-hidden="true" className="size-4" />
                        {t.camera.continuousStop}
                      </Button>
                    </>
                  )}
                </div>
              )}

              {continuousRunning && (
                <p className="text-sm font-semibold text-fg">
                  {format(t.camera.continuousCount, { count: scanCount })}
                </p>
              )}

              <p
                role="status"
                aria-live="polite"
                className={
                  continuousMessage?.error
                    ? "text-sm font-medium text-danger"
                    : "text-sm text-muted"
                }
              >
                {continuousMessage?.text}
              </p>
            </div>
          </details>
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

      <div className="flex flex-col gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFile}
          aria-label={t.camera.upload}
          className="sr-only"
        />
        <Button
          variant="secondary"
          size="lg"
          onClick={() => fileInputRef.current?.click()}
          disabled={busy}
        >
          <ImagePlus aria-hidden="true" className="size-5" />
          {t.camera.upload}
        </Button>
        <p className="text-sm text-muted">{t.camera.uploadHint}</p>
      </div>

      <p className="text-sm text-muted">{t.photo.privacyNotice}</p>
    </div>
  );
}
