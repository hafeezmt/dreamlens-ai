"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Camera,
  Cloud,
  Cpu,
  Info,
  Loader2,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";

import {
  AnalysisResult,
  type AnalysisState,
} from "@/components/assistant/AnalysisResult";
import { CameraPanel, type CaptureOptions } from "@/components/camera/CameraPanel";
import { LocalModelPanel } from "@/components/local-model/LocalModelPanel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { useLocalModel } from "@/hooks/useLocalModel";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { AIOrchestrator } from "@/lib/ai/ai-orchestrator";
import { analyzeImageViaCloud } from "@/lib/ai/cloud-client";
import { localProvider } from "@/lib/ai/local-provider";
import {
  isAIError,
  type AIAnalysis,
  type AIErrorCode,
  type ProviderMode,
} from "@/lib/ai/types";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { errorMessageKey } from "@/lib/i18n/error-messages";

interface Photo {
  blob: Blob;
  url: string;
}

interface AIStatusResponse {
  cloudConfigured?: boolean;
  cloudModelSupportsImages?: boolean | null;
}

export function Assistant() {
  const { t, language } = useLanguage();
  const online = useOnlineStatus();
  const local = useLocalModel();
  const [cloudConfigured, setCloudConfigured] = useState<boolean | null>(null);
  const [cloudSupportsImages, setCloudSupportsImages] = useState<
    boolean | null
  >(null);
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [analysis, setAnalysis] = useState<AIAnalysis | null>(null);
  const [analysisState, setAnalysisState] = useState<AnalysisState>("idle");
  const [activeProvider, setActiveProvider] = useState<ProviderMode | null>(
    null,
  );
  const [errorCode, setErrorCode] = useState<AIErrorCode | null>(null);
  const [retryAfterSeconds, setRetryAfterSeconds] = useState<number | null>(
    null,
  );
  const [announcement, setAnnouncement] = useState("");
  const [autoStartCamera, setAutoStartCamera] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const photoRef = useRef<Photo | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const analysingRef = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/ai/status", { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((payload: AIStatusResponse | null) => {
        setCloudConfigured(payload?.cloudConfigured === true);
        setCloudSupportsImages(
          typeof payload?.cloudModelSupportsImages === "boolean"
            ? payload.cloudModelSupportsImages
            : null,
        );
      })
      .catch(() => {
        setCloudConfigured(null);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (analysisState !== "loading") {
      return;
    }
    const startedAt = Date.now();
    const timer = setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);
    return () => clearInterval(timer);
  }, [analysisState]);

  useEffect(() => {
    return () => {
      if (photoRef.current) {
        URL.revokeObjectURL(photoRef.current.url);
      }
      abortRef.current?.abort();
    };
  }, []);

  const replacePhoto = useCallback((blob: Blob) => {
    if (photoRef.current) {
      URL.revokeObjectURL(photoRef.current.url);
    }
    const next = { blob, url: URL.createObjectURL(blob) };
    photoRef.current = next;
    setPhoto(next);
  }, []);

  const analyzeBlob = useCallback(
    async (blob: Blob): Promise<boolean> => {
      if (analysingRef.current) {
        return false;
      }
      analysingRef.current = true;

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setElapsedSeconds(0);
      setAnalysisState("loading");
      setActiveProvider(null);
      setAnalysis(null);
      setErrorCode(null);
      setRetryAfterSeconds(null);
      setAnnouncement(t.status.analysing);

      const orchestrator = new AIOrchestrator({
        cloudConfigured: cloudConfigured !== false,
        isOnline: () => navigator.onLine,
        analyzeCloud: (input) => analyzeImageViaCloud(input),
        localProvider,
      });

      try {
        const bytes = new Uint8Array(await blob.arrayBuffer());
        const result = await orchestrator.analyze(
          {
            image: {
              bytes,
              mimeType: blob.type || "image/jpeg",
              fileName: "dreamlens-capture.jpg",
            },
            language,
          },
          {
            signal: controller.signal,
            onProvider: (provider) => {
              if (!controller.signal.aborted) {
                setActiveProvider(provider);
                setAnnouncement(
                  provider === "cloud"
                    ? t.photo.cloudProcessing
                    : t.photo.localProcessing,
                );
              }
            },
          },
        );

        if (controller.signal.aborted) {
          return false;
        }

        setActiveProvider(result.provider);
        setAnalysis(result);
        setAnalysisState("success");
        setAnnouncement(t.analysis.resultAnnouncement);
        return true;
      } catch (error) {
        if (controller.signal.aborted) {
          return false;
        }
        const code = isAIError(error) ? error.code : "unknown";
        setErrorCode(code);
        setRetryAfterSeconds(
          isAIError(error) ? (error.retryAfterSeconds ?? null) : null,
        );
        setActiveProvider(null);
        setAnalysisState("error");
        setAnnouncement(t.errors[errorMessageKey(code)]);
        return false;
      } finally {
        analysingRef.current = false;
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
      }
    },
    [cloudConfigured, language, t],
  );

  const handleCapture = useCallback(
    async (blob: Blob, options: CaptureOptions = {}) => {
      if (!options.continuous) {
        setAutoStartCamera(false);
        replacePhoto(blob);
        setAnnouncement(t.camera.captured);
      }
      return analyzeBlob(blob);
    },
    [analyzeBlob, replacePhoto, t],
  );

  const handleRetake = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    analysingRef.current = false;
    if (photoRef.current) {
      URL.revokeObjectURL(photoRef.current.url);
    }
    photoRef.current = null;
    setPhoto(null);
    setAnalysis(null);
    setActiveProvider(null);
    setErrorCode(null);
    setRetryAfterSeconds(null);
    setAnalysisState("idle");
    // Retaking should not make the user press "Start camera" again.
    setAutoStartCamera(true);
    setAnnouncement(t.camera.stopped);
  }, [t]);

  const runAnalysis = useCallback(async () => {
    const current = photoRef.current;
    if (!current) return;
    await analyzeBlob(current.blob);
  }, [analyzeBlob]);

  const cancelAnalysis = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    analysingRef.current = false;
    setActiveProvider(null);
    setAnalysisState("idle");
    setAnnouncement(t.analysis.cancelled);
  }, [t]);

  useEffect(() => {
    if (analysisState !== "loading") {
      return;
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        cancelAnalysis();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [analysisState, cancelAnalysis]);

  const showSetupNotice =
    cloudConfigured === false && !local.status.installed;
  const localReady =
    local.status.state === "ready" || local.status.state === "installed";

  const processingMessage =
    analysisState !== "loading"
      ? null
      : activeProvider === "cloud"
        ? t.photo.cloudProcessing
        : activeProvider === "local"
          ? t.photo.localProcessing
          : t.photo.choosingProvider;

  const photoTitle =
    analysisState === "success"
      ? t.photo.successTitle
      : analysisState === "error"
        ? t.photo.errorTitle
        : t.photo.readyTitle;
  const analysisFinished =
    analysisState === "success" || analysisState === "error";
  const photoBadgeTone = !photo
    ? "neutral"
    : analysisState === "error"
      ? "danger"
      : analysisState === "loading"
        ? "accent"
        : "success";

  return (
    <section
      aria-labelledby="workspace-heading"
      className="mx-auto w-full max-w-6xl px-4 pb-12 sm:px-6"
    >
      <h2 id="workspace-heading" className="sr-only">
        {t.hero.eyebrow}
      </h2>

      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <Badge tone={online ? "success" : "warning"}>
          {online ? t.status.online : t.status.offline}
        </Badge>
        {cloudConfigured !== null && (
          <Badge tone={cloudConfigured ? "accent" : "warning"}>
            <Cloud aria-hidden="true" className="size-3.5" />
            {cloudConfigured
              ? cloudSupportsImages === false
                ? t.status.cloudModelUnsupported
                : t.status.cloudAvailable
              : t.status.cloudUnavailable}
          </Badge>
        )}
        {local.status.state === "ready" && (
          <Badge tone="success">
            <Cpu aria-hidden="true" className="size-3.5" />
            {t.status.localAvailable}
          </Badge>
        )}
        {local.status.state === "installed" && (
          <Badge tone="accent">
            <Cpu aria-hidden="true" className="size-3.5" />
            {t.status.localInstalled}
          </Badge>
        )}
        {local.status.state === "loading" && (
          <Badge tone="accent">
            <Loader2 aria-hidden="true" className="size-3.5 animate-spin" />
            {t.status.localLoading}
          </Badge>
        )}
        {local.status.state === "unsupported" && (
          <Badge tone="warning">
            <Cpu aria-hidden="true" className="size-3.5" />
            {t.status.localUnsupported}
          </Badge>
        )}
      </div>

      {showSetupNotice && (
        <div className="mb-5 flex items-start gap-3 rounded-2xl border border-warn/40 bg-warn/10 px-4 py-3">
          <Info aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-warn" />
          <div className="flex flex-col gap-1 text-sm text-warn">
            <p className="font-semibold">{t.setup.title}</p>
            <p>{t.setup.cloudMissing}</p>
            <p>{t.setup.localMissing}</p>
            <p className="text-warn/80">{t.setup.notOwner}</p>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card aria-labelledby="capture-heading">
          <CardHeader className="flex flex-wrap items-center justify-between gap-3">
            <h2
              id="capture-heading"
              className="flex items-center gap-2 text-xl font-bold text-fg"
            >
              <Camera aria-hidden="true" className="size-5 text-accent" />
              {t.camera.heading}
            </h2>
            <Badge tone={photoBadgeTone}>
              {photo ? photoTitle : t.status.cameraOff}
            </Badge>
          </CardHeader>
          <CardContent>
            {photo ? (
              <div className="flex flex-col gap-4">
                <div className="overflow-hidden rounded-xl border border-line bg-black">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo.url}
                    alt={t.camera.photoLabel}
                    className="mx-auto max-h-[420px] w-full object-contain"
                  />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-fg">
                    {photoTitle}
                  </h3>
                  <p className="mt-1 text-base text-muted">
                    {analysisState === "success"
                      ? t.photo.describedText
                      : analysisState === "error"
                        ? t.photo.errorText
                        : t.photo.readyText}
                  </p>
                </div>

                {processingMessage && (
                  <p className="flex items-center gap-2 rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 text-sm font-medium text-fg">
                    <Loader2
                      aria-hidden="true"
                      className="size-4 animate-spin text-accent"
                    />
                    {processingMessage}
                  </p>
                )}

                <div className="flex flex-col gap-3 sm:flex-row">
                  {analysisFinished && (
                    <Button
                      size="lg"
                      className="flex-1"
                      onClick={handleRetake}
                    >
                      <RotateCcw aria-hidden="true" className="size-4" />
                      {t.photo.retake}
                    </Button>
                  )}
                  <Button
                    variant={analysisFinished ? "secondary" : "primary"}
                    size="lg"
                    className="flex-1"
                    onClick={() => {
                      void runAnalysis();
                    }}
                    disabled={analysisState === "loading"}
                  >
                    {analysisState === "loading" ? (
                      <Loader2
                        aria-hidden="true"
                        className="size-5 animate-spin"
                      />
                    ) : (
                      <ShieldCheck aria-hidden="true" className="size-5" />
                    )}
                    {analysisState === "loading"
                      ? t.photo.analysing
                      : t.photo.analyse}
                  </Button>
                  {!analysisFinished && (
                    <Button
                      variant="secondary"
                      size="lg"
                      onClick={handleRetake}
                    >
                      <RotateCcw aria-hidden="true" className="size-4" />
                      {analysisState === "loading"
                        ? t.photo.retakeNow
                        : t.photo.retake}
                    </Button>
                  )}
                </div>
                <p className="text-sm text-muted">{t.photo.privacyNotice}</p>
              </div>
            ) : (
              <CameraPanel
                onCapture={handleCapture}
                busy={analysisState === "loading"}
                autoStart={autoStartCamera}
              />
            )}
          </CardContent>
        </Card>

        <AnalysisResult
          state={analysisState}
          analysis={analysis}
          provider={activeProvider}
          errorCode={errorCode}
          retryAfterSeconds={retryAfterSeconds}
          elapsedSeconds={elapsedSeconds}
          onRetry={() => {
            void runAnalysis();
          }}
          onCancel={cancelAnalysis}
        />
      </div>

      <div className="mt-6">
        <LocalModelPanel />
      </div>

      {!online && !localReady && (
        <p className="mt-5 rounded-2xl border border-warn/40 bg-warn/10 px-4 py-3 text-sm text-warn">
          {t.analysis.offlineNotice}
        </p>
      )}
    </section>
  );
}
