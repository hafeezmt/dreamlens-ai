import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AnalysisResult } from "@/components/assistant/AnalysisResult";
import { Footer } from "@/components/layout/Footer";
import { LanguageSelector } from "@/components/layout/LanguageSelector";
import { OfflineBadge } from "@/components/layout/OfflineBadge";
import { OfflineNotice } from "@/components/pwa/OfflineNotice";
import { InstallPrompt } from "@/components/pwa/InstallPrompt";
import { VoiceControls } from "@/components/voice/VoiceControls";
import { LanguageProvider } from "@/lib/i18n/LanguageProvider";

beforeEach(() => {
  window.localStorage.clear();
  document.documentElement.lang = "en";
});

describe("LanguageSelector", () => {
  it("exposes an accessible label and switches the interface to Hausa", async () => {
    const user = userEvent.setup();
    render(
      <LanguageProvider>
        <LanguageSelector />
      </LanguageProvider>,
    );

    const select = screen.getByLabelText("Interface language");
    expect(select).toHaveValue("en");

    await user.selectOptions(select, "ha");

    expect(select).toHaveValue("ha");
    expect(window.localStorage.getItem("dreamlens.language")).toBe("ha");
    await waitFor(() => expect(document.documentElement.lang).toBe("ha"));
  });
});

describe("InstallPrompt", () => {
  it("appears only when the browser offers installation and triggers it", async () => {
    const user = userEvent.setup();
    render(
      <LanguageProvider>
        <InstallPrompt />
      </LanguageProvider>,
    );

    expect(
      screen.queryByRole("button", { name: /install app/i }),
    ).not.toBeInTheDocument();

    const prompt = vi.fn(async () => undefined);
    const event = new Event("beforeinstallprompt");
    Object.assign(event, {
      prompt,
      userChoice: Promise.resolve({ outcome: "accepted" }),
    });
    act(() => {
      window.dispatchEvent(event);
    });

    const button = screen.getByRole("button", { name: /install app/i });
    await user.click(button);
    expect(prompt).toHaveBeenCalledOnce();
  });
});

describe("AnalysisResult", () => {
  it("shows how long the user has been waiting", () => {
    render(
      <LanguageProvider>
        <AnalysisResult
          state="loading"
          analysis={null}
          provider="cloud"
          errorCode={null}
          retryAfterSeconds={null}
          elapsedSeconds={7}
          onRetry={vi.fn()}
        />
      </LanguageProvider>,
    );

    expect(screen.getByText(/waiting 7 seconds/i)).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /cloud ai is describing/i }),
    ).toBeInTheDocument();
  });

  it("resets copy confirmation when a new description arrives", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn(async () => undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });

    const { rerender } = render(
      <LanguageProvider>
        <AnalysisResult
          state="success"
          analysis={{
            description: "First description.",
            provider: "cloud",
            language: "en",
          }}
          provider="cloud"
          errorCode={null}
          retryAfterSeconds={null}
          onRetry={vi.fn()}
        />
      </LanguageProvider>,
    );

    await user.click(screen.getByRole("button", { name: /copy description/i }));
    expect(writeText).toHaveBeenCalledWith("First description.");
    expect(
      screen.getByRole("button", { name: /copied/i }),
    ).toBeInTheDocument();

    rerender(
      <LanguageProvider>
        <AnalysisResult
          state="success"
          analysis={{
            description: "Second description.",
            provider: "cloud",
            language: "en",
          }}
          provider="cloud"
          errorCode={null}
          retryAfterSeconds={null}
          onRetry={vi.fn()}
        />
      </LanguageProvider>,
    );

    expect(
      screen.getByRole("button", { name: /copy description/i }),
    ).toBeInTheDocument();
  });

  it("renders a cancel button while loading when onCancel is provided", async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();

    render(
      <LanguageProvider>
        <AnalysisResult
          state="loading"
          analysis={null}
          provider="cloud"
          errorCode={null}
          retryAfterSeconds={null}
          onRetry={vi.fn()}
          onCancel={onCancel}
        />
      </LanguageProvider>,
    );

    const cancelButton = screen.getByRole("button", {
      name: /cancel analysis/i,
    });
    expect(cancelButton).toHaveAttribute("aria-keyshortcuts", "Escape");
    await user.click(cancelButton);
    expect(onCancel).toHaveBeenCalledOnce();
  });
});

