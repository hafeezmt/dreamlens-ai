"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  Cloud,
  Copy,
  Cpu,
  Loader2,
  MessageSquareText,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { VoiceControls } from "@/components/voice/VoiceControls";
import type {
  AIAnalysis,
  AIErrorCode,
  ProviderMode,
} from "@/lib/ai/types";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { errorMessageKey } from "@/lib/i18n/error-messages";

export type AnalysisState = "idle" | "loading" | "success" | "error";

export function AnalysisResult({
  state,
  analysis,
  provider,
  errorCode,
  retryAfterSeconds,
  elapsedSeconds = 0,
  onRetry,
  onCancel,
}: {
  state: AnalysisState;
  analysis: AIAnalysis | null;
  provider: ProviderMode | null;
  errorCode: AIErrorCode | null;
  retryAfterSeconds: number | null;
  elapsedSeconds?: number;
  onRetry: () => void;
  onCancel?: () => void;
}) {
  const { t, format } = useLanguage();
  const activeProvider = analysis?.provider ?? provider;
  const [copyState, setCopyState] = useState<{
    description: string;
    status: "copied" | "failed";
  } | null>(null);
  const copyStatus =
    analysis && copyState?.description === analysis.description
      ? copyState.status
      : "idle";
  const resultRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!copyState) return;
    const timer = setTimeout(() => setCopyState(null), 3000);
    return () => clearTimeout(timer);
  }, [copyState]);

  useEffect(() => {
    if (state === "success" || state === "error") {
      // Move the reading position to the new result instead of leaving focus
      // on a button that may no longer exist.
      resultRef.current?.focus();
    }
  }, [state, analysis?.description, errorCode]);

  async function copyDescription() {
    if (!analysis) return;
    try {
      if (
        typeof navigator === "undefined" ||
        !navigator.clipboard?.writeText
      ) {
        throw new Error("Clipboard unavailable");
      }
      await navigator.clipboard.writeText(analysis.description);
      setCopyState({ description: analysis.description, status: "copied" });
    } catch {
      setCopyState({ description: analysis.description, status: "failed" });
    }
  }

  return (
    <Card aria-labelledby="analysis-heading" aria-busy={state === "loading"}>
      <CardHeader className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id="analysis-heading"
          className="flex items-center gap-2 text-xl font-bold text-fg"
        >
          <Sparkles aria-hidden="true" className="size-5 text-accent" />
          {t.analysis.heading}
        </h2>
        <ProviderBadge provider={activeProvider} />
      </CardHeader>

      <CardContent className="flex flex-col gap-5">
        <div ref={resultRef} tabIndex={-1} className="focus:outline-none">
          {state === "idle" && (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <MessageSquareText
                aria-hidden="true"
                className="size-10 text-muted"
              />
              <h3 className="text-lg font-semibold text-fg">
                {t.analysis.emptyTitle}
              </h3>
              <p className="max-w-sm text-base leading-relaxed text-muted">
                {t.analysis.emptyText}
              </p>
              <p className="max-w-sm text-sm leading-relaxed text-muted">
                {t.analysis.emptyHint}
              </p>
            </div>
          )}

          {state === "loading" && (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <Loader2
                aria-hidden="true"
                className="size-9 animate-spin text-accent"
              />
              <h3 className="text-lg font-semibold text-fg">
                {activeProvider === "cloud"
                  ? t.analysis.loadingCloudTitle
                  : activeProvider === "local"
                    ? t.analysis.loadingLocalTitle
                    : t.analysis.loadingChoosingTitle}
              </h3>
              <p className="max-w-sm text-base leading-relaxed text-muted">
                {activeProvider === "cloud"
                  ? t.analysis.loadingCloudText
                  : activeProvider === "local"
                    ? t.analysis.loadingLocalText
                    : t.analysis.loadingChoosingText}
              </p>
              {elapsedSeconds > 0 && (
                <p className="text-sm font-medium text-muted">
                  {format(t.analysis.elapsed, { seconds: elapsedSeconds })}
                </p>
              )}
              {onCancel && (
                <Button
                  variant="secondary"
                  size="md"
                  onClick={onCancel}
                  aria-keyshortcuts="Escape"
                >
                  <X aria-hidden="true" className="size-4" />
                  {t.analysis.cancel}
                </Button>
              )}
            </div>
          )}

          {state === "error" && (
            <div className="flex flex-col items-start gap-4">
              <div className="flex items-center gap-2 text-danger">
                <AlertTriangle aria-hidden="true" className="size-6" />
                <h3 className="text-lg font-semibold">
                  {t.analysis.errorTitle}
                </h3>
              </div>
              <p className="text-base leading-relaxed text-muted">
                {t.errors[errorMessageKey(errorCode ?? "unknown")]}
              </p>
              {retryAfterSeconds !== null && retryAfterSeconds > 0 && (
                <p className="text-sm font-medium text-warn">
                  {format(t.analysis.retryAfter, {
                    seconds: retryAfterSeconds,
                  })}
                </p>
              )}
              <Button variant="secondary" onClick={onRetry}>
                <RotateCcw aria-hidden="true" className="size-4" />
                {t.photo.analyse}
              </Button>
            </div>
          )}

          {state === "success" && analysis && (
            <div className="flex flex-col gap-4">
              <p
                lang={analysis.language}
                className="text-lg leading-relaxed text-fg sm:text-xl"
              >
                {analysis.description}
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <Badge tone="accent">
                  {t.analysis.languageLabel}:{" "}
                  {analysis.language === "ha" ? "Hausa" : "English"}
                </Badge>
                {analysis.model && (
                  <Badge tone="neutral">
                    {t.analysis.modelLabel}: {analysis.model}
                  </Badge>
                )}
                <Button variant="ghost" size="md" onClick={onRetry}>
                  <RotateCcw aria-hidden="true" className="size-4" />
                  {t.photo.analyse}
                </Button>
                <Button
                  variant="ghost"
                  size="md"
                  onClick={() => {
                    void copyDescription();
                  }}
                >
                  {copyStatus === "copied" ? (
                    <Check aria-hidden="true" className="size-4 text-success" />
                  ) : (
                    <Copy aria-hidden="true" className="size-4" />
                  )}
                  {copyStatus === "copied"
                    ? t.analysis.copied
                    : t.analysis.copy}
                </Button>
              </div>
              <p aria-live="polite" className="sr-only">
                {copyStatus === "copied"
                  ? t.analysis.copied
                  : copyStatus === "failed"
                    ? t.analysis.copyFailed
                    : ""}
              </p>
              {analysis.noticeCode === "local_english_only" && (
                <p className="rounded-xl border border-warn/40 bg-warn/10 px-4 py-3 text-sm leading-relaxed text-warn">
                  {t.analysis.localEnglishOnly}
                </p>
              )}
              <p className="text-sm leading-relaxed text-muted">
                {analysis.provider === "local"
                  ? t.analysis.localNotice
                  : t.analysis.cloudNotice}
              </p>
              <VoiceControls
                text={analysis.description}
                language={analysis.language}
              />
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function ProviderBadge({ provider }: { provider: ProviderMode | null }) {
  const { t } = useLanguage();

  if (!provider) {
    return <Badge tone="neutral">{t.analysis.providerNone}</Badge>;
  }

  return provider === "cloud" ? (
    <Badge tone="accent">
      <Cloud aria-hidden="true" className="size-3.5" />
      {t.analysis.providerCloud}
    </Badge>
  ) : (
    <Badge tone="success">
      <Cpu aria-hidden="true" className="size-3.5" />
      {t.analysis.providerLocal}
    </Badge>
  );
}
