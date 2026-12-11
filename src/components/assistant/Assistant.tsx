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

import { AnalysisResult, type AnalysisState } from "@/components/assistant/AnalysisResult";
import { CameraPanel } from "@/components/camera/CameraPanel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { AIOrchestrator } from "@/lib/ai/ai-orchestrator";
import { analyzeImageViaCloud } from "@/lib/ai/cloud-client";
import { localProvider } from "@/lib/ai/local-provider";
import {
  isAIError,
  type AIAnalysis,
  type AIErrorCode,
} from "@/lib/ai/types";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { errorMessageKey } from "@/lib/i18n/error-messages";

interface Photo {
  blob: Blob;
  url: string;
}

interface AIStatusResponse {
  cloudConfigured?: boolean;
}

export function Assistant() {
  const { t, language } = useLanguage();
  const online = useOnlineStatus();
  const [cloudConfigured, setCloudConfigured] = useState<boolean | null>(null);
  const [localStatus] = useState(() => localProvider.getStatus());
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [analysis, setAnalysis] = useState<AIAnalysis | null>(null);
  const [analysisState, setAnalysisState] = useState<AnalysisState>("idle");
  const [errorCode, setErrorCode] = useState<AIErrorCode | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const photoRef = useRef<Photo | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/ai/status", { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((payload: AIStatusResponse | null) => {
        setCloudConfigured(payload?.cloudConfigured === true);
      })
      .catch(() => {
        setCloudConfigured(null);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    return () => {
      if (photoRef.current) {
        URL.revokeObjectURL(photoRef.current.url);
      }
      abortRef.current?.abort();
    };
  }, []);

  const handleCapture = useCallback(
    (blob: Blob) => {
      if (photoRef.current) {
        URL.revokeObjectURL(photoRef.current.url);
      }
      const next = { blob, url: URL.createObjectURL(blob) };
      photoRef.current = next;
      setPhoto(next);
      setAnalysis(null);
      setErrorCode(null);
      setAnalysisState("idle");
      setAnnouncement(t.camera.captured);
    },
    [t],
  );

  const handleRetake = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    if (photoRef.current) {
      URL.revokeObjectURL(photoRef.current.url);
    }
    photoRef.current = null;
    setPhoto(null);
    setAnalysis(null);
    setErrorCode(null);
    setAnalysisState("idle");
    setAnnouncement(t.camera.stopped);
  }, [t]);

  const runAnalysis = useCallback(async () => {
    const current = photoRef.current;
    if (!current || analysisState === "loading") {
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setAnalysisState("loading");
    setAnalysis(null);
    setErrorCode(null);
    setAnnouncement(t.status.analysing);

    const orchestrator = new AIOrchestrator({
      cloudConfigured: cloudConfigured !== false,
      isOnline: () => navigator.onLine,
      analyzeCloud: (input) => analyzeImageViaCloud(input),
      localProvider,
    });

    try {
      const bytes = new Uint8Array(await current.blob.arrayBuffer());
      const result = await orchestrator.analyze(
        {
          image: {
            bytes,
            mimeType: current.blob.type || "image/jpeg",
            fileName: "dreamlens-capture.jpg",
          },
          language,
        },
        { signal: controller.signal },
      );

      if (controller.signal.aborted) {
        return;
      }

      setAnalysis(result);
      setAnalysisState("success");
      setAnnouncement(t.analysis.resultAnnouncement);
    } catch (error) {
      if (controller.signal.aborted) {
        return;
      }
      const code = isAIError(error) ? error.code : "unknown";
      setErrorCode(code);
      setAnalysisState("error");
      setAnnouncement(t.errors[errorMessageKey(code)]);
    }
  }, [analysisState, cloudConfigured, language, t]);

  const showSetupNotice =
    cloudConfigured === false && localStatus.state !== "ready";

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
              ? t.status.cloudAvailable
              : t.status.cloudUnavailable}
          </Badge>
        )}
        {localStatus.state === "ready" && (
          <Badge tone="success">
            <Cpu aria-hidden="true" className="size-3.5" />
            {t.status.localAvailable}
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
            <Badge tone={photo ? "success" : "neutral"}>
              {photo ? t.photo.readyTitle : t.status.cameraOff}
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
                    {t.photo.readyTitle}
                  </h3>
                  <p className="mt-1 text-base text-muted">
                    {t.photo.readyText}
                  </p>
                </div>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <Button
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
                  <Button
                    variant="secondary"
                    size="lg"
                    onClick={handleRetake}
                    disabled={analysisState === "loading"}
                  >
                    <RotateCcw aria-hidden="true" className="size-4" />
                    {t.photo.retake}
                  </Button>
                </div>
                <p className="text-sm text-muted">{t.photo.privacyNotice}</p>
              </div>
            ) : (
              <CameraPanel onCapture={handleCapture} />
            )}
          </CardContent>
        </Card>

        <AnalysisResult
          state={analysisState}
          analysis={analysis}
          errorCode={errorCode}
          onRetry={() => {
            void runAnalysis();
          }}
        />
      </div>
    </section>
  );
}
