import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminShell } from "@/components/admin-shell";
import { ManualRedirectForm } from "@/components/manual-redirect-form";
import { requireAdmin } from "@/lib/admin";
import { decryptPhone } from "@/lib/crypto";
import { formatPhoneForAdmin } from "@/lib/phone";
import { getLeadDetail } from "@/lib/repository";

export const dynamic = "force-dynamic";
const money = (value: number) => new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB" }).format(value);

export default async function LeadPage({ params }: { params: Promise<{ publicId: string }> }) {
  await requireAdmin(); const { publicId } = await params;
  const lead = await getLeadDetail(publicId);
  if (!lead) notFound();
  return <AdminShell><Link href="/admin" className="text-sm font-bold text-brand">← Все кандидаты</Link><div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between"><div><p className="font-mono text-xs text-muted">{lead.publicId}</p><h1 className="mt-1 text-3xl font-black tracking-tight">{lead.name}</h1></div><span className={`w-fit rounded-full px-3 py-1.5 text-sm font-bold ${lead.qualified ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>{lead.qualified ? "Qualified" : `Disqualified · ${lead.qualificationReason}`}</span></div>
    <div className="mt-6 grid gap-5 lg:grid-cols-2"><Info title="Candidate" rows={[["Имя", lead.name], ["Телефон", formatPhoneForAdmin(decryptPhone(lead.phone))], ["Возраст", lead.age], ["Город", lead.city], ["Транспорт", lead.transport], ["Устройство", lead.device], ["Предыдущая активность", lead.previousYandexActivity]]} /><Info title="Acquisition" rows={[["Source", lead.source], ["Vacancy ID", lead.vacancyExternalId], ["utm_source", lead.utmSource], ["utm_medium", lead.utmMedium], ["utm_campaign", lead.utmCampaign], ["utm_content", lead.utmContent], ["utm_term", lead.utmTerm], ["Создан", lead.createdAt.toLocaleString("ru-RU")]]} /></div>
    {lead.offer.redirectMode === "manual" && <div className="mt-5"><ManualRedirectForm publicId={lead.publicId} initialValue={lead.manualRedirectUrl || ""} /></div>}
    <div className="mt-5 grid gap-5 lg:grid-cols-[1.2fr_.8fr]"><section className="rounded-2xl border border-slate-200 bg-white p-5"><h2 className="font-black">Funnel timeline</h2><div className="mt-5 space-y-0">{lead.events!.map((event, index) => <div key={event.id} className="relative flex gap-4 pb-5"><div className="relative z-10 mt-1 size-3 shrink-0 rounded-full bg-brand ring-4 ring-brand-soft" />{index < lead.events!.length - 1 && <div className="absolute bottom-0 left-[5px] top-3 w-px bg-slate-200" />}<div><p className="font-bold">{event.type}</p><p className="mt-1 text-xs text-muted">{event.createdAt.toLocaleString("ru-RU")}</p>{event.metadataJson && <p className="mt-1 break-all font-mono text-[11px] text-muted">{event.metadataJson}</p>}</div></div>)}{!lead.events!.length && <p className="text-sm text-muted">Событий пока нет</p>}</div></section><section className="rounded-2xl border border-slate-200 bg-white p-5"><h2 className="font-black">Monetization</h2><dl className="mt-4 space-y-3 text-sm"><Row name="Offer" value={lead.offer.name} /><Row name="Mode" value={lead.offer.redirectMode} /><Row name="Redirect" value={lead.redirectedAt?.toLocaleString("ru-RU") || "—"} /></dl><div className="mt-5 space-y-3">{lead.conversions!.map((item) => <div key={item.id} className="rounded-xl bg-slate-50 p-3 text-sm"><p className="font-bold">{item.status} · {item.payout ? money(Number(item.payout)) : "—"}</p><p className="mt-1 font-mono text-xs text-muted">{item.externalConversionId}</p><p className="mt-2 break-all text-xs text-muted">{item.rawPayload}</p></div>)}{!lead.conversions!.length && <p className="text-sm text-muted">Конверсий пока нет</p>}</div></section></div>
  </AdminShell>;
}

function Info({ title, rows }: { title: string; rows: [string, React.ReactNode][] }) { return <section className="rounded-2xl border border-slate-200 bg-white p-5"><h2 className="font-black">{title}</h2><dl className="mt-4 grid gap-3 sm:grid-cols-2">{rows.map(([name, value]) => <Row key={name} name={name} value={value} />)}</dl></section>; }
function Row({ name, value }: { name: string; value: React.ReactNode }) { return <div><dt className="text-xs font-bold text-muted">{name}</dt><dd className="mt-1 break-words text-sm font-semibold">{value || "—"}</dd></div>; }
