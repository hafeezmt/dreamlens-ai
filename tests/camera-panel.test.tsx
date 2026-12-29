import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  CameraPanel,
  type CaptureOptions,
} from "@/components/camera/CameraPanel";
import { captureVideoFrame } from "@/lib/camera/capture";
import { LanguageProvider } from "@/lib/i18n/LanguageProvider";

const cameraMocks = vi.hoisted(() => ({
  start: vi.fn(),
  stop: vi.fn(),
  switchCamera: vi.fn(),
  toggleTorch: vi.fn(),
  facingMode: "environment" as "environment" | "user",
  torchSupported: true,
  torchOn: false,
}));

vi.mock("@/hooks/useCamera", () => ({
  useCamera: () => ({
    status: "active",
    errorKey: null,
    facingMode: cameraMocks.facingMode,
    hasMultipleCameras: true,
    torchSupported: cameraMocks.torchSupported,
    torchOn: cameraMocks.torchOn,
    start: cameraMocks.start,
    stop: cameraMocks.stop,
    switchCamera: cameraMocks.switchCamera,
    toggleTorch: cameraMocks.toggleTorch,
  }),
}));

vi.mock("@/lib/camera/capture", () => ({
  captureVideoFrame: vi.fn(
    async () => new Blob(["frame"], { type: "image/jpeg" }),
  ),
  stopStream: vi.fn(),
}));

function renderPanel(
  onCapture = vi.fn(
    async (_blob: Blob, _options?: CaptureOptions) => true,
  ),
) {
  render(
    <LanguageProvider>
      <CameraPanel onCapture={onCapture} />
    </LanguageProvider>,
  );
  return onCapture;
}

beforeEach(() => {
  vi.useFakeTimers();
  cameraMocks.facingMode = "environment";
});

afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe("CameraPanel", () => {
  it("captures and describes with one primary action", async () => {
    const onCapture = renderPanel();

    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", { name: /describe what i see/i }),
      );
    });

    expect(captureVideoFrame).toHaveBeenCalledOnce();
    expect(onCapture).toHaveBeenCalledOnce();
    expect(onCapture.mock.calls[0][0]).toBeInstanceOf(Blob);
    expect(
      screen.queryByRole("button", { name: /capture photo/i }),
    ).not.toBeInTheDocument();
  });

  it("accepts an existing photo when the camera is unavailable", async () => {
    const onCapture = renderPanel();
    const file = new File(["jpeg"], "photo.jpg", { type: "image/jpeg" });

    await act(async () => {
      fireEvent.change(screen.getByLabelText(/upload a photo/i), {
        target: { files: [file] },
      });
    });

    expect(onCapture).toHaveBeenCalledWith(file);
  });

  it("does not scan continuously until the user explicitly enables and starts it", async () => {
    const onCapture = renderPanel();

    expect(
      screen.queryByRole("button", { name: /start continuous scanning/i }),
    ).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByText("Continuous scanning", { selector: "summary" }),
    );
    expect(
      screen.getByText(/every scan is uploaded to it/i),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("checkbox", { name: /enable continuous scanning/i }),
    );
    expect(
      screen.getByText(/stops automatically after 10 scans/i),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /start continuous scanning/i }),
    );
    expect(screen.getByText(/continuous scanning started/i)).toBeInTheDocument();

    await act(async () => {
      vi.advanceTimersByTime(10_000);
    });
    await act(async () => {
      await Promise.resolve();
    });

    expect(onCapture).toHaveBeenCalledOnce();
    expect(onCapture.mock.calls[0][1]).toEqual({ continuous: true });
    expect(screen.getByText(/scans completed: 1/i)).toBeInTheDocument();
  });

  it("pauses and stops continuous scanning", async () => {
    const onCapture = renderPanel();

    fireEvent.click(
      screen.getByText("Continuous scanning", { selector: "summary" }),
    );
    fireEvent.click(
      screen.getByRole("checkbox", { name: /enable continuous scanning/i }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: /start continuous scanning/i }),
    );

    fireEvent.click(screen.getByRole("button", { name: /pause scanning/i }));
    await act(async () => {
      vi.advanceTimersByTime(30_000);
    });
    await act(async () => {
      await Promise.resolve();
    });
    expect(onCapture).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: /stop scanning/i }));
    expect(screen.getByText(/continuous scanning stopped/i)).toBeInTheDocument();
  });

  it("mirrors only the live preview when using the front camera", () => {
    cameraMocks.facingMode = "user";
    renderPanel();

    expect(screen.getByLabelText(/live camera preview/i)).toHaveClass(
      "-scale-x-100",
    );
  });

  it("does not mirror the rear camera preview", () => {
    renderPanel();
    expect(screen.getByLabelText(/live camera preview/i)).not.toHaveClass(
      "-scale-x-100",
    );
  });

  it("starts the camera automatically when returning to retake", () => {
    render(
      <LanguageProvider>
        <CameraPanel onCapture={vi.fn()} autoStart />
      </LanguageProvider>,
    );

    expect(cameraMocks.start).toHaveBeenCalledOnce();
  });

  it("does not start the camera automatically unless asked", () => {
    renderPanel();
    expect(cameraMocks.start).not.toHaveBeenCalled();
  });

  it("keeps the primary action disabled while an analysis is busy", () => {
    render(
      <LanguageProvider>
        <CameraPanel onCapture={vi.fn()} busy />
      </LanguageProvider>,
    );

    expect(
      screen.getByRole("button", { name: /describing/i }),
    ).toBeDisabled();
  });

  it("triggers capture with Ctrl+Enter when the camera is active", async () => {
    const onCapture = renderPanel();

    await act(async () => {
      fireEvent.keyDown(window, { key: "Enter", ctrlKey: true });
    });

    expect(captureVideoFrame).toHaveBeenCalledOnce();
    expect(onCapture).toHaveBeenCalledOnce();
  });

  it("accepts a dropped image file", async () => {
    const onCapture = renderPanel();
    const file = new File(["jpeg"], "dropped.jpg", { type: "image/jpeg" });
    const preview = screen.getByLabelText(/live camera preview/i);

    await act(async () => {
      fireEvent.drop(preview, {
        dataTransfer: { files: [file] },
      });
    });

    expect(onCapture).toHaveBeenCalledWith(file);
  });

  it("toggles the camera flash when torch is supported", () => {
    renderPanel();
    const flashButton = screen.getByRole("button", { name: /turn flash on/i });
    expect(flashButton).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(flashButton);
    expect(cameraMocks.toggleTorch).toHaveBeenCalledOnce();
  });
});
