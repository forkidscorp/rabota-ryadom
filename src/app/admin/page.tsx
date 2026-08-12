import Link from "next/link";
import { AdminShell } from "@/components/admin-shell";
import { decryptPhone, phoneHash } from "@/lib/crypto";
import { formatPhoneForAdmin, normalizePhone } from "@/lib/phone";
import { dateInputValue, parseDateRange, requireAdmin } from "@/lib/admin";
import { getAdminSnapshot } from "@/lib/repository";

export const dynamic = "force-dynamic";

type Params = Promise<Record<string, string | string[] | undefined>>;
const one = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] : value;
const money = (value: number) => new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", maximumFractionDigits: 0 }).format(value);
const percent = (a: number, b: number) => b ? `${((a / b) * 100).toFixed(1)}%` : "0%";
const cityLabels: Record<string, string> = { novosibirsk: "Новосибирск", moscow: "Москва", "saint-petersburg": "Санкт-Петербург" };

export default async function AdminPage({ searchParams }: { searchParams: Params }) {
  await requireAdmin();
  const params = await searchParams;
  const { from, to } = parseDateRange(one(params.from), one(params.to));
  const q = one(params.q)?.trim() || "";
  const city = one(params.city) || "";
  const source = one(params.source) || "";
  const vacancy = one(params.vacancy) || "";
  const qualified = one(params.qualified) || "";
  const conversionStatus = one(params.conversionStatus) || "";

  let phoneSearchHash: string | undefined;
  if (q.replace(/\D/g, "").length >= 10) {
    try { phoneSearchHash = phoneHash(normalizePhone(q)); } catch { /* ignore invalid search phone */ }
  }
  const { visits, leadsCount, qualifiedCount, redirectedCount, conversionsCount, approvedCount, revenue, leads, allPeriodLeads, visitorRows } =
    await getAdminSnapshot(from, to, { q, phoneSearchHash, city, source, vacancy, qualified, conversionStatus });

  const vacancyMap = new Map<string, { views: number; leads: number; qualified: number; redirects: number; approved: number; revenue: number }>();
  const sourceMap = new Map<string, { leads: number; approved: number; revenue: number }>();
  for (const view of visitorRows) {
    const key = view.vacancyExternalId || "direct / без вакансии";
    const row = vacancyMap.get(key) || { views: 0, leads: 0, qualified: 0, redirects: 0, approved: 0, revenue: 0 }; row.views++; vacancyMap.set(key, row);
  }
  for (const lead of allPeriodLeads) {
    const vacancyKey = lead.vacancyExternalId || "direct / без вакансии";
    const vacancyRow = vacancyMap.get(vacancyKey) || { views: 0, leads: 0, qualified: 0, redirects: 0, approved: 0, revenue: 0 };
    vacancyRow.leads++; if (lead.qualified) vacancyRow.qualified++; if (lead.redirectedAt) vacancyRow.redirects++;
    vacancyRow.approved += lead.conversions.filter((item) => item.status === "approved").length;
    vacancyRow.revenue += lead.conversions.filter((item) => item.status === "approved").reduce((sum, item) => sum + Number(item.payout || 0), 0); vacancyMap.set(vacancyKey, vacancyRow);
    const sourceRow = sourceMap.get(lead.source) || { leads: 0, approved: 0, revenue: 0 }; sourceRow.leads++;
    sourceRow.approved += lead.conversions.filter((item) => item.status === "approved").length;
    sourceRow.revenue += lead.conversions.filter((item) => item.status === "approved").reduce((sum, item) => sum + Number(item.payout || 0), 0); sourceMap.set(lead.source, sourceRow);
  }

  const cards = [
    ["Visits", visits], ["Leads", leadsCount], ["Qualified", qualifiedCount], ["Redirects", redirectedCount],
    ["Conversions", conversionsCount], ["Approved", approvedCount], ["Revenue", money(revenue)],
    ["Lead → Redirect CR", percent(redirectedCount, leadsCount)], ["Redirect → Conversion CR", percent(conversionsCount, redirectedCount)],
    ["Revenue per Lead", money(leadsCount ? revenue / leadsCount : 0)],
  ];

  return (
    <AdminShell>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-sm font-bold text-brand">Обзор</p><h1 className="text-3xl font-black tracking-tight">HR-воронка</h1></div><form className="flex flex-wrap gap-2"><label className="text-xs font-bold text-muted">С <input name="from" type="date" defaultValue={dateInputValue(from)} className="admin-input ml-1" /></label><label className="text-xs font-bold text-muted">По <input name="to" type="date" defaultValue={dateInputValue(to)} className="admin-input ml-1" /></label><button className="rounded-xl bg-ink px-4 text-sm font-bold text-white">Применить</button></form></div>
      <section className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-5">{cards.map(([label, value]) => <div key={String(label)} className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs font-bold text-muted">{label}</p><p className="mt-2 text-xl font-black tracking-tight sm:text-2xl">{value}</p></div>)}</section>
      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5"><h2 className="font-black">Воронка</h2><div className="mt-5 grid gap-2 text-center sm:grid-cols-6"><Funnel value={visits} label="посетителей" /><Funnel value={leadsCount} label="анкет" /><Funnel value={qualifiedCount} label="qualified" /><Funnel value={redirectedCount} label="перешли" /><Funnel value={conversionsCount} label="conversions" /><Funnel value={money(revenue)} label="выручка" last /></div></section>
      <section className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]"><Breakdown title="Разрез по вакансиям" headers={["Vacancy", "Views", "Leads", "Qualified", "Redirects", "Approved", "Revenue"]} rows={[...vacancyMap.entries()].map(([key, row]) => [key, row.views, row.leads, row.qualified, row.redirects, row.approved, money(row.revenue)])} /><Breakdown title="Разрез по source" headers={["Source", "Leads", "Approved", "Revenue"]} rows={[...sourceMap.entries()].map(([key, row]) => [key, row.leads, row.approved, money(row.revenue)])} /></section>

      <section className="mt-8"><div className="mb-4"><h2 className="text-2xl font-black">Кандидаты</h2><p className="text-sm text-muted">Показаны последние 200 записей за выбранный период.</p></div>
        <form className="mb-4 grid gap-2 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-3 lg:grid-cols-7">
          <input type="hidden" name="from" value={dateInputValue(from)} /><input type="hidden" name="to" value={dateInputValue(to)} />
          <input name="q" defaultValue={q} placeholder="Имя, телефон, publicId" className="admin-input sm:col-span-2" /><input name="city" defaultValue={city} placeholder="Город (slug)" className="admin-input" /><input name="source" defaultValue={source} placeholder="Source" className="admin-input" /><input name="vacancy" defaultValue={vacancy} placeholder="Vacancy" className="admin-input" />
          <select name="qualified" defaultValue={qualified} className="admin-input"><option value="">Любая квалификация</option><option value="true">Qualified</option><option value="false">Disqualified</option></select>
          <select name="conversionStatus" defaultValue={conversionStatus} className="admin-input"><option value="">Любая conversion</option>{["pending", "check", "approved", "declined", "unknown"].map((value) => <option key={value}>{value}</option>)}</select>
          <button className="min-h-11 rounded-xl bg-brand px-4 text-sm font-bold text-white">Найти</button>
        </form>
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white"><table className="min-w-[1150px] w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-muted"><tr>{["Дата", "Имя", "Телефон", "Город", "Транспорт", "Источник", "Вакансия", "Qualified", "Статус", "Redirect", "Conversion", "Payout"].map((item) => <th key={item} className="px-4 py-3 font-bold">{item}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{leads.map((lead) => { const last = lead.conversions[0]; const payout = lead.conversions.reduce((sum, item) => sum + Number(item.payout || 0), 0); return <tr key={lead.id} className="hover:bg-emerald-50/30"><td className="whitespace-nowrap px-4 py-3 text-muted">{lead.createdAt.toLocaleString("ru-RU", { dateStyle: "short", timeStyle: "short" })}</td><td className="px-4 py-3"><Link href={`/admin/leads/${lead.publicId}`} className="font-bold text-brand hover:underline">{lead.name}</Link></td><td className="whitespace-nowrap px-4 py-3">{formatPhoneForAdmin(decryptPhone(lead.phone))}</td><td className="px-4 py-3">{cityLabels[lead.city] || lead.city}</td><td className="px-4 py-3">{lead.transport}</td><td className="px-4 py-3">{lead.source}</td><td className="px-4 py-3">{lead.vacancyExternalId || "—"}</td><td className="px-4 py-3"><Badge ok={lead.qualified}>{lead.qualified ? "Да" : "Нет"}</Badge></td><td className="px-4 py-3">{lead.qualificationReason || "—"}</td><td className="px-4 py-3">{lead.redirectedAt ? "Да" : "Нет"}</td><td className="px-4 py-3">{last?.status || "—"}</td><td className="whitespace-nowrap px-4 py-3">{payout ? money(payout) : "—"}</td></tr>; })}{!leads.length && <tr><td colSpan={12} className="p-10 text-center text-muted">Ничего не найдено</td></tr>}</tbody></table></div>
      </section>
    </AdminShell>
  );
}

