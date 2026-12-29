import { Assistant } from "@/components/assistant/Assistant";
import { Hero } from "@/components/assistant/Hero";
import { HowItWorks } from "@/components/assistant/HowItWorks";
import { PrivacySection } from "@/components/assistant/PrivacySection";
import { AppShell } from "@/components/layout/AppShell";
import { OfflineNotice } from "@/components/pwa/OfflineNotice";

export default function Home() {
  return (
    <AppShell>
      <OfflineNotice />
      <Hero />
      <Assistant />
      <div className="hidden md:block">
        <HowItWorks />
        <PrivacySection />
      </div>
    </AppShell>
  );
}
