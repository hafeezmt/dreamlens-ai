import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useCamera } from "@/hooks/useCamera";
import { captureVideoFrame, stopStream } from "@/lib/camera/capture";

function fakeStream() {
  const stop = vi.fn();
  const stream = {
    getTracks: () => [{ stop }],
  } as unknown as MediaStream;
  return { stream, stop };
}

function makeVideo(width = 1280, height = 720): HTMLVideoElement {
  const video = document.createElement("video");
  Object.defineProperty(video, "videoWidth", { value: width });
  Object.defineProperty(video, "videoHeight", { value: height });
  Object.defineProperty(video, "play", {
    configurable: true,
    value: vi.fn(async () => undefined),
  });
  Object.defineProperty(video, "srcObject", {
    configurable: true,
    writable: true,
    value: null,
  });
  return video;
}

function setMediaDevices(value: Partial<MediaDevices> | undefined) {
  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value,
  });
}

describe("captureVideoFrame", () => {
  let drawImage: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    drawImage = vi.fn();
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
      drawImage,
    } as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(
      function (callback: BlobCallback) {
        callback(new Blob(["jpeg"], { type: "image/jpeg" }));
      },
    );
  });

  it("encodes the current frame as a JPEG blob", async () => {
    const video = makeVideo();
    const blob = await captureVideoFrame(video);
    expect(blob.type).toBe("image/jpeg");
    expect(drawImage).toHaveBeenCalledWith(video, 0, 0, 1280, 720);
  });

  it("scales large frames down to the maximum dimension", async () => {
    const video = makeVideo(3200, 1600);
    await captureVideoFrame(video);
    expect(drawImage).toHaveBeenCalledWith(video, 0, 0, 1600, 800);
  });

  it("rejects an empty video frame", async () => {
    const video = makeVideo(0, 0);
    await expect(captureVideoFrame(video)).rejects.toMatchObject({
      reason: "empty_frame",
    });
  });

  it("rejects when the canvas cannot encode", async () => {
    vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(
      function (callback: BlobCallback) {
        callback(null);
      },
    );
    await expect(captureVideoFrame(makeVideo())).rejects.toMatchObject({
      reason: "encode_failed",
    });
  });
});

describe("stopStream", () => {
  it("stops every track and tolerates already-stopped tracks", () => {
    const ok = vi.fn();
    const broken = vi.fn(() => {
      throw new Error("already stopped");
    });
    const stream = {
      getTracks: () => [{ stop: ok }, { stop: broken }],
    } as unknown as MediaStream;

    expect(() => stopStream(stream)).not.toThrow();
    expect(ok).toHaveBeenCalledOnce();
    expect(broken).toHaveBeenCalledOnce();
  });
});

describe("useCamera", () => {
  afterEach(() => {
    setMediaDevices(undefined);
  });

  it("starts with the rear camera and reports an active preview", async () => {
    const { stream } = fakeStream();
    const getUserMedia = vi.fn(async () => stream);
    setMediaDevices({
      getUserMedia,
      enumerateDevices: vi.fn(async () => [
        { kind: "videoinput" },
        { kind: "videoinput" },
        { kind: "audioinput" },
      ]),
    } as unknown as MediaDevices);

    const video = makeVideo();
    const { result } = renderHook(() => useCamera({ current: video }));

    await act(async () => {
      await result.current.start();
    });

    expect(result.current.status).toBe("active");
    expect(navigator.mediaDevices.enumerateDevices).toHaveBeenCalled();
    expect(result.current.hasMultipleCameras).toBe(true);
    expect(getUserMedia).toHaveBeenCalledWith(
      expect.objectContaining({
        video: expect.objectContaining({
          facingMode: { ideal: "environment" },
        }),
        audio: false,
      }),
    );
  });

  it("reports denied permission without leaving the camera active", async () => {
    setMediaDevices({
      getUserMedia: vi.fn(async () => {
        throw new DOMException("Denied", "NotAllowedError");
      }),
      enumerateDevices: vi.fn(async () => []),
    } as unknown as MediaDevices);

    const { result } = renderHook(() =>
      useCamera({ current: makeVideo() }),
    );

    await act(async () => {
      await result.current.start();
    });

    expect(result.current.status).toBe("error");
    expect(result.current.errorKey).toBe("permissionDenied");
  });

  it("reports unsupported browsers without calling getUserMedia", async () => {
    setMediaDevices(undefined);
    const { result } = renderHook(() =>
      useCamera({ current: makeVideo() }),
    );

    await act(async () => {
      await result.current.start();
    });

    expect(result.current.status).toBe("error");
    expect(result.current.errorKey).toBe("unsupported");
  });

  it("switches to the front camera and stops the previous stream", async () => {
    const first = fakeStream();
    const second = fakeStream();
    const getUserMedia = vi
      .fn()
      .mockResolvedValueOnce(first.stream)
      .mockResolvedValueOnce(second.stream);
    setMediaDevices({
      getUserMedia,
      enumerateDevices: vi.fn(async () => []),
    } as unknown as MediaDevices);

    const { result } = renderHook(() =>
      useCamera({ current: makeVideo() }),
    );
    await act(async () => {
      await result.current.start();
    });
    await act(async () => {
      await result.current.switchCamera();
    });

    expect(first.stop).toHaveBeenCalled();
    expect(result.current.status).toBe("active");
    expect(result.current.facingMode).toBe("user");
    expect(getUserMedia.mock.calls[1][0].video.facingMode).toEqual({
      ideal: "user",
    });
  });

  it("stops tracks and clears the preview", async () => {
    const { stream, stop } = fakeStream();
    setMediaDevices({
      getUserMedia: vi.fn(async () => stream),
      enumerateDevices: vi.fn(async () => []),
    } as unknown as MediaDevices);

    const video = makeVideo();
    const { result } = renderHook(() => useCamera({ current: video }));
    await act(async () => {
      await result.current.start();
    });
    act(() => {
      result.current.stop();
    });

    expect(stop).toHaveBeenCalled();
    expect(video.srcObject).toBeNull();
    expect(result.current.status).toBe("idle");
  });
});
