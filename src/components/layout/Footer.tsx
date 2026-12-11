"use client";

import { useLanguage } from "@/lib/i18n/LanguageProvider";

export function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="border-t border-line bg-panel/40">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-8 text-sm text-muted sm:px-6">
        <p className="font-medium text-fg">{t.footer.builtFor}</p>
        <p>{t.footer.disclaimer}</p>
        <p>
          © 2026 {t.brand.name}
        </p>
      </div>
    </footer>
  );
}
