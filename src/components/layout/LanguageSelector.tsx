"use client";

import { useState } from "react";
import { Languages } from "lucide-react";

import { useLanguage } from "@/lib/i18n/LanguageProvider";
import {
  LANGUAGE_LABELS,
  LANGUAGES,
  type Language,
} from "@/lib/i18n/types";

export function LanguageSelector() {
  const { language, setLanguage, t, format } = useLanguage();
  const [announcement, setAnnouncement] = useState("");

  function handleChange(event: React.ChangeEvent<HTMLSelectElement>) {
    const next = event.target.value as Language;
    setLanguage(next);
    setAnnouncement(
      format(t.language.changedTo, { language: LANGUAGE_LABELS[next] }),
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Languages aria-hidden="true" className="size-5 text-muted" />
      <label htmlFor="language-select" className="sr-only">
        {t.meta.switchLanguage}
      </label>
      <select
        id="language-select"
        value={language}
        onChange={handleChange}
        className="min-h-11 rounded-xl border border-line bg-panel-2/90 px-3 pr-8 text-sm font-medium text-fg shadow-sm shadow-black/10 transition-colors hover:border-accent/40 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/60 focus-visible:ring-offset-2 focus-visible:ring-offset-ink sm:text-base"
      >
        {LANGUAGES.map((code) => (
          <option key={code} value={code}>
            {LANGUAGE_LABELS[code]}
          </option>
        ))}
      </select>
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}
