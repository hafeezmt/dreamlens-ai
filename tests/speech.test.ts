import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useSpeech } from "@/hooks/useSpeech";
import {
  findVoiceForLanguage,
  hasVoiceForLanguage,
  SPEECH_LANG_TAGS,
} from "@/lib/speech/speech";

function voice(lang: string, name = lang): SpeechSynthesisVoice {
  return {
    default: false,
    lang,
    localService: true,
    name,
    voiceURI: name,
  };
}

class FakeUtterance {
  text: string;
  lang = "";
  voice: SpeechSynthesisVoice | null = null;
  rate = 1;
  pitch = 1;
  onstart: (() => void) | null = null;
  onend: (() => void) | null = null;
  onerror: ((event: { error: string }) => void) | null = null;

  constructor(text: string) {
    this.text = text;
  }
}

const voices = [voice("en-US", "English US"), voice("ha-NG", "Hausa")];

describe("voice selection", () => {
  it("finds exact and primary-language matches", () => {
    expect(findVoiceForLanguage(voices, "ha")?.lang).toBe("ha-NG");
    expect(findVoiceForLanguage([voice("en-GB")], "en")?.lang).toBe("en-GB");
  });

  it("returns null when no matching voice exists", () => {
    expect(findVoiceForLanguage([voice("fr-FR")], "ha")).toBeNull();
    expect(hasVoiceForLanguage([voice("fr-FR")], "ha")).toBe(false);
  });

  it("uses the right speech tags", () => {
    expect(SPEECH_LANG_TAGS.ha).toBe("ha-NG");
    expect(SPEECH_LANG_TAGS.en).toBe("en-US");
  });
});

describe("useSpeech", () => {
  const speak = vi.fn();
  const cancel = vi.fn();
  const synth = {
    speak,
    cancel,
    resume: vi.fn(),
    getVoices: () => voices,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };

  beforeEach(() => {
    vi.stubGlobal("SpeechSynthesisUtterance", FakeUtterance);
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: synth,
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    delete (window as { speechSynthesis?: unknown }).speechSynthesis;
  });

  it("speaks with a matching voice and language", () => {
    const { result } = renderHook(() => useSpeech());
    expect(result.current.supported).toBe(true);

    act(() => {
      result.current.speak("A red door.", "ha");
    });

    expect(cancel).toHaveBeenCalled();
    expect(speak).toHaveBeenCalledOnce();
    const utterance = speak.mock.calls[0][0] as FakeUtterance;
    expect(utterance.text).toBe("A red door.");
    expect(utterance.lang).toBe("ha-NG");
    expect(utterance.voice?.name).toBe("Hausa");
  });

  it("reports when a matching voice is unavailable", () => {
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: { ...synth, getVoices: () => [voice("fr-FR")] },
    });
    const { result } = renderHook(() => useSpeech());

    let outcome: { ok: boolean; usedMatchingVoice: boolean } | undefined;
    act(() => {
      outcome = result.current.speak("Bonjour", "ha");
    });

    expect(outcome).toEqual({ ok: true, usedMatchingVoice: false });
  });

  it("stops speech on request", () => {
    const { result } = renderHook(() => useSpeech());
    act(() => {
      result.current.stop();
    });
    expect(cancel).toHaveBeenCalled();
    expect(result.current.speaking).toBe(false);
  });

  it("reports unsupported speech instead of throwing", () => {
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: undefined,
    });
    const { result } = renderHook(() => useSpeech());
    expect(result.current.supported).toBe(false);

    let outcome: { ok: boolean } | undefined;
    act(() => {
      outcome = result.current.speak("Hello", "en");
    });
    expect(outcome?.ok).toBe(false);
    expect(result.current.errorKey).toBe("unsupported");
  });
});
