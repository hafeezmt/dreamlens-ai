import type { Metadata } from "next";
import Link from "next/link";
import { WifiOff } from "lucide-react";

import { OfflineModelStatus } from "@/components/pwa/OfflineModelStatus";

export const metadata: Metadata = {
  title: "Offline",
  description: "DreamLens AI is offline.",
};

export default function OfflinePage() {
  return (
    <section className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-start justify-center px-4 py-16 sm:px-6">
      <div className="w-full rounded-3xl border border-line/90 bg-panel/80 p-6 shadow-2xl shadow-black/20 backdrop-blur sm:p-8">
        <div className="flex size-14 items-center justify-center rounded-2xl bg-warn/10 ring-1 ring-warn/20">
          <WifiOff aria-hidden="true" className="size-7 text-warn" />
        </div>
        <p className="mt-5 text-sm font-semibold uppercase tracking-[0.18em] text-warn/90">
          No connection
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-fg sm:text-4xl">
          You are offline
        </h1>
        <p className="mt-4 text-base leading-relaxed text-muted sm:text-lg">
          DreamLens AI could not load this page. The interface works offline, but
          image analysis needs either an internet connection or an installed
          on-device model.
        </p>
        <p lang="ha" className="mt-3 text-base leading-relaxed text-muted">
          Ba ka kan layi. DreamLens AI ba zai iya buɗe wannan shafin ba. Nazarin
          hoto na buƙatar intanet ko samfurin na&apos;ura da aka shigar.
        </p>
        <div className="mt-6">
          <OfflineModelStatus />
        </div>
        <Link
          href="/"
          className="mt-6 inline-flex min-h-12 items-center justify-center rounded-xl bg-accent-strong px-6 text-base font-semibold text-white shadow-lg shadow-accent-strong/20 transition-colors hover:bg-accent-strong-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/60 focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
        >
          Try again / Sake gwadawa
        </Link>
      </div>
    </section>
  );
}
