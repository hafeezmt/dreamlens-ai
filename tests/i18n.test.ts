import { describe, expect, it } from "vitest";

import type { AIErrorCode } from "@/lib/ai/types";
import { dictionaries, en, formatMessage } from "@/lib/i18n/dictionaries";
import { errorMessageKey } from "@/lib/i18n/error-messages";
import { isLanguage, LANGUAGE_LABELS, LANGUAGES } from "@/lib/i18n/types";

function keyPaths(value: unknown, prefix = ""): string[] {
  if (value === null || typeof value !== "object") {
    return [prefix];
  }
  return Object.entries(value as Record<string, unknown>).flatMap(
    ([key, child]) => keyPaths(child, prefix ? `${prefix}.${key}` : key),
  );
}

describe("translations", () => {
  it("keeps English and Hausa dictionaries structurally identical", () => {
    expect(keyPaths(dictionaries.ha).sort()).toEqual(
      keyPaths(dictionaries.en).sort(),
    );
  });

  it("has no empty interface strings", () => {
    for (const language of LANGUAGES) {
      for (const path of keyPaths(dictionaries[language])) {
        const value = path
          .split(".")
          .reduce<unknown>(
            (current, key) =>
              current && typeof current === "object"
                ? (current as Record<string, unknown>)[key]
                : undefined,
            dictionaries[language],
          );
        expect(typeof value, `${language}:${path}`).toBe("string");
        expect(String(value).trim(), `${language}:${path}`).not.toBe("");
      }
    }
  });

  it("offers both languages with labels", () => {
    expect(LANGUAGES).toEqual(["en", "ha"]);
    expect(LANGUAGE_LABELS.ha).toBe("Hausa");
    expect(isLanguage("ha")).toBe(true);
    expect(isLanguage("fr")).toBe(false);
    expect(isLanguage(null)).toBe(false);
  });

  it("formats placeholders", () => {
    expect(
      formatMessage("Language changed to {language}.", { language: "Hausa" }),
    ).toBe("Language changed to Hausa.");
    expect(formatMessage("Missing {value}", {})).toBe("Missing {value}");
  });

  it("keeps safety language in the Hausa privacy and disclaimer text", () => {
    expect(en.privacy.limitations).toMatch(/not a substitute|Never use/i);
    expect(dictionaries.ha.privacy.limitations).toContain("Kada");
    expect(en.hero.disclaimer).toContain("not a replacement");
  });
});

describe("errorMessageKey", () => {
  it("maps every AIErrorCode to a non-empty message in both languages", () => {
    const codes: AIErrorCode[] = [
      "ai_not_configured",
      "network_error",
      "provider_error",
      "provider_timeout",
      "rate_limited",
      "image_too_large",
      "unsupported_type",
      "invalid_image",
      "empty_image",
      "local_unavailable",
      "local_loading",
      "local_model_error",
      "unknown",
    ];

    for (const code of codes) {
      const key = errorMessageKey(code);
      expect(dictionaries.en.errors[key].trim()).not.toBe("");
      expect(dictionaries.ha.errors[key].trim()).not.toBe("");
    }
    expect(errorMessageKey("empty_image")).toBe("invalid_image");
  });
});
