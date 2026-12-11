export const LANGUAGES = ["en", "ha"] as const;

export type Language = (typeof LANGUAGES)[number];

export function isLanguage(value: unknown): value is Language {
  return value === "en" || value === "ha";
}

export const LANGUAGE_LABELS: Record<Language, string> = {
  en: "English",
  ha: "Hausa",
};

/** BCP 47 tags used for speech synthesis and HTML `lang`. */
export const LANGUAGE_TAGS: Record<Language, string> = {
  en: "en",
  ha: "ha",
};

export const DEFAULT_LANGUAGE: Language = "en";
