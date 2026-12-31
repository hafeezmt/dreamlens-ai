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
      <div className="max-w-2xl">
        <h2
          id="privacy-heading"
          className="text-2xl font-bold tracking-tight text-fg sm:text-3xl"
        >
          {t.privacy.heading}
        </h2>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-line bg-panel/70 p-5 shadow-lg shadow-black/10">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-accent/10 ring-1 ring-accent/20">
              <LockKeyhole aria-hidden="true" className="size-5 text-accent" />
            </div>
            <p className="text-sm font-semibold text-fg">Privacy</p>
          </div>
          <p className="mt-4 text-base leading-relaxed text-muted">
            {t.privacy.body}
          </p>
        </div>
        <div className="rounded-2xl border border-warn/30 bg-warn/5 p-5 shadow-lg shadow-black/10">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-warn/10 ring-1 ring-warn/20">
              <ShieldAlert aria-hidden="true" className="size-5 text-warn" />
            </div>
            <p className="text-sm font-semibold text-fg">Important limits</p>
          </div>
          <p className="mt-4 text-base leading-relaxed text-muted">
            {t.privacy.limitations}
          </p>
        </div>
      </div>
    </section>
  );
}
