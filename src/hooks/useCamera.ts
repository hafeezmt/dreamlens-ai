"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RefObject } from "react";

import {
  cameraErrorToKey,
  isCameraSupported,
  isSecureCameraContext,
  type CameraErrorKey,
} from "@/lib/camera/errors";
import { stopStream } from "@/lib/camera/capture";

export type CameraStatus = "idle" | "starting" | "active" | "error";
export type FacingMode = "environment" | "user";

export interface CameraState {
  status: CameraStatus;
  errorKey: CameraErrorKey | null;
  facingMode: FacingMode;
  hasMultipleCameras: boolean;
  torchSupported: boolean;
  torchOn: boolean;
}

export function useCamera(videoRef: RefObject<HTMLVideoElement | null>) {
  const [state, setState] = useState<CameraState>({
    status: "idle",
    errorKey: null,
    facingMode: "environment",
    hasMultipleCameras: false,
    torchSupported: false,
    torchOn: false,
  });
  const streamRef = useRef<MediaStream | null>(null);
  const requestIdRef = useRef(0);
  const mountedRef = useRef(true);
  const facingRef = useRef<FacingMode>("environment");
  const torchOnRef = useRef(false);

  const stop = useCallback(() => {
    requestIdRef.current += 1;
    torchOnRef.current = false;
    stopStream(streamRef.current);
    streamRef.current = null;
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (mountedRef.current) {
      setState((current) => ({
        ...current,
        status: "idle",
        errorKey: null,
        torchSupported: false,
        torchOn: false,
      }));
    }
  }, [videoRef]);

  const start = useCallback(
    async (requestedFacing?: FacingMode) => {
      if (!isCameraSupported()) {
        setState((current) => ({
          ...current,
          status: "error",
          errorKey: "unsupported",
        }));
        return;
      }

      if (!isSecureCameraContext()) {
        setState((current) => ({
          ...current,
          status: "error",
          errorKey: "insecure",
        }));
        return;
      }

      const facing = requestedFacing ?? facingRef.current;
      facingRef.current = facing;
      const requestId = requestIdRef.current + 1;
      requestIdRef.current = requestId;

      setState((current) => ({
        ...current,
        status: "starting",
        errorKey: null,
        facingMode: facing,
      }));

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facing },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });

        if (!mountedRef.current || requestId !== requestIdRef.current) {
          stopStream(stream);
          return;
        }

        stopStream(streamRef.current);
        streamRef.current = stream;

        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          try {
            await video.play();
          } catch {
            // Autoplay can be blocked; the muted inline video usually still renders.
          }
        }

        let hasMultipleCameras = false;
        try {
          const devices = await navigator.mediaDevices.enumerateDevices();
          hasMultipleCameras =
            devices.filter((device) => device.kind === "videoinput").length > 1;
        } catch {
          hasMultipleCameras = false;
        }

        if (!mountedRef.current || requestId !== requestIdRef.current) {
          stopStream(stream);
          return;
        }

        const track =
          typeof stream.getVideoTracks === "function"
            ? stream.getVideoTracks()[0]
            : stream.getTracks?.()[0];
        let torchSupported = false;
        try {
          const capabilities =
            track && typeof track.getCapabilities === "function"
              ? (track.getCapabilities() as MediaTrackCapabilities & {
                  torch?: boolean;
                })
              : null;
          torchSupported = Boolean(capabilities?.torch);
        } catch {
          torchSupported = false;
        }
        torchOnRef.current = false;

        setState((current) => ({
          ...current,
          status: "active",
          errorKey: null,
          facingMode: facing,
          hasMultipleCameras,
          torchSupported,
          torchOn: false,
        }));
      } catch (error) {
        if (!mountedRef.current || requestId !== requestIdRef.current) {
          return;
        }
        stopStream(streamRef.current);
        streamRef.current = null;
        if (videoRef.current) {
          videoRef.current.srcObject = null;
        }
        setState((current) => ({
          ...current,
          status: "error",
          errorKey: cameraErrorToKey(error),
        }));
      }
    },
    [videoRef],
  );

  const switchCamera = useCallback(async () => {
    const next: FacingMode =
      facingRef.current === "environment" ? "user" : "environment";
    stop();
    await start(next);
  }, [start, stop]);

  useEffect(() => {
    const video = videoRef.current;
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      requestIdRef.current += 1;
      stopStream(streamRef.current);
      streamRef.current = null;
      if (video) {
        video.srcObject = null;
      }
    };
  }, [videoRef]);

  const toggleTorch = useCallback(async () => {
    const stream = streamRef.current;
    const track =
      stream && typeof stream.getVideoTracks === "function"
        ? stream.getVideoTracks()[0]
        : stream?.getTracks?.()[0];
    if (!track || typeof track.applyConstraints !== "function") {
      return;
    }
    const next = !torchOnRef.current;
    try {
      await track.applyConstraints({
        advanced: [{ torch: next } as MediaTrackConstraintSet],
      });
      torchOnRef.current = next;
      if (mountedRef.current) {
        setState((current) => ({ ...current, torchOn: next }));
      }
    } catch {
      // Ignore if the browser or hardware rejects torch constraints.
    }
  }, []);

  return {
    ...state,
    start,
    stop,
    switchCamera,
    toggleTorch,
  };
}
