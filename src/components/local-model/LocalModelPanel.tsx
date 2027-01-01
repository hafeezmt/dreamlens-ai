"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Cpu,
  Download,
  HardDrive,
  Loader2,
  ShieldCheck,
  Trash2,
  TriangleAlert,
  X,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { useLocalModel } from "@/hooks/useLocalModel";
import {
  formatBytes,
  LOCAL_MODEL_MANIFEST,
} from "@/lib/ai/local-model-manifest";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import type { Dictionary } from "@/lib/i18n/dictionaries";

type LocalModelErrorKey = keyof Dictionary["localModel"]["errors"];

function errorKey(code: string | null): LocalModelErrorKey {
  switch (code) {
    case "unsupported":
    case "device_unsupported":
    case "insufficient_storage":
    case "missing_runtime_assets":
    case "network_error":
    case "integrity_failed":
    case "storage_error":
    case "cancelled":
    case "local_model_error":
      return code;
    default:
      return "local_model_error";
  }
}

function statusTone(
  state: ReturnType<typeof useLocalModel>["status"]["state"],
): "neutral" | "accent" | "success" | "warning" | "danger" {
  switch (state) {
    case "ready":
    case "installed":
      return "success";
    case "loading":
    case "installing":
      return "accent";
    case "error":
    case "unsupported":
      return "danger";
    default:
      return "neutral";
  }
}

