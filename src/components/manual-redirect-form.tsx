"use client";

import { FormEvent, useState } from "react";

export function ManualRedirectForm({ publicId, initialValue }: { publicId: string; initialValue: string }) {
  const [value, setValue] = useState(initialValue); const [message, setMessage] = useState(""); const [saving, setSaving] = useState(false);
  async function submit(event: FormEvent) { event.preventDefault(); setSaving(true); setMessage(""); const response = await fetch(`/api/admin/leads/${publicId}/manual-redirect`, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ manualRedirectUrl: value }) }); const payload = await response.json(); setSaving(false); setMessage(response.ok ? "Сохранено" : payload.error || "Ошибка"); }
  return <form onSubmit={submit} className="rounded-2xl border border-amber-200 bg-amber-50 p-5"><h2 className="font-black">Manual redirect</h2><p className="mt-1 text-sm text-amber-900/70">Внешний URL останется на сервере. Кандидат увидит только /go/{publicId}.</p><div className="mt-4 flex flex-col gap-2 sm:flex-row"><input type="url" value={value} onChange={(e) => setValue(e.target.value)} placeholder="https://..." className="admin-input flex-1" /><button disabled={saving} className="rounded-xl bg-ink px-5 py-3 text-sm font-bold text-white">{saving ? "Сохраняем..." : "Сохранить"}</button></div>{message && <p className="mt-2 text-sm font-bold">{message}</p>}</form>;
}
