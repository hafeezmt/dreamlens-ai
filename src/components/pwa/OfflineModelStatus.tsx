"use client";

import { Cpu, WifiOff } from "lucide-react";

import { useLocalModel } from "@/hooks/useLocalModel";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

/**
 * Explain whether offline descriptions are actually possible on this device,
 * instead of implying that the PWA shell alone enables offline AI.
 */
export function OfflineModelStatus() {
  const { t } = useLanguage();
  const { status } = useLocalModel();

  const message = (() => {
    switch (status.state) {
      case "ready":
      case "installed":
        return t.localModel.offlineInstalled;
      case "loading":
      case "installing":
        return t.localModel.offlineLoading;
      case "unsupported":
        return t.localModel.offlineUnsupported;
      case "checking":
        return t.localModel.statusChecking;
      default:
        return t.localModel.offlineMissing;
    }
  })();

  const ready =
    status.state === "ready" ||
    status.state === "installed" ||
    status.state === "loading";

  return (
    <p
      role="status"
      className={
        ready
          ? "flex items-start gap-2 rounded-xl border border-success/40 bg-success/10 px-4 py-3 text-base leading-relaxed text-success"
          : "flex items-start gap-2 rounded-xl border border-warn/40 bg-warn/10 px-4 py-3 text-base leading-relaxed text-warn"
      }
    >
      {ready ? (
        <Cpu aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
      ) : (
        <WifiOff aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
      )}
      {message}
    </p>
  );
}
