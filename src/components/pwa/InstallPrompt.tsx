"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/**
 * Offer installation only when the browser says it is possible. Browsers that
 * do not support the prompt simply never show the button.
 */
export function InstallPrompt() {
  const { t } = useLanguage();
  const [promptEvent, setPromptEvent] =
    useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const onPrompt = (event: Event) => {
      // Keep the browser's default mini-infobar out of the way.
      event.preventDefault();
      setPromptEvent(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setPromptEvent(null);

    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!promptEvent) {
    return null;
  }

  return (
    <Button
      variant="secondary"
      size="md"
      aria-label={t.install.action}
      className="shadow-sm shadow-black/10"
      onClick={() => {
        const event = promptEvent;
        setPromptEvent(null);
        void event.prompt();
        void event.userChoice.catch(() => undefined);
      }}
    >
      <Download aria-hidden="true" className="size-4" />
      <span className="hidden sm:inline">{t.install.action}</span>
      <span className="sr-only sm:hidden">{t.install.action}</span>
    </Button>
  );
}
