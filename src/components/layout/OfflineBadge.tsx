"use client";

import { Wifi, WifiOff } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

export function OfflineBadge() {
  const online = useOnlineStatus();
  const { t } = useLanguage();

  return (
    <Badge
      tone={online ? "success" : "warning"}
      role="status"
      aria-live="polite"
      aria-label={`${t.status.caption}: ${online ? t.status.online : t.status.offline}`}
    >
      {online ? (
        <Wifi aria-hidden="true" className="size-3.5" />
      ) : (
        <WifiOff aria-hidden="true" className="size-3.5" />
      )}
      {online ? t.status.online : t.status.offline}
    </Badge>
  );
}
