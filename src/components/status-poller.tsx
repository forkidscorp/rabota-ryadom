"use client";

import { useEffect, useState } from "react";

export function StatusPoller({ publicId, initialReady }: { publicId: string; initialReady: boolean }) {
  const [ready, setReady] = useState(initialReady);
  const [opening, setOpening] = useState(false);

  useEffect(() => {
    if (ready) return;
    const timer = window.setInterval(async () => {
      try {
        const response = await fetch(`/api/leads/${publicId}/status`, { cache: "no-store" });
        if (response.ok) {
          const payload = await response.json();
          if (payload.ready) setReady(true);
        }
      } catch { /* keep polling */ }
    }, 5000);
    return () => window.clearInterval(timer);
  }, [publicId, ready]);

  if (ready) {
    return (
      <a href={`/go/${publicId}`} className="primary-button mt-7" onClick={() => setOpening(true)}>
        {opening ? "Открываем регистрацию..." : "Продолжить регистрацию →"}
      </a>
    );
  }

  return (
    <div className="mt-7 flex items-center justify-center gap-3 rounded-2xl bg-slate-50 p-4 text-sm font-semibold text-muted">
      <span className="size-4 animate-spin rounded-full border-2 border-slate-300 border-t-brand" />
      Ожидаем подтверждение
    </div>
  );
}
