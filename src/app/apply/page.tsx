import { getActiveOffer } from "@/lib/repository";
import { resolveCity } from "@/config/cities";
import { ApplyForm } from "@/components/apply-form";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { siteConfig } from "@/config/site";

export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function ApplyPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const activeOffer = await getActiveOffer();
  const cityValue = first(params.city);
  const knownCity = resolveCity(cityValue);
  const tracking = {
    source: first(params.source) || "direct",
    vacancyExternalId: first(params.vacancy) || "",
    city: knownCity?.slug || cityValue || "",
    utmSource: first(params.utm_source) || "",
    utmMedium: first(params.utm_medium) || "",
    utmCampaign: first(params.utm_campaign) || "",
    utmContent: first(params.utm_content) || "",
    utmTerm: first(params.utm_term) || "",
  };

  return (
    <main className="min-h-screen overflow-hidden bg-[radial-gradient(circle_at_85%_5%,rgba(107,203,165,.23),transparent_32%),radial-gradient(circle_at_5%_35%,rgba(247,198,102,.2),transparent_24%)]">
      <SiteHeader />
      <section className="mx-auto grid w-full max-w-5xl gap-8 px-4 pb-6 pt-2 sm:px-8 lg:grid-cols-[.88fr_1.12fr] lg:items-start lg:gap-12 lg:pt-10">
        <div className="px-1 pt-3 lg:sticky lg:top-8 lg:pt-8">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-900/10 bg-white/70 px-3 py-1.5 text-xs font-bold text-brand backdrop-blur">
            <span className="size-2 rounded-full bg-emerald-500" /> Короткая анкета · около минуты
          </div>
          <h1 className="max-w-xl text-[2.35rem] font-black leading-[1.04] tracking-[-.045em] text-ink sm:text-5xl lg:text-[3.35rem]">
            {siteConfig.headline}
          </h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-muted sm:text-lg">
            {siteConfig.subheadline}
          </p>
          {activeOffer?.incomeText ? (
            <div className="mt-5 inline-flex rounded-2xl bg-brand-soft px-4 py-3 text-lg font-black text-brand-dark">
              {activeOffer.incomeText}
            </div>
          ) : null}
          <ul className="mt-6 grid gap-3 text-sm font-semibold text-ink sm:grid-cols-3 lg:grid-cols-1">
            {["Гибкое расписание", "Пешком, на велосипеде или авто", "Помощь с подключением"].map((item) => (
              <li key={item} className="flex items-center gap-3">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-soft text-xs text-brand">✓</span>
                {item}
              </li>
            ))}
          </ul>
          <p className="mt-7 max-w-xl text-xs leading-5 text-muted">{siteConfig.disclaimer}</p>
        </div>
        <ApplyForm tracking={tracking} initialCityName={knownCity?.name || cityValue || ""} offerAvailable={Boolean(activeOffer)} />
      </section>
      <SiteFooter />
    </main>
  );
}
