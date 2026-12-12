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
    <section className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-start justify-center gap-5 px-4 py-16 sm:px-6">
      <WifiOff aria-hidden="true" className="size-10 text-warn" />
      <h1 className="text-3xl font-bold tracking-tight text-fg">
        You are offline
      </h1>
      <p className="text-lg leading-relaxed text-muted">
        DreamLens AI could not load this page. The interface works offline, but
        image analysis needs either an internet connection or an installed
        on-device model.
      </p>
      <p lang="ha" className="text-base leading-relaxed text-muted">
        Ba ka kan layi. DreamLens AI ba zai iya buɗe wannan shafin ba. Nazarin
        hoto na buƙatar intanet ko samfurin na&apos;ura da aka shigar.
      </p>
      <OfflineModelStatus />
      <Link
        href="/"
        className="inline-flex min-h-12 items-center justify-center rounded-xl bg-accent-strong px-6 text-lg font-semibold text-white hover:bg-accent-strong-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/60 focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
      >
        Try again / Sake gwadawa
      </Link>
    </section>
  );
}