function Badge({ ok, children }: { ok: boolean; children: React.ReactNode }) { return <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${ok ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>{children}</span>; }
function Funnel({ value, label, last }: { value: React.ReactNode; label: string; last?: boolean }) { return <div className="relative rounded-xl bg-slate-50 p-3"><p className="text-lg font-black">{value}</p><p className="text-xs text-muted">{label}</p>{!last && <span className="absolute -bottom-3 left-1/2 z-10 -translate-x-1/2 text-brand sm:-right-2 sm:bottom-auto sm:left-auto sm:top-1/2 sm:-translate-y-1/2 sm:translate-x-0">→</span>}</div>; }
function Breakdown({ title, headers, rows }: { title: string; headers: string[]; rows: (string | number)[][] }) { return <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><h2 className="p-5 font-black">{title}</h2><div className="overflow-x-auto"><table className="w-full min-w-max text-left text-sm"><thead className="bg-slate-50 text-xs text-muted"><tr>{headers.map((h) => <th key={h} className="px-4 py-3">{h}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{rows.map((row) => <tr key={String(row[0])}>{row.map((value, index) => <td key={index} className={`px-4 py-3 ${index === 0 ? "font-bold" : ""}`}>{value}</td>)}</tr>)}{!rows.length && <tr><td colSpan={headers.length} className="p-6 text-center text-muted">Пока нет данных</td></tr>}</tbody></table></div></div>; }
