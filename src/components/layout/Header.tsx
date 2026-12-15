"use client";

import Link from "next/link";

import { BrandMark } from "@/components/layout/BrandMark";
import { LanguageSelector } from "@/components/layout/LanguageSelector";
import { OfflineBadge } from "@/components/layout/OfflineBadge";
import { InstallPrompt } from "@/components/pwa/InstallPrompt";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

export function Header() {
  const { t } = useLanguage();

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-ink/85 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/60"
          aria-label={`${t.brand.name} — ${t.brand.tagline}`}
        >
          <BrandMark />
          <span className="flex flex-col">
            <span className="text-lg font-bold tracking-tight text-fg">
              {t.brand.name}
            </span>
            <span className="text-xs text-muted sm:text-sm">{t.brand.tagline}</span>
          </span>
        </Link>

        <div className="flex items-center gap-3">
          <OfflineBadge />
          <InstallPrompt />
          <LanguageSelector />
        </div>
      </div>
    </header>
  );
}
