import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { OfflineModelStatus } from "@/components/pwa/OfflineModelStatus";
import { LanguageProvider } from "@/lib/i18n/LanguageProvider";

const localState = vi.hoisted(() => ({
  state: "not_installed" as string,
}));

vi.mock("@/hooks/useLocalModel", () => ({
  useLocalModel: () => ({
    status: {
      state: localState.state,
      installed: localState.state === "installed",
      available: localState.state === "ready",
      loading: localState.state === "loading",
    },
  }),
}));

function renderStatus() {
  return render(
    <LanguageProvider>
      <OfflineModelStatus />
    </LanguageProvider>,
  );
}

describe("OfflineModelStatus", () => {
  it("does not imply offline AI is available without a model", () => {
    localState.state = "not_installed";
    renderStatus();
    expect(
      screen.getByText(/no on-device model is installed/i),
    ).toBeInTheDocument();
  });

  it("confirms offline descriptions once a model is installed", () => {
    localState.state = "installed";
    renderStatus();
    expect(
      screen.getByText(/photo descriptions can run without internet/i),
    ).toBeInTheDocument();
  });

  it("reports unsupported browsers honestly", () => {
    localState.state = "unsupported";
    renderStatus();
    expect(
      screen.getByText(/cannot run the on-device model/i),
    ).toBeInTheDocument();
  });

  it("reports a loading model", () => {
    localState.state = "loading";
    renderStatus();
    expect(screen.getByText(/loading/i)).toBeInTheDocument();
  });
});
