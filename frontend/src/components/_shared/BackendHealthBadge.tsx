"use client";

import { useEffect, useState } from "react";

type ConnectionState = "checking" | "connected" | "offline" | "unconfigured";

/**
 * Komponen indikator koneksi lintas-origin (CORS) ke backend API (/api/health).
 * Memungkinkan verifikasi komunikasi cross-origin langsung pada tab Network browser.
 */
export default function BackendHealthBadge() {
  const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL?.trim().replace(/\/+$/, "");
  const [status, setStatus] = useState<ConnectionState>(
    backendUrl ? "checking" : "unconfigured"
  );

  useEffect(() => {
    if (!backendUrl) return;
    const controller = new AbortController();

    fetch(`${backendUrl}/api/health`, {
      method: "GET",
      headers: {
        Accept: "application/json",
        "X-Client-App": "telu-knowledge",
      },
      signal: controller.signal,
    })
      .then((res) => {
        if (!controller.signal.aborted) {
          setStatus(res.ok ? "connected" : "offline");
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setStatus("offline");
        }
      });

    return () => controller.abort();
  }, [backendUrl]);

  if (status === "unconfigured") {
    return null;
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-[var(--muted)]">
      <span
        aria-hidden="true"
        className={`w-2 h-2 rounded-full ${
          status === "connected"
            ? "bg-emerald-600"
            : status === "checking"
              ? "bg-amber-500 animate-pulse"
              : "bg-red-600"
        }`}
      />
      <span>
        {status === "connected"
          ? "Backend API Terhubung (CORS & DB Aktif)"
          : status === "checking"
            ? "Memeriksa koneksi Backend API..."
            : "Backend API tidak terjangkau"}
      </span>
    </span>
  );
}