export function LocalModelPanel() {
  const { t, format } = useLanguage();
  const {
    status,
    actionError,
    verification,
    install,
    cancelInstall,
    remove,
    prepare,
    verify,
  } = useLocalModel();
  const [checking, setChecking] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [removed, setRemoved] = useState(false);

  const size =
    status.totalBytes > 0
      ? status.totalBytes
      : LOCAL_MODEL_MANIFEST.totalDownloadBytes;
  const storage =
    status.storage?.availableBytes !== null &&
    status.storage?.availableBytes !== undefined
      ? formatBytes(status.storage.availableBytes)
      : null;

  const statusText = (() => {
    switch (status.state) {
      case "checking":
        return t.localModel.statusChecking;
      case "unsupported":
        return t.localModel.statusUnsupported;
      case "not_installed":
        return t.localModel.statusNotInstalled;
      case "installing":
        return t.localModel.statusInstalling;
      case "loading":
        return t.localModel.statusLoading;
      case "ready":
        return t.localModel.statusReady;
      case "installed":
        return t.localModel.statusInstalled;
      case "error":
        return t.localModel.statusError;
      default:
        return t.localModel.statusNotInstalled;
    }
  })();

  const progress = status.installProgress;

  async function handleVerify() {
    setChecking(true);
    try {
      await verify();
    } finally {
      setChecking(false);
    }
  }

  async function handleRemove() {
    await remove();
    setConfirmRemove(false);
    setRemoved(true);
  }

  return (
    <Card aria-labelledby="local-model-heading">
      <CardHeader className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id="local-model-heading"
          className="flex items-center gap-2 text-xl font-bold text-fg"
        >
          <Cpu aria-hidden="true" className="size-5 text-accent" />
          {t.localModel.heading}
        </h2>
        <Badge tone={statusTone(status.state)}>{statusText}</Badge>
      </CardHeader>

      <CardContent className="flex flex-col gap-5">
        <p className="text-base leading-relaxed text-muted">
          {t.localModel.intro}
        </p>

        <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
          <div className="flex items-center justify-between gap-3 border-b border-line/60 pb-2">
            <dt className="flex items-center gap-2 text-muted">
              <Download aria-hidden="true" className="size-4" />
              {t.localModel.sizeLabel}
            </dt>
            <dd className="font-semibold text-fg">
              {format(t.localModel.sizeValue, { size: formatBytes(size) })}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3 border-b border-line/60 pb-2">
            <dt className="text-muted">{t.localModel.languageLabel}</dt>
            <dd className="font-semibold text-fg">
              {t.localModel.languagesValue}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3 border-b border-line/60 pb-2">
            <dt className="text-muted">{t.localModel.licenseLabel}</dt>
            <dd className="font-semibold text-fg">
              {LOCAL_MODEL_MANIFEST.license}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3 border-b border-line/60 pb-2">
            <dt className="text-muted">{t.localModel.ramLabel}</dt>
            <dd className="text-right font-semibold text-fg">
              {t.localModel.ramValue}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3 border-b border-line/60 pb-2">
            <dt className="flex items-center gap-2 text-muted">
              <HardDrive aria-hidden="true" className="size-4" />
              {t.localModel.storageLabel}
            </dt>
            <dd className="font-semibold text-fg">
              {storage ?? t.localModel.storageUnknown}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3 border-b border-line/60 pb-2">
            <dt className="text-muted">{t.localModel.modelLabel}</dt>
            <dd className="text-right font-semibold text-fg">
              {status.modelName}
            </dd>
          </div>
        </dl>

        <p className="rounded-xl border border-line/70 bg-panel-2/40 px-4 py-3 text-sm leading-relaxed text-muted">
          {t.localModel.noAutoDownload} {t.localModel.englishOnly}
        </p>

        {status.state === "installing" && progress && (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="font-semibold text-fg">
                {progress.phase === "downloading"
                  ? t.localModel.statusInstalling
                  : progress.phase === "verifying"
                    ? t.localModel.statusVerifying
                    : t.localModel.statusInstalling}
              </span>
              <span className="text-muted">
                {format(t.localModel.bytesLabel, {
                  loaded: formatBytes(progress.loadedBytes),
                  total: formatBytes(progress.totalBytes),
                })}
              </span>
            </div>
            <div
              role="progressbar"
              aria-label={t.localModel.progressLabel}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(progress.fraction * 100)}
              className="h-3 w-full overflow-hidden rounded-full bg-panel-2"
            >
              <div
                className="h-full rounded-full bg-accent-strong transition-[width] duration-300 motion-reduce:transition-none"
                style={{ width: `${Math.max(2, progress.fraction * 100)}%` }}
              />
            </div>
            <p className="truncate text-xs text-muted">
              {t.localModel.fileLabel}: {progress.file}
            </p>
          </div>
        )}

        {status.state === "loading" && status.loadProgress && (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="font-semibold text-fg">
                {t.localModel.statusLoading}
              </span>
              <span className="text-muted">
                {Math.round(status.loadProgress.progress)}%
              </span>
            </div>
            <div
              role="progressbar"
              aria-label={t.localModel.progressLabel}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(status.loadProgress.progress)}
              className="h-3 w-full overflow-hidden rounded-full bg-panel-2"
            >
              <div
                className="h-full rounded-full bg-accent-strong transition-[width] duration-300 motion-reduce:transition-none"
                style={{
                  width: `${Math.max(2, status.loadProgress.progress)}%`,
                }}
              />
            </div>
          </div>
        )}

        {status.device && status.device.warnings.length > 0 && (
          <p className="flex items-start gap-2 rounded-xl border border-warn/40 bg-warn/10 px-4 py-3 text-sm text-warn">
            <TriangleAlert
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0"
            />
            {format(t.localModel.deviceWarning, {
              reason: status.device.warnings.join(" "),
            })}
          </p>
        )}

        {actionError && (
          <p
            role="alert"
            className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm font-medium text-danger"
          >
            {t.localModel.errors[errorKey(actionError.code)]}
          </p>
        )}

        {verification?.ok && (
          <p className="flex items-center gap-2 text-sm font-medium text-success">
            <CheckCircle2 aria-hidden="true" className="size-4" />
            {t.localModel.verified}
          </p>
        )}
        {verification && !verification.ok && (
          <p className="text-sm font-medium text-danger">
            {t.localModel.verificationFailed}
          </p>
        )}

        {removed && (
          <p role="status" className="text-sm text-muted">
            {t.localModel.removed}
          </p>
        )}

        <p aria-live="polite" className="sr-only">
          {statusText}
        </p>

        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          {status.state === "not_installed" && (
            <Button
              size="lg"
              className="flex-1"
              onClick={() => {
                setRemoved(false);
                void install();
              }}
            >
              <Download aria-hidden="true" className="size-5" />
              {t.localModel.install}
            </Button>
          )}

          {status.state === "installing" && (
            <Button
              variant="secondary"
              size="lg"
              className="flex-1"
              onClick={cancelInstall}
            >
              <X aria-hidden="true" className="size-5" />
              {t.localModel.cancel}
            </Button>
          )}

          {(status.state === "installed" || status.state === "ready") && (
            <>
              {status.state === "installed" && (
                <Button
                  size="lg"
                  className="flex-1"
                  onClick={() => {
                    void prepare();
                  }}
                >
                  <ShieldCheck aria-hidden="true" className="size-5" />
                  {t.localModel.prepare}
                </Button>
              )}
              <Button
                variant="secondary"
                size="lg"
                onClick={() => {
                  void handleVerify();
                }}
                disabled={checking}
              >
                {checking ? (
                  <Loader2
                    aria-hidden="true"
                    className="size-5 animate-spin"
                  />
                ) : (
                  <ShieldCheck aria-hidden="true" className="size-5" />
                )}
                {checking ? t.localModel.verifying : t.localModel.verify}
              </Button>
              {!confirmRemove ? (
                <Button
                  variant="danger"
                  size="lg"
                  onClick={() => setConfirmRemove(true)}
                >
                  <Trash2 aria-hidden="true" className="size-5" />
                  {t.localModel.remove}
                </Button>
              ) : (
                <>
                  <Button
                    variant="danger"
                    size="lg"
                    onClick={() => {
                      void handleRemove();
                    }}
                  >
                    {t.localModel.removeConfirm}
                  </Button>
                  <Button
                    variant="secondary"
                    size="lg"
                    onClick={() => setConfirmRemove(false)}
                  >
                    {t.common.cancel}
                  </Button>
                </>
              )}
            </>
          )}

          {status.state === "error" && (
            <Button
              size="lg"
              className="flex-1"
              onClick={() => {
                setRemoved(false);
                void install();
              }}
            >
              <Download aria-hidden="true" className="size-5" />
              {t.localModel.install}
            </Button>
          )}
        </div>

        <p className="text-xs leading-relaxed text-muted">
          {t.localModel.downloadSource}
        </p>
      </CardContent>
    </Card>
  );
}
