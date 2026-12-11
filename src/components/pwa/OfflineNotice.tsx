"use client";

import { WifiOff } from "lucide-react";

import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

/** A page-level banner shown whenever the browser reports no connection. */
export function OfflineNotice() {
  const online = useOnlineStatus();
  const { t } = useLanguage();

  if (online) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="border-b border-warn/30 bg-warn/10"
    >
      <div className="mx-auto flex w-full max-w-6xl items-center gap-3 px-4 py-2.5 text-sm font-medium text-warn sm:px-6">
        <WifiOff aria-hidden="true" className="size-4 shrink-0" />
        {t.analysis.offlineNotice}
      </div>
    </div>
  );
}
