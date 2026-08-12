import { randomUUID } from "node:crypto";
import { z } from "zod";
import { encryptPhone, phoneHash } from "@/lib/crypto";
import { normalizePhone } from "@/lib/phone";
import { addLeadEvent, addLeadEvents, findRecentLeadByPhoneHash, insertLead } from "@/lib/repository";
import { safeJson } from "@/lib/safe-json";
import { selectOffer } from "@/services/offer-router-service";
import { qualifyLead } from "@/services/qualification-service";

const optionalTracking = z.string().trim().max(160).optional().nullable();

export const leadInputSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(10).max(40),
  city: z.string().trim().min(2).max(100),
  age: z.coerce.number().int().min(16).max(80),
  transport: z.enum(["car", "bike", "walk"]),
  device: z.enum(["android", "ios"]),
  previousYandexActivity: z.enum([
    "never",
    "more_than_60_days",
    "less_than_60_days",
  ]),
  consent: z.literal(true),
  source: z.string().trim().min(1).max(80).optional().default("direct"),
  vacancyExternalId: optionalTracking,
  utmSource: optionalTracking,
  utmMedium: optionalTracking,
  utmCampaign: optionalTracking,
  utmContent: optionalTracking,
  utmTerm: optionalTracking,
  sessionId: z.string().uuid().optional(),
  website: z.string().max(0).optional().default(""),
});

export type LeadInput = z.infer<typeof leadInputSchema>;

export async function createOrGetLead(input: LeadInput, now = new Date()) {
  const normalizedPhone = normalizePhone(input.phone);
  const hash = phoneHash(normalizedPhone);
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const duplicate = await findRecentLeadByPhoneHash(hash, sevenDaysAgo);

  if (duplicate) {
    await addLeadEvent(duplicate.id, "repeat_form_submit", safeJson({ source: input.source, vacancy: input.vacancyExternalId }));
    return { lead: duplicate, duplicate: true };
  }

  const offer = await selectOffer(input);
  if (!offer) throw new Error("NO_ACTIVE_OFFER");
  const qualification = qualifyLead(input, offer);

  const lead = await insertLead({
    publicId: randomUUID(), name: input.name, phone: encryptPhone(normalizedPhone), phoneHash: hash, city: input.city,
    age: input.age, transport: input.transport, device: input.device, previousYandexActivity: input.previousYandexActivity,
    source: input.source || "direct", vacancyExternalId: input.vacancyExternalId || null, utmSource: input.utmSource || null,
    utmMedium: input.utmMedium || null, utmCampaign: input.utmCampaign || null, utmContent: input.utmContent || null,
    utmTerm: input.utmTerm || null, qualified: qualification.qualified, qualificationReason: qualification.reason, offerId: offer.id, createdAt: now,
  }, offer);
  await addLeadEvents([
    { leadId: lead.id, type: "form_submit", metadataJson: safeJson({ sessionId: input.sessionId }) },
    { leadId: lead.id, type: qualification.qualified ? "qualified" : "disqualified", metadataJson: safeJson({ reason: qualification.reason }) },
  ]);

  return { lead, duplicate: false };
}