describe("VoiceControls", () => {
  it("explains that speech is unsupported and keeps the description usable", () => {
    render(
      <LanguageProvider>
        <VoiceControls text="A table beside a window." language="en" />
      </LanguageProvider>,
    );

    expect(
      screen.getByRole("button", { name: /listen to description/i }),
    ).toBeDisabled();
    expect(
      screen.getByText(/speech playback is not supported/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /stop speaking/i }),
    ).toBeDisabled();
  });

  it("re-speaks at the new speed when speaking speed changes during playback", async () => {
    const user = userEvent.setup();
    const spokenRates: number[] = [];
    const speakMock = vi.fn((utterance: { rate: number; onstart?: () => void }) => {
      spokenRates.push(utterance.rate);
      utterance.onstart?.();
    });

    class MockUtterance {
      text: string;
      lang = "";
      rate = 1;
      voice: SpeechSynthesisVoice | null = null;
      onstart: (() => void) | null = null;
      onend: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(text: string) {
        this.text = text;
      }
    }

    vi.stubGlobal("SpeechSynthesisUtterance", MockUtterance);
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: {
        getVoices: () => [{ lang: "en-US", name: "English" }],
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        speak: speakMock,
        cancel: vi.fn(),
        pause: vi.fn(),
        resume: vi.fn(),
      },
    });

    try {
      render(
        <LanguageProvider>
          <VoiceControls text="A table beside a window." language="en" />
        </LanguageProvider>,
      );

      const select = screen.getByLabelText(/speaking speed/i);
      await user.selectOptions(select, "1.2");

      expect(spokenRates).toContain(1.2);
      expect(window.localStorage.getItem("dreamlens.speech-rate")).toBe("1.2");
    } finally {
      vi.unstubAllGlobals();
      delete (window as { speechSynthesis?: unknown }).speechSynthesis;
    }
  });
});

describe("Footer", () => {
  it("opens external resource links safely in a new tab", () => {
    render(
      <LanguageProvider>
        <Footer />
      </LanguageProvider>,
    );

    const externalLinks = screen
      .getAllByRole("link")
      .filter((link) => link.getAttribute("href")?.startsWith("https://"));

    expect(externalLinks).toHaveLength(3);
    for (const link of externalLinks) {
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAttribute("rel", "noopener noreferrer");
    }
  });
});

describe("OfflineBadge", () => {
  it("announces online and offline connection changes", () => {
    Object.defineProperty(navigator, "onLine", {
      configurable: true,
      value: true,
    });

    render(
      <LanguageProvider>
        <OfflineBadge />
      </LanguageProvider>,
    );

    const badge = screen.getByRole("status");
    expect(badge).toHaveTextContent(/online/i);
    expect(badge).toHaveAttribute("aria-live", "polite");

    act(() => {
      Object.defineProperty(navigator, "onLine", {
        configurable: true,
        value: false,
      });
      window.dispatchEvent(new Event("offline"));
    });
    expect(badge).toHaveTextContent(/offline/i);

    act(() => {
      Object.defineProperty(navigator, "onLine", {
        configurable: true,
        value: true,
      });
      window.dispatchEvent(new Event("online"));
    });
    expect(badge).toHaveTextContent(/online/i);
  });
});

describe("OfflineNotice", () => {
  it("renders a live status banner only when the browser is offline", () => {
    Object.defineProperty(navigator, "onLine", {
      configurable: true,
      value: true,
    });

    render(
      <LanguageProvider>
        <OfflineNotice />
      </LanguageProvider>,
    );

    expect(screen.queryByRole("status")).not.toBeInTheDocument();

    act(() => {
      Object.defineProperty(navigator, "onLine", {
        configurable: true,
        value: false,
      });
      window.dispatchEvent(new Event("offline"));
    });

    const banner = screen.getByRole("status");
    expect(banner).toHaveAttribute("aria-live", "polite");
    expect(banner).toHaveTextContent(/you are offline/i);

    act(() => {
      Object.defineProperty(navigator, "onLine", {
        configurable: true,
        value: true,
      });
      window.dispatchEvent(new Event("online"));
    });

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
