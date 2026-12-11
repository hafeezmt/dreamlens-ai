import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";

import { LanguageSelector } from "@/components/layout/LanguageSelector";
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
});
