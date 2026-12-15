"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

import type { Language } from "@/lib/i18n/types";
import {
  findVoiceForLanguage,
  isSpeechSynthesisSupported,
  SPEECH_LANG_TAGS,
} from "@/lib/speech/speech";

export type SpeechErrorKey = "unsupported" | "failed" | null;

function subscribeToNothing(): () => void {
  return () => {};
}

export interface SpeakResult {
  ok: boolean;
  usedMatchingVoice: boolean;
}

export function useSpeech() {
  const supported = useSyncExternalStore(
    subscribeToNothing,
    isSpeechSynthesisSupported,
    () => false,
  );
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [speaking, setSpeaking] = useState(false);
  const [paused, setPaused] = useState(false);
  const [errorKey, setErrorKey] = useState<SpeechErrorKey>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    if (!isSpeechSynthesisSupported()) {
      return;
    }

    const synth = window.speechSynthesis;
    const loadVoices = () => setVoices(synth.getVoices());
    loadVoices();
    synth.addEventListener("voiceschanged", loadVoices);

    return () => {
      synth.removeEventListener("voiceschanged", loadVoices);
      synth.cancel();
    };
  }, []);

  const stop = useCallback(() => {
    if (!isSpeechSynthesisSupported()) {
      return;
    }
    window.speechSynthesis.cancel();
    utteranceRef.current = null;
    setSpeaking(false);
    setPaused(false);
  }, []);

  const pause = useCallback(() => {
    if (!isSpeechSynthesisSupported() || !utteranceRef.current) {
      return;
    }
    // Some engines expose pause/resume but throw when nothing is queued.
    try {
      window.speechSynthesis.pause();
      setPaused(true);
    } catch {
      setErrorKey("failed");
    }
  }, []);

  const resume = useCallback(() => {
    if (!isSpeechSynthesisSupported()) {
      return;
    }
    try {
      window.speechSynthesis.resume();
      setPaused(false);
    } catch {
      setErrorKey("failed");
    }
  }, []);

  const speak = useCallback(
    (text: string, language: Language, rate = 0.95): SpeakResult => {
      if (!isSpeechSynthesisSupported()) {
        setErrorKey("unsupported");
        return { ok: false, usedMatchingVoice: false };
      }

      const trimmed = text.trim();
      if (!trimmed) {
        return { ok: false, usedMatchingVoice: false };
      }

      const synth = window.speechSynthesis;
      synth.cancel();

      const voice = findVoiceForLanguage(voices, language);
      const utterance = new SpeechSynthesisUtterance(trimmed);
      utterance.lang = voice?.lang ?? SPEECH_LANG_TAGS[language];
      if (voice) {
        utterance.voice = voice;
      }
      utterance.rate = Math.min(2, Math.max(0.5, rate));
      utterance.pitch = 1;

      utterance.onstart = () => {
        setSpeaking(true);
        setPaused(false);
        setErrorKey(null);
      };
      utterance.onend = () => {
        setSpeaking(false);
        setPaused(false);
        utteranceRef.current = null;
      };
      utterance.onerror = (event) => {
        setSpeaking(false);
        setPaused(false);
        utteranceRef.current = null;
        // Cancellation is a normal user action, not an error.
        if (
          event.error !== "canceled" &&
          event.error !== "interrupted"
        ) {
          setErrorKey("failed");
        }
      };

      utteranceRef.current = utterance;
      // Chrome occasionally pauses synthesis after a previous cancel.
      synth.resume();
      synth.speak(utterance);
      setPaused(false);
      setErrorKey(null);

      return { ok: true, usedMatchingVoice: voice !== null };
    },
    [voices],
  );

  return {
    supported,
    voices,
    speaking,
    paused,
    errorKey,
    speak,
    pause,
    resume,
    stop,
  };
}
