"use client";

import { useLanguage } from "@/lib/i18n/LanguageProvider";

export function SkipLink() {
  const { t } = useLanguage();

  return (
    <a
      href="#main"
      className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-accent-strong focus:px-5 focus:py-3 focus:text-lg focus:font-semibold focus:text-white focus:outline-none focus:ring-4 focus:ring-white/70"
    >
      {t.nav.skipToMain}
    </a>
  );
}
