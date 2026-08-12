import { getActiveOffer } from "@/lib/repository";

export async function selectOffer(
  lead: { city: string; transport: string; age: number; source: string },
) {
  void lead;
  return getActiveOffer();
}
