import { createHash } from "node:crypto";
import { addLeadEvent, findLeadByPublicId, insertUnmatchedPostback, upsertConversion } from "@/lib/repository";
import { safeJson } from "@/lib/safe-json";

export type PostbackPayload = Record<string, string>;

export function normalizeConversionStatus(value?: string) {
  const status = (value || "unknown").trim().toLowerCase();
  if (["approved", "approve", "accepted", "success", "paid"].includes(status)) return "approved";
  if (["declined", "decline", "rejected", "reject", "cancelled", "canceled"].includes(status)) return "declined";
  if (["pending", "new", "created"].includes(status)) return "pending";
  if (["check", "checking", "hold", "in_review"].includes(status)) return "check";
  return "unknown";
}

function conversionKey(payload: PostbackPayload) {
  if (payload.conversion_id) return payload.conversion_id;
  const stable = [payload.lead_id, payload.offer_id, payload.offer_name].join("|");
  return `anonymous:${createHash("sha256").update(stable).digest("hex").slice(0, 32)}`;
}

export async function processPampaduPostback(payload: PostbackPayload) {
  const leadPublicId = payload.lead_id;
  const rawPayload = safeJson(payload);
  const lead = leadPublicId ? await findLeadByPublicId(leadPublicId) : null;

  if (!lead) {
    await insertUnmatchedPostback(leadPublicId, rawPayload);
    return { matched: false as const };
  }

  const externalConversionId = conversionKey(payload);
  const status = normalizeConversionStatus(payload.status);
  const payoutNumber = payload.payout?.replace(",", ".");
  const payout = payoutNumber && Number.isFinite(Number(payoutNumber)) ? Number(payoutNumber) : undefined;
  await addLeadEvent(lead.id, "postback_received", rawPayload);
  const { conversion, previousStatus } = await upsertConversion({
    leadId: lead.id, externalConversionId, offerExternalId: payload.offer_id || null, offerName: payload.offer_name || null,
    status, payout, rawPayload,
  });
  if (previousStatus !== status) await addLeadEvent(lead.id, "conversion_status_changed", safeJson({ from: previousStatus, to: status }));
  return { matched: true as const, conversion };
}
