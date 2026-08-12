import { notFound } from "next/navigation";
import { findLeadByPublicId } from "@/lib/repository";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { StatusPoller } from "@/components/status-poller";

export const dynamic = "force-dynamic";

export default async function StatusPage({ params }: { params: Promise<{ publicId: string }> }) {
  const { publicId } = await params;
  const lead = await findLeadByPublicId(publicId);
  if (!lead) notFound();
  const ready = Boolean(lead.qualified && lead.offer.active && (lead.offer.redirectMode === "automatic" || lead.manualRedirectUrl));

  return (
    <main className="flex min-h-screen flex-col bg-[radial-gradient(circle_at_50%_0%,rgba(107,203,165,.2),transparent_35%)]">
      <SiteHeader />
      <section className="mx-auto flex w-full max-w-xl flex-1 items-center px-4 py-8">
        <div className="card w-full text-center">
          <div className="mx-auto mb-5 grid size-20 place-items-center rounded-full bg-brand-soft text-4xl text-brand">✓</div>
          <h1 className="text-3xl font-black tracking-tight">Анкета получена</h1>
          <p className="mx-auto mt-4 max-w-md leading-7 text-muted">
            Мы проверяем данные. Как только регистрация будет готова, эта страница обновится автоматически.
          </p>
          <StatusPoller publicId={publicId} initialReady={ready} />
          <p className="mt-3 text-xs text-muted">Можно оставить эту страницу открытой.</p>
        </div>
      </section>
      <SiteFooter />
    </main>
  );
}
