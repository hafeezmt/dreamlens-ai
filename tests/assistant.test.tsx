import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Assistant } from "@/components/assistant/Assistant";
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

describe("Assistant (idle)", () => {
  it("renders the camera workflow, status live region, and a clear setup notice", async () => {
    render(
      <LanguageProvider>
        <Assistant />
      </LanguageProvider>,
    );

    expect(
      screen.getByRole("heading", { name: /camera and photo/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /start camera/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /ai description/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/no description yet/i),
    ).toBeInTheDocument();

    // Important updates are announced through a polite live region.
    const liveRegions = screen.getAllByRole("status");
    expect(liveRegions.length).toBeGreaterThan(0);

    expect(
      await screen.findByText(/ai analysis needs configuration/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/cloud analysis is not configured on this deployment/i),
    ).toBeInTheDocument();

    await vi.waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(
        "/api/ai/status",
        expect.objectContaining({ signal: expect.any(AbortSignal) }),
      );
    });
  });

  it("does not display a fabricated description before analysis", () => {
    render(
      <LanguageProvider>
        <Assistant />
      </LanguageProvider>,
    );

    expect(screen.queryByText(/description ready/i)).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /analyse image/i }),
    ).not.toBeInTheDocument();
  });
});
