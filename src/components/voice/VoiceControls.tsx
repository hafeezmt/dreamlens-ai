"use client";

import { useEffect, useState } from "react";
import { Square, Volume2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useSpeech } from "@/hooks/useSpeech";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { LANGUAGE_LABELS, type Language } from "@/lib/i18n/types";
import { hasVoiceForLanguage } from "@/lib/speech/speech";

export function VoiceControls({
  text,
  language,
}: {
  text: string;
  language: Language;
}) {
  const { t, format } = useLanguage();
  const speech = useSpeech();
  const { stop } = speech;
  const [requested, setRequested] = useState(false);

  useEffect(() => {
    stop();
    // Stop any ongoing speech when the description or language changes.
  }, [text, language, stop]);

  const voiceAvailable = hasVoiceForLanguage(speech.voices, language);

  const message = !speech.supported
    ? t.voice.unsupported
    : speech.speaking
      ? t.voice.speaking
      : speech.errorKey === "failed"
        ? t.voice.failed
        : requested && text && !voiceAvailable
          ? format(t.voice.noVoice, { language: LANGUAGE_LABELS[language] })
          : "";

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-line bg-panel-2/60 p-4">
      <h3 className="text-base font-semibold text-fg">{t.voice.heading}</h3>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button
          variant="secondary"
          size="lg"
          className="flex-1"
          onClick={() => {
            setRequested(true);
            speech.speak(text, language);
          }}
          disabled={!speech.supported || !text}
        >
          <Volume2 aria-hidden="true" className="size-5" />
          {t.voice.listen}
        </Button>

        <Button
          variant="secondary"
          size="lg"
          onClick={() => {
            speech.stop();
            setRequested(false);
          }}
          disabled={!speech.supported || !speech.speaking}
        >
          <Square aria-hidden="true" className="size-4" />
          {t.voice.stop}
        </Button>
      </div>

      <p aria-live="polite" className="min-h-5 text-sm text-muted">
        {message}
      </p>
    </div>
  );
}
