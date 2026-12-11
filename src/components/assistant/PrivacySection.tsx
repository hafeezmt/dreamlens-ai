"use client";

import { LockKeyhole, ShieldAlert } from "lucide-react";

import { useLanguage } from "@/lib/i18n/LanguageProvider";

export function PrivacySection() {
  const { t } = useLanguage();

  return (
    <section
      id="privacy"
      aria-labelledby="privacy-heading"
      className="mx-auto w-full max-w-6xl scroll-mt-24 px-4 pb-16 sm:px-6"
    >
      <h2
        id="privacy-heading"
        className="text-2xl font-bold tracking-tight text-fg sm:text-3xl"
      >
        {t.privacy.heading}
      </h2>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-line bg-panel/70 p-5">
          <LockKeyhole aria-hidden="true" className="size-6 text-accent" />
          <p className="mt-3 text-base leading-relaxed text-muted">
            {t.privacy.body}
          </p>
        </div>
        <div className="rounded-2xl border border-warn/30 bg-warn/5 p-5">
          <ShieldAlert aria-hidden="true" className="size-6 text-warn" />
          <p className="mt-3 text-base leading-relaxed text-muted">
            {t.privacy.limitations}
          </p>
        </div>
      </div>
    </section>
  );
}
