"use client";

import { useEffect } from "react";

/**
 * Register the service worker in production only, so development hot reloads
 * are never shadowed by a cached shell.
 */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (
      process.env.NODE_ENV !== "production" ||
      typeof navigator === "undefined" ||
      !("serviceWorker" in navigator)
    ) {
      return;
    }

    let registration: ServiceWorkerRegistration | undefined;
    const register = () => {
      navigator.serviceWorker
        .register("/sw.js")
        .then((result) => {
          registration = result;
        })
        .catch(() => {
          // Offline support is an enhancement; the app still works without it.
        });
    };

    if (document.readyState === "complete") {
      register();
    } else {
      window.addEventListener("load", register, { once: true });
    }

    return () => {
      window.removeEventListener("load", register);
      registration?.update().catch(() => {});
    };
  }, []);

  return null;
}
