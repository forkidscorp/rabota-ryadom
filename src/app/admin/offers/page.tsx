import { AdminShell } from "@/components/admin-shell";
import { AdminOfferManager } from "@/components/admin-offer-manager";
import { requireAdmin } from "@/lib/admin";
import { listOffers } from "@/lib/repository";

export const dynamic = "force-dynamic";

export default async function OffersPage() {
  await requireAdmin();
  const offers = await listOffers();
  return <AdminShell><AdminOfferManager offers={offers} /></AdminShell>;
}
