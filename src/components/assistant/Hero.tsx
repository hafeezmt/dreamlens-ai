"use client";

import { AlertTriangle, Camera, Sparkles, Volume2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

function HeroIllustration() {
  return (
    <div
      aria-hidden="true"
      className="relative mx-auto hidden w-full max-w-[420px] md:block"
    >
      <div className="absolute -inset-4 rounded-[2rem] bg-accent/10 blur-2xl" />
      <div className="relative overflow-hidden rounded-[2rem] border border-line/80 bg-panel/70 p-5 shadow-2xl shadow-black/30 backdrop-blur">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="size-2.5 rounded-full bg-danger/80" />
            <span className="size-2.5 rounded-full bg-warn/80" />
            <span className="size-2.5 rounded-full bg-success/80" />
          </div>
          <span className="rounded-full border border-line bg-panel-2 px-3 py-1 text-[11px] font-medium tracking-wide text-muted">
            Live assistive view
          </span>
        </div>

        <div className="mt-4 rounded-2xl border border-line bg-ink/70 p-4">
          <div className="relative overflow-hidden rounded-xl border border-accent/20 bg-gradient-to-br from-[#17345f] via-[#10203a] to-[#091321]">
            <svg viewBox="0 0 320 200" className="block h-auto w-full">
              <defs>
                <linearGradient id="hero-sky" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2a5f9f" stopOpacity="0.55" />
                  <stop offset="100%" stopColor="#0b1628" stopOpacity="0.05" />
                </linearGradient>
                <linearGradient id="hero-accent" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#a9d0ff" />
                  <stop offset="100%" stopColor="#4f8dff" />
                </linearGradient>
              </defs>
              <rect width="320" height="200" fill="url(#hero-sky)" />
              <circle cx="250" cy="52" r="18" fill="#ffd166" fillOpacity="0.9" />
              <path d="M0 150 L55 92 L108 128 L165 72 L228 118 L320 58 V200 H0 Z" fill="#1b3a63" fillOpacity="0.75" />
              <path d="M0 168 L70 126 L128 150 L196 108 L262 142 L320 120 V200 H0 Z" fill="#122a4a" />
              <rect x="34" y="112" width="46" height="56" rx="6" fill="#1a3155" />
              <rect x="92" y="98" width="54" height="70" rx="6" fill="#1f3a63" />
              <rect x="158" y="118" width="40" height="50" rx="6" fill="#193052" />
              <rect x="214" y="104" width="58" height="64" rx="6" fill="#1d385f" />
              <path d="M50 130h14M50 144h14M108 116h22M108 130h22M174 134h10M230 122h26M230 136h26" stroke="#8fc0ff" strokeOpacity="0.35" strokeWidth="3" strokeLinecap="round" />
              <g transform="translate(160 96)">
                <path d="M-44 24c13-21 29-32 44-32s31 11 44 32c-13 21-29 32-44 32s-31-11-44-32Z" fill="#091423" fillOpacity="0.55" stroke="url(#hero-accent)" strokeWidth="4" strokeLinejoin="round" />
                <circle r="16" fill="url(#hero-accent)" />
                <circle cx="5" cy="-5" r="4" fill="#eef6ff" />
              </g>
              <g fill="none" stroke="#8fc0ff" strokeWidth="4" strokeLinecap="round">
                <path d="M214 82c8 8 12 17 12 28s-4 20-12 28" />
                <path d="M232 70c13 13 20 26 20 40s-7 27-20 40" strokeOpacity="0.65" />
              </g>
            </svg>
            <div className="absolute bottom-3 left-3 right-3 flex items-center gap-2 rounded-xl border border-line/80 bg-ink/75 px-3 py-2 backdrop-blur">
              <Volume2 aria-hidden="true" className="size-4 shrink-0 text-accent" />
              <p className="truncate text-xs text-fg/90">
                “A bright room with a window and a table ahead.”
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl border border-line bg-panel-2/80 p-3">
            <div className="flex items-center gap-2 text-muted">
              <Camera aria-hidden="true" className="size-3.5 text-accent" />
              <span>Capture</span>
            </div>
            <p className="mt-1 font-medium text-fg">One-tap photo</p>
          </div>
          <div className="rounded-xl border border-line bg-panel-2/80 p-3">
            <div className="flex items-center gap-2 text-muted">
              <Volume2 aria-hidden="true" className="size-3.5 text-accent" />
              <span>Hear</span>
            </div>
            <p className="mt-1 font-medium text-fg">Clear spoken result</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Hero() {
  const { t } = useLanguage();

  return (
    <section className="mx-auto w-full max-w-6xl px-4 pb-4 pt-5 sm:px-6 md:pb-10 md:pt-14">
      <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <div className="max-w-3xl">
          <Badge tone="accent" className="inline-flex">
            <Sparkles aria-hidden="true" className="size-3.5" />
            {t.hero.eyebrow}
          </Badge>
          <h1 className="mt-4 text-balance text-3xl font-extrabold leading-[1.08] tracking-tight text-fg sm:text-4xl md:text-5xl">
            {t.hero.title}
          </h1>
          <p className="mt-4 max-w-2xl text-pretty text-base leading-relaxed text-muted sm:text-lg md:text-xl">
            {t.hero.intro}
          </p>
          <p className="mt-5 flex max-w-2xl items-start gap-2 rounded-xl border border-warn/20 bg-warn/5 px-3 py-2.5 text-sm leading-relaxed text-warn/95">
            <AlertTriangle
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0"
            />
            <span>{t.hero.disclaimer}</span>
          </p>
        </div>
        <HeroIllustration />
      </div>
    </section>
  );
}
