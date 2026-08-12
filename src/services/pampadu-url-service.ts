export type TrackingLead = {
  publicId: string;
  source: string;
  vacancyExternalId: string | null;
  city: string;
  transport: string;
};

export function buildPampaduUrl(baseUrl: string, lead: TrackingLead) {
  const url = new URL(baseUrl);
  url.searchParams.set("sub1", lead.source || "direct");
  url.searchParams.set("sub2", lead.vacancyExternalId || "");
  url.searchParams.set("sub3", lead.city);
  url.searchParams.set("sub4", lead.publicId);
  url.searchParams.set("sub5", lead.transport);
  return url.toString();
}
