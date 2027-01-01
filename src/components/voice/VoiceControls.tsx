"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, Square, Volume2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useSpeech } from "@/hooks/useSpeech";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { LANGUAGE_LABELS, type Language } from "@/lib/i18n/types";
import { hasVoiceForLanguage } from "@/lib/speech/speech";

const AUTO_SPEAK_KEY = "dreamlens.auto-speak";
const SPEECH_RATE_KEY = "dreamlens.speech-rate";

const SPEECH_RATES = [
  { value: 0.8, label: "rateSlow" },
  { value: 0.95, label: "rateNormal" },
  { value: 1.2, label: "rateFast" },
] as const;

function readAutoSpeak(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const stored = window.localStorage.getItem(AUTO_SPEAK_KEY);
    return stored === null ? true : stored === "true";
  } catch {
    return true;
  }
}

function readSpeechRate(): number {
  if (typeof window === "undefined") return 0.95;
  try {
    const stored = Number(window.localStorage.getItem(SPEECH_RATE_KEY));
    return SPEECH_RATES.some((option) => option.value === stored)
      ? stored
      : 0.95;
  } catch {
    return 0.95;
  }
}

export function VoiceControls({
  text,
  language,
}: {
  text: string;
  language: Language;
}) {
  const { t, format } = useLanguage();
  const speech = useSpeech();
  const { stop, speak } = speech;
  const [requested, setRequested] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(readAutoSpeak);
  const [rate, setRate] = useState(readSpeechRate);
  const spokenRef = useRef<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(AUTO_SPEAK_KEY, String(autoSpeak));
    } catch {
      // The preference is optional in private browsing.
    }
    if (!autoSpeak) {
      stop();
    }
  }, [autoSpeak, stop]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SPEECH_RATE_KEY, String(rate));
    } catch {
      // The preference is optional in private browsing.
    }
  }, [rate]);

  useEffect(() => {
    stop();
    spokenRef.current = null;
  }, [text, language, stop]);

  useEffect(() => {
    if (!autoSpeak || !speech.supported) return;
    const trimmed = text.trim();
    if (!trimmed) return;
    const key = `${language}:${trimmed}`;
    if (spokenRef.current === key) return;
    spokenRef.current = key;
    setRequested(true);
    speak(trimmed, language, rate);
  }, [autoSpeak, speech.supported, text, language, speak, rate]);

  const voiceAvailable = hasVoiceForLanguage(speech.voices, language);

  const message = !speech.supported
    ? t.voice.unsupported
    : speech.paused
      ? t.voice.paused
      : speech.speaking
        ? t.voice.speaking
        : speech.errorKey === "failed"
        ? t.voice.failed
        : !autoSpeak
          ? t.voice.autoSpeakOff
          : requested && text && !voiceAvailable
            ? format(t.voice.noVoice, { language: LANGUAGE_LABELS[language] })
            : t.voice.autoSpeakOn;

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-line/90 bg-panel-2/70 p-4 shadow-inner shadow-black/10">
      <h3 className="text-base font-semibold text-fg">{t.voice.heading}</h3>

      <label className="flex cursor-pointer items-start gap-3 rounded-lg p-1">
        <input
          type="checkbox"
          checked={autoSpeak}
          onChange={(event) => setAutoSpeak(event.target.checked)}
          disabled={!speech.supported}
          className="mt-1 size-5 shrink-0 accent-accent-strong focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/60 focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
        />
        <span className="flex flex-col gap-1">
          <span className="text-base font-semibold text-fg">
            {t.voice.autoSpeak}
          </span>
          <span className="text-sm leading-relaxed text-muted">
            {t.voice.autoSpeakHint}
          </span>
        </span>
      </label>

      <label className="flex flex-wrap items-center gap-3 text-sm font-semibold text-fg">
        {t.voice.rate}
        <select
          value={rate}
          onChange={(event) => {
            const nextRate = Number(event.target.value);
            setRate(nextRate);
            if (speech.speaking && !speech.paused && text.trim()) {
              spokenRef.current = `${language}:${text.trim()}`;
              setRequested(true);
              speech.speak(text, language, nextRate);
            }
          }}
          disabled={!speech.supported}
          className="min-h-11 rounded-xl border border-line bg-panel px-3 text-base font-medium text-fg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/60"
        >
          {SPEECH_RATES.map((option) => (
            <option key={option.value} value={option.value}>
              {t.voice[option.label]}
            </option>
          ))}
        </select>
      </label>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button
          variant="secondary"
          size="lg"
          className="flex-1"
          onClick={() => {
            spokenRef.current = `${language}:${text.trim()}`;
            setRequested(true);
            speech.speak(text, language, rate);
          }}
          disabled={!speech.supported || !text}
        >
          <Volume2 aria-hidden="true" className="size-5" />
          {t.voice.listen}
        </Button>

        <Button
          variant="secondary"
          size="lg"
          className="flex-1"
          onClick={() => {
            if (speech.paused) {
              speech.resume();
            } else {
              speech.pause();
            }
          }}
          disabled={!speech.supported || !speech.speaking}
        >
          {speech.paused ? (
            <Play aria-hidden="true" className="size-4" />
          ) : (
            <Pause aria-hidden="true" className="size-4" />
          )}
          {speech.paused ? t.voice.resume : t.voice.pause}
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
