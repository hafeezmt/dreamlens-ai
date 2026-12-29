"use client";

import { AlertTriangle, Sparkles } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

export function Hero() {
  const { t } = useLanguage();

  return (
    <section className="mx-auto w-full max-w-6xl px-4 pb-3 pt-4 sm:px-6 md:pb-8 md:pt-14">
      <div className="max-w-3xl">
        <Badge tone="accent" className="hidden md:inline-flex">
          <Sparkles aria-hidden="true" className="size-3.5" />
          {t.hero.eyebrow}
        </Badge>
        <h1 className="text-balance text-2xl font-extrabold leading-tight tracking-tight text-fg md:mt-4 md:text-5xl">
          {t.hero.title}
        </h1>
        <p className="mt-4 hidden max-w-2xl text-pretty text-lg leading-relaxed text-muted md:block sm:text-xl">
          {t.hero.intro}
        </p>
        <p className="mt-4 hidden max-w-2xl items-start gap-2 text-sm leading-relaxed text-warn md:flex">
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
