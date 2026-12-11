import { LANGUAGE_TAGS, type Language } from "@/lib/i18n/types";

export const SPEECH_LANG_TAGS: Record<Language, string> = {
  en: "en-US",
  ha: "ha-NG",
};

export function isSpeechSynthesisSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.speechSynthesis !== "undefined" &&
    window.speechSynthesis !== null &&
    typeof window.SpeechSynthesisUtterance === "function"
  );
}

/**
 * Find a voice whose primary language tag matches. Hausa voices are uncommon,
 * so callers must communicate when the default voice is used instead.
 */
export function findVoiceForLanguage(
  voices: readonly SpeechSynthesisVoice[],
  language: Language,
): SpeechSynthesisVoice | null {
  const wanted = LANGUAGE_TAGS[language].toLowerCase();
  const exact = voices.find(
    (voice) => voice.lang.toLowerCase() === SPEECH_LANG_TAGS[language].toLowerCase(),
  );
  if (exact) {
    return exact;
  }
  return (
    voices.find(
      (voice) => voice.lang.toLowerCase().split(/[-_]/)[0] === wanted,
    ) ?? null
  );
}

export function hasVoiceForLanguage(
  voices: readonly SpeechSynthesisVoice[],
  language: Language,
): boolean {
  return findVoiceForLanguage(voices, language) !== null;
}
