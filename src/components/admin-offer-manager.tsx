"use client";

import { FormEvent, useState } from "react";

type Offer = { id: number; name: string; slug: string; active: boolean; pampaduBaseUrl: string | null; redirectMode: string; incomeText: string | null; minAge: number; recentActivityExclusionDays: number };
type OfferDraft = Omit<Offer, "id">;
const blank: OfferDraft = { name: "", slug: "", active: true, pampaduBaseUrl: "", redirectMode: "automatic", incomeText: "", minAge: 18, recentActivityExclusionDays: 60 };

export function AdminOfferManager({ offers }: { offers: Offer[] }) {
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState<OfferDraft>(blank);
  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between"><div><p className="text-sm font-bold text-brand">Настройки</p><h1 className="text-3xl font-black tracking-tight">Офферы</h1><p className="mt-2 text-sm text-muted">Tracking URL доступен только администратору и подставляется на сервере.</p></div><button className="rounded-xl bg-brand px-4 py-3 text-sm font-bold text-white" onClick={() => setCreating((value) => !value)}>{creating ? "Отмена" : "+ Добавить"}</button></div>
      {creating && <OfferForm title="Новый оффер" value={draft} onChange={setDraft} onSave={async () => { await saveOffer("/api/admin/offers", "POST", draft); setCreating(false); location.reload(); }} />}
      {offers.map((offer) => <EditableOffer key={offer.id} offer={offer} />)}
      {!offers.length && <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-muted">Офферов пока нет</div>}
    </div>
  );
}

function EditableOffer({ offer }: { offer: Offer }) {
  const [value, setValue] = useState<OfferDraft>({ ...offer });
  return <OfferForm title={offer.name} value={value} onChange={setValue} onSave={async () => { await saveOffer(`/api/admin/offers/${offer.id}`, "PUT", value); location.reload(); }} onDelete={async () => { if (!confirm("Удалить оффер?")) return; await saveOffer(`/api/admin/offers/${offer.id}`, "DELETE"); location.reload(); }} />;
}

async function saveOffer(url: string, method: string, body?: OfferDraft) {
  const response = await fetch(url, { method, headers: body ? { "content-type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error || "Ошибка сохранения");
}

function OfferForm({ title, value, onChange, onSave, onDelete }: { title: string; value: OfferDraft; onChange: (value: OfferDraft) => void; onSave: () => Promise<void>; onDelete?: () => Promise<void> }) {
  const [error, setError] = useState(""); const [loading, setLoading] = useState(false); const [open, setOpen] = useState(!onDelete);
  const set = <K extends keyof OfferDraft>(key: K, next: OfferDraft[K]) => onChange({ ...value, [key]: next });
  async function submit(event: FormEvent) { event.preventDefault(); setLoading(true); setError(""); try { await onSave(); } catch (e) { setError(e instanceof Error ? e.message : "Ошибка"); setLoading(false); } }
  return <form onSubmit={submit} className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center justify-between gap-4"><button type="button" onClick={() => setOpen((v) => !v)} className="text-left"><h2 className="font-black">{title}</h2><p className="mt-1 text-xs text-muted">{value.slug} · {value.active ? "активен" : "выключен"} · {value.redirectMode}</p></button><span className="text-muted">{open ? "−" : "+"}</span></div>{open && <div className="mt-5 grid gap-4 sm:grid-cols-2"><Field label="Название"><input className="admin-input w-full" value={value.name} onChange={(e) => set("name", e.target.value)} required /></Field><Field label="Slug"><input className="admin-input w-full" value={value.slug} onChange={(e) => set("slug", e.target.value)} pattern="[a-z0-9-]+" required /></Field><Field label="Pampadu Base URL" wide><input type="url" className="admin-input w-full font-mono text-xs" placeholder="https://trk.example/click/..." value={value.pampaduBaseUrl || ""} onChange={(e) => set("pampaduBaseUrl", e.target.value)} /></Field><Field label="Текст дохода (опционально)"><input className="admin-input w-full" placeholder="Не показывается, если пусто" value={value.incomeText || ""} onChange={(e) => set("incomeText", e.target.value)} /></Field><Field label="Режим redirect"><select className="admin-input w-full" value={value.redirectMode} onChange={(e) => set("redirectMode", e.target.value)}><option value="automatic">automatic</option><option value="manual">manual</option></select></Field><Field label="Минимальный возраст"><input type="number" min={16} max={80} className="admin-input w-full" value={value.minAge} onChange={(e) => set("minAge", Number(e.target.value))} /></Field><Field label="Исключение активности, дней"><input type="number" min={0} max={365} className="admin-input w-full" value={value.recentActivityExclusionDays} onChange={(e) => set("recentActivityExclusionDays", Number(e.target.value))} /></Field><label className="flex items-center gap-3 text-sm font-bold"><input type="checkbox" className="size-5 accent-brand" checked={value.active} onChange={(e) => set("active", e.target.checked)} /> Оффер активен</label>{error && <p className="text-sm font-semibold text-red-600 sm:col-span-2">{error}</p>}<div className="flex gap-2 sm:col-span-2"><button disabled={loading} className="rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{loading ? "Сохраняем..." : "Сохранить"}</button>{onDelete && <button type="button" onClick={() => void onDelete()} className="rounded-xl border border-red-200 px-4 text-sm font-bold text-red-700">Удалить</button>}</div></div>}</form>;
}

function Field({ label, wide, children }: { label: string; wide?: boolean; children: React.ReactNode }) { return <label className={`text-xs font-bold text-muted ${wide ? "sm:col-span-2" : ""}`}>{label}<span className="mt-1.5 block">{children}</span></label>; }
