import { render } from "@testing-library/react";
import axe from "axe-core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Assistant } from "@/components/assistant/Assistant";
import { Hero } from "@/components/assistant/Hero";
import { HowItWorks } from "@/components/assistant/HowItWorks";
import { PrivacySection } from "@/components/assistant/PrivacySection";
import { AppShell } from "@/components/layout/AppShell";
import { LanguageProvider } from "@/lib/i18n/LanguageProvider";

beforeEach(() => {
  window.localStorage.clear();
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      new Response(
        JSON.stringify({ cloudConfigured: false, localConfigured: false }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    ),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("accessibility audit", () => {
  it("has no detectable WCAG A/AA violations in the main view", async () => {
    const { container } = render(
      <LanguageProvider>
        <AppShell>
          <Hero />
          <Assistant />
          <HowItWorks />
          <PrivacySection />
        </AppShell>
      </LanguageProvider>,
    );

    const results = await axe.run(container, {
      rules: {
        // jsdom does not compute paint, so colour contrast must be reviewed
        // manually in a real browser.
        "color-contrast": { enabled: false },
      },
    });

    expect(
      results.violations.map((violation) => ({
        id: violation.id,
        nodes: violation.nodes.map((node) => node.target),
      })),
    ).toEqual([]);
  }, 30_000);
});
