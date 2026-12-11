"use client";

import {
  AlertTriangle,
  Cloud,
  Cpu,
  Loader2,
  MessageSquareText,
  RotateCcw,
  Sparkles,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { VoiceControls } from "@/components/voice/VoiceControls";
import type { AIAnalysis, AIErrorCode } from "@/lib/ai/types";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { errorMessageKey } from "@/lib/i18n/error-messages";

export type AnalysisState = "idle" | "loading" | "success" | "error";

export function AnalysisResult({
  state,
  analysis,
  errorCode,
  onRetry,
}: {
  state: AnalysisState;
  analysis: AIAnalysis | null;
  errorCode: AIErrorCode | null;
  onRetry: () => void;
}) {
  const { t } = useLanguage();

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
        <ProviderBadge analysis={analysis} />
      </CardHeader>

      <CardContent className="flex flex-col gap-5">
        <div>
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
            </div>
          )}

          {state === "loading" && (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <Loader2
                aria-hidden="true"
                className="size-9 animate-spin text-accent"
              />
              <h3 className="text-lg font-semibold text-fg">
                {t.analysis.loadingTitle}
              </h3>
              <p className="max-w-sm text-base leading-relaxed text-muted">
                {t.analysis.loadingText}
              </p>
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
                <Button variant="ghost" size="md" onClick={onRetry}>
                  <RotateCcw aria-hidden="true" className="size-4" />
                  {t.photo.analyse}
                </Button>
              </div>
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

function ProviderBadge({ analysis }: { analysis: AIAnalysis | null }) {
  const { t } = useLanguage();

  if (!analysis) {
    return <Badge tone="neutral">{t.analysis.providerNone}</Badge>;
  }

  return analysis.provider === "cloud" ? (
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
