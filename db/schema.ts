import { index, integer, real, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const offers = sqliteTable("offers", {
  id: integer("id").primaryKey({ autoIncrement: true }), name: text("name").notNull(), slug: text("slug").notNull(),
  active: integer("active", { mode: "boolean" }).notNull().default(true), pampaduBaseUrl: text("pampadu_base_url"),
  redirectMode: text("redirect_mode").notNull().default("automatic"), incomeText: text("income_text"), minAge: integer("min_age").notNull().default(18),
  recentActivityExclusionDays: integer("recent_activity_exclusion_days").notNull().default(60), createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
}, (table) => [uniqueIndex("offers_slug_unique").on(table.slug)]);

export const leads = sqliteTable("leads", {
  id: integer("id").primaryKey({ autoIncrement: true }), publicId: text("public_id").notNull(), name: text("name").notNull(), phone: text("phone").notNull(),
  phoneHash: text("phone_hash").notNull(), city: text("city").notNull(), age: integer("age").notNull(), transport: text("transport").notNull(), device: text("device").notNull(),
  previousYandexActivity: text("previous_yandex_activity").notNull(), source: text("source").notNull().default("direct"), vacancyExternalId: text("vacancy_external_id"),
  utmSource: text("utm_source"), utmMedium: text("utm_medium"), utmCampaign: text("utm_campaign"), utmContent: text("utm_content"), utmTerm: text("utm_term"),
  qualified: integer("qualified", { mode: "boolean" }).notNull(), qualificationReason: text("qualification_reason"), offerId: integer("offer_id").notNull().references(() => offers.id),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(), updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
  redirectedAt: integer("redirected_at", { mode: "timestamp_ms" }), manualRedirectUrl: text("manual_redirect_url"),
}, (table) => [
  uniqueIndex("leads_public_id_unique").on(table.publicId), index("idx_leads_phone_hash_created_at").on(table.phoneHash, table.createdAt),
  index("idx_leads_created_at").on(table.createdAt), index("idx_leads_source").on(table.source), index("idx_leads_vacancy").on(table.vacancyExternalId),
]);

export const leadEvents = sqliteTable("lead_events", {
  id: integer("id").primaryKey({ autoIncrement: true }), leadId: integer("lead_id").notNull().references(() => leads.id, { onDelete: "cascade" }),
  type: text("type").notNull(), metadataJson: text("metadata_json"), createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
}, (table) => [index("idx_lead_events_lead_type").on(table.leadId, table.type), index("idx_lead_events_type_created").on(table.type, table.createdAt)]);

export const visitorEvents = sqliteTable("visitor_events", {
  id: integer("id").primaryKey({ autoIncrement: true }), sessionId: text("session_id").notNull(), type: text("type").notNull(), source: text("source").notNull().default("direct"),
  vacancyExternalId: text("vacancy_external_id"), city: text("city"), metadataJson: text("metadata_json"), createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
}, (table) => [uniqueIndex("visitor_events_session_type_unique").on(table.sessionId, table.type), index("idx_visitor_events_type_created").on(table.type, table.createdAt), index("idx_visitor_events_vacancy").on(table.vacancyExternalId)]);

export const conversions = sqliteTable("conversions", {
  id: integer("id").primaryKey({ autoIncrement: true }), leadId: integer("lead_id").notNull().references(() => leads.id, { onDelete: "cascade" }),
  externalConversionId: text("external_conversion_id").notNull(), offerExternalId: text("offer_external_id"), offerName: text("offer_name"), status: text("status").notNull().default("unknown"),
  payout: real("payout"), rawPayload: text("raw_payload").notNull(), createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(), updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
}, (table) => [uniqueIndex("conversions_lead_external_unique").on(table.leadId, table.externalConversionId), index("idx_conversions_status_created").on(table.status, table.createdAt)]);

export const unmatchedPostbacks = sqliteTable("unmatched_postbacks", {
  id: integer("id").primaryKey({ autoIncrement: true }), leadPublicId: text("lead_public_id"), rawPayload: text("raw_payload").notNull(), createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
});
