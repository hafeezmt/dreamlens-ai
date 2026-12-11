"use client";

import { AlertTriangle, Sparkles } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

export function Hero() {
  const { t } = useLanguage();

  return (
    <section className="mx-auto w-full max-w-6xl px-4 pb-8 pt-10 sm:px-6 sm:pt-14">
      <div className="max-w-3xl">
        <Badge tone="accent">
          <Sparkles aria-hidden="true" className="size-3.5" />
          {t.hero.eyebrow}
        </Badge>
        <h1 className="mt-4 text-balance text-4xl font-extrabold leading-tight tracking-tight text-fg sm:text-5xl">
          {t.hero.title}
        </h1>
        <p className="mt-4 max-w-2xl text-pretty text-lg leading-relaxed text-muted sm:text-xl">
          {t.hero.intro}
        </p>
        <p className="mt-4 flex max-w-2xl items-start gap-2 text-sm leading-relaxed text-warn">
          <AlertTriangle
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0"
          />
          {t.hero.disclaimer}
        </p>
      </div>
    </section>
  );
}
