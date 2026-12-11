"use client";

import { Headphones, ScanSearch, Camera } from "lucide-react";

import { useLanguage } from "@/lib/i18n/LanguageProvider";

export function HowItWorks() {
  const { t } = useLanguage();

  const steps = [
    {
      title: t.how.step1Title,
      text: t.how.step1Text,
      Icon: Camera,
    },
    {
      title: t.how.step2Title,
      text: t.how.step2Text,
      Icon: ScanSearch,
    },
    {
      title: t.how.step3Title,
      text: t.how.step3Text,
      Icon: Headphones,
    },
  ];

  return (
    <section
      id="how-it-works"
      aria-labelledby="how-heading"
      className="mx-auto w-full max-w-6xl scroll-mt-24 px-4 py-12 sm:px-6"
    >
      <h2
        id="how-heading"
        className="text-2xl font-bold tracking-tight text-fg sm:text-3xl"
      >
        {t.how.heading}
      </h2>
      <p className="mt-2 text-base text-muted">{t.how.intro}</p>

      <ol className="mt-6 grid gap-4 sm:grid-cols-3">
        {steps.map(({ title, text, Icon }, index) => (
          <li
            key={title}
            className="rounded-2xl border border-line bg-panel/70 p-5"
          >
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="flex size-9 items-center justify-center rounded-full bg-accent/15 text-sm font-bold text-accent"
              >
                {index + 1}
              </span>
              <Icon aria-hidden="true" className="size-5 text-accent" />
            </div>
            <h3 className="mt-3 text-lg font-semibold text-fg">{title}</h3>
            <p className="mt-1 text-sm leading-relaxed text-muted">{text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
