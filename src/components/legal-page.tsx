import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

const legal = {
  name: process.env.LEGAL_NAME,
  inn: process.env.LEGAL_INN,
  email: process.env.LEGAL_EMAIL,
  phone: process.env.LEGAL_PHONE,
};

export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  const missing = Object.values(legal).some((value) => !value);
  return (
    <main className="min-h-screen bg-cream">
      <SiteHeader />
      <article className="mx-auto w-[calc(100%-2rem)] max-w-3xl rounded-[28px] bg-white p-6 shadow-card sm:p-10">
        {missing && process.env.NODE_ENV !== "production" ? <div className="mb-6 rounded-2xl border-2 border-amber-400 bg-amber-50 p-4 text-sm font-black text-amber-900">LEGAL DETAILS MUST BE CONFIGURED BEFORE PRODUCTION</div> : null}
        <Link href="/apply" className="text-sm font-bold text-brand">← К анкете</Link>
        <h1 className="mt-5 text-3xl font-black tracking-tight sm:text-4xl">{title}</h1>
        <div className="prose prose-slate mt-7 max-w-none space-y-5 text-sm leading-7 text-slate-700">{children}</div>
        <section className="mt-8 rounded-2xl bg-slate-50 p-5 text-sm">
          <h2 className="font-black text-ink">Сведения об операторе</h2>
          <dl className="mt-3 grid gap-2 sm:grid-cols-2">
            <LegalRow label="Наименование" value={legal.name} /><LegalRow label="ИНН" value={legal.inn} /><LegalRow label="Email" value={legal.email} /><LegalRow label="Телефон" value={legal.phone} />
          </dl>
        </section>
      </article>
      <SiteFooter />
    </main>
  );
}

function LegalRow({ label, value }: { label: string; value?: string }) {
  return <div><dt className="text-xs font-bold text-muted">{label}</dt><dd className="mt-1 font-semibold text-ink">{value || "Не настроено"}</dd></div>;
}
