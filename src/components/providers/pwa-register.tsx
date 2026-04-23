"use client";

import { useEffect } from "react";

/**
 * next-pwa injects the service worker in production; this nudges registration when available.
 */
export function PwaRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("/sw.js")
      .then(() => {})
      .catch(() => {});
  }, []);
  return null;
}
