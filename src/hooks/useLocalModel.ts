"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import {
  localProvider,
  type LocalProviderStatus,
} from "@/lib/ai/local-provider";
import {
  LocalModelError,
  type LocalModelErrorCode,
} from "@/lib/ai/local-model-store";

export interface LocalModelActionError {
  code: LocalModelErrorCode | "local_model_error";
  message: string;
}

export function useLocalModel() {
  const [status, setStatus] = useState<LocalProviderStatus>(() =>
    localProvider.getStatus(),
  );
  const [actionError, setActionError] = useState<LocalModelActionError | null>(
    null,
  );
  const [verification, setVerification] = useState<{
    ok: boolean;
    failed: string[];
  } | null>(null);
  const installAbort = useRef<AbortController | null>(null);

  useEffect(() => {
    const unsubscribe = localProvider.subscribe(() => {
      setStatus(localProvider.getStatus());
    });
    void localProvider.refreshStatus();
    return () => {
      unsubscribe();
      installAbort.current?.abort();
    };
  }, []);

  const install = useCallback(async () => {
    if (installAbort.current) return;
    const controller = new AbortController();
    installAbort.current = controller;
    setActionError(null);
    setVerification(null);
    try {
      await localProvider.install({ signal: controller.signal });
    } catch (error) {
      if (error instanceof LocalModelError && error.code === "cancelled") {
        return;
      }
      setActionError({
        code:
          error instanceof LocalModelError ? error.code : "local_model_error",
        message:
          error instanceof Error
            ? error.message
            : "The on-device model could not be installed.",
      });
    } finally {
      installAbort.current = null;
    }
  }, []);

  const cancelInstall = useCallback(() => {
    installAbort.current?.abort();
  }, []);

  const remove = useCallback(async () => {
    setActionError(null);
    setVerification(null);
    try {
      await localProvider.remove();
    } catch (error) {
      setActionError({
        code:
          error instanceof LocalModelError ? error.code : "local_model_error",
        message:
          error instanceof Error
            ? error.message
            : "The on-device model could not be removed.",
      });
    }
  }, []);

  const prepare = useCallback(async () => {
    setActionError(null);
    try {
      await localProvider.ensureReady();
    } catch (error) {
      setActionError({
        code: "local_model_error",
        message:
          error instanceof Error
            ? error.message
            : "The on-device model could not be loaded.",
      });
    }
  }, []);

  const verify = useCallback(async () => {
    setActionError(null);
    try {
      const result = await localProvider.verify();
      setVerification(result);
      if (!result.ok) {
        setActionError({
          code: "integrity_failed",
          message: "One or more model files failed verification.",
        });
      }
      return result;
    } catch (error) {
      setActionError({
        code:
          error instanceof LocalModelError ? error.code : "local_model_error",
        message:
          error instanceof Error
            ? error.message
            : "The model could not be verified.",
      });
      return { ok: false, failed: [] };
    }
  }, []);

  return {
    status,
    actionError,
    verification,
    install,
    cancelInstall,
    remove,
    prepare,
    verify,
  };
}
