"use client";

import { useLanguage } from "@/lib/i18n/LanguageProvider";

export function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="border-t border-line bg-panel/30">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-8 text-sm text-muted sm:px-6 md:py-10">
        <p className="font-medium text-fg">{t.footer.builtFor}</p>
        <p className="max-w-3xl leading-relaxed">{t.footer.disclaimer}</p>
        <nav
          aria-label={t.footer.resources}
          className="mt-1 flex flex-wrap gap-x-5 gap-y-2"
        >
          <a
            href="#how-it-works"
            className="rounded-md underline decoration-line underline-offset-4 hover:text-fg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/60"
          >
            {t.nav.howItWorks}
          </a>
          <a
            href="#privacy"
            className="rounded-md underline decoration-line underline-offset-4 hover:text-fg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/60"
          >
            {t.nav.privacy}
          </a>
          <a
            href="https://github.com/hafeezmt/dreamlens-ai/blob/main/docs/CLOUD_AI_SETUP.md"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-md underline decoration-line underline-offset-4 hover:text-fg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/60"
          >
            {t.footer.cloudSetup}
          </a>
          <a
            href="https://github.com/hafeezmt/dreamlens-ai/blob/main/docs/LOCAL_AI_SETUP.md"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-md underline decoration-line underline-offset-4 hover:text-fg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/60"
          >
            {t.footer.localSetup}
          </a>
          <a
            href="https://github.com/hafeezmt/dreamlens-ai"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-md underline decoration-line underline-offset-4 hover:text-fg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/60"
          >
            {t.footer.github}
          </a>
        </nav>
        <p className="mt-2 text-muted/90">
          © 2026 {t.brand.name}
        </p>
      </div>
    </footer>
  );
}
