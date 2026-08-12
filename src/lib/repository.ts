import { getD1 } from "../../db";

export type OfferRecord = {
  id: number; name: string; slug: string; active: boolean; pampaduBaseUrl: string | null;
  redirectMode: string; incomeText: string | null; minAge: number; recentActivityExclusionDays: number;
  createdAt: Date; updatedAt: Date;
};

export type ConversionRecord = {
  id: number; leadId: number; externalConversionId: string; offerExternalId: string | null;
  offerName: string | null; status: string; payout: number | null; rawPayload: string;
  createdAt: Date; updatedAt: Date;
};

export type LeadEventRecord = { id: number; leadId: number; type: string; metadataJson: string | null; createdAt: Date };

export type LeadRecord = {
  id: number; publicId: string; name: string; phone: string; phoneHash: string; city: string; age: number;
  transport: string; device: string; previousYandexActivity: string; source: string; vacancyExternalId: string | null;
  utmSource: string | null; utmMedium: string | null; utmCampaign: string | null; utmContent: string | null; utmTerm: string | null;
  qualified: boolean; qualificationReason: string | null; offerId: number; createdAt: Date; updatedAt: Date;
  redirectedAt: Date | null; manualRedirectUrl: string | null; offer: OfferRecord;
  events?: LeadEventRecord[]; conversions?: ConversionRecord[];
};

type RawOffer = {
  id: number; name: string; slug: string; active: number; pampadu_base_url: string | null; redirect_mode: string;
  income_text: string | null; min_age: number; recent_activity_exclusion_days: number; created_at: number; updated_at: number;
};
type RawLead = {
  id: number; public_id: string; name: string; phone: string; phone_hash: string; city: string; age: number; transport: string; device: string;
  previous_yandex_activity: string; source: string; vacancy_external_id: string | null; utm_source: string | null; utm_medium: string | null;
  utm_campaign: string | null; utm_content: string | null; utm_term: string | null; qualified: number; qualification_reason: string | null;
  offer_id: number; created_at: number; updated_at: number; redirected_at: number | null; manual_redirect_url: string | null;
};
type RawConversion = { id: number; lead_id: number; external_conversion_id: string; offer_external_id: string | null; offer_name: string | null; status: string; payout: number | null; raw_payload: string; created_at: number; updated_at: number };
type RawEvent = { id: number; lead_id: number; type: string; metadata_json: string | null; created_at: number };

const schemaStatements = [
  `CREATE TABLE IF NOT EXISTS offers (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, slug TEXT NOT NULL UNIQUE, active INTEGER NOT NULL DEFAULT 1, pampadu_base_url TEXT, redirect_mode TEXT NOT NULL DEFAULT 'automatic', income_text TEXT, min_age INTEGER NOT NULL DEFAULT 18, recent_activity_exclusion_days INTEGER NOT NULL DEFAULT 60, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS leads (id INTEGER PRIMARY KEY AUTOINCREMENT, public_id TEXT NOT NULL UNIQUE, name TEXT NOT NULL, phone TEXT NOT NULL, phone_hash TEXT NOT NULL, city TEXT NOT NULL, age INTEGER NOT NULL, transport TEXT NOT NULL, device TEXT NOT NULL, previous_yandex_activity TEXT NOT NULL, source TEXT NOT NULL DEFAULT 'direct', vacancy_external_id TEXT, utm_source TEXT, utm_medium TEXT, utm_campaign TEXT, utm_content TEXT, utm_term TEXT, qualified INTEGER NOT NULL, qualification_reason TEXT, offer_id INTEGER NOT NULL REFERENCES offers(id), created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, redirected_at INTEGER, manual_redirect_url TEXT)`,
  `CREATE TABLE IF NOT EXISTS lead_events (id INTEGER PRIMARY KEY AUTOINCREMENT, lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE, type TEXT NOT NULL, metadata_json TEXT, created_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS visitor_events (id INTEGER PRIMARY KEY AUTOINCREMENT, session_id TEXT NOT NULL, type TEXT NOT NULL, source TEXT NOT NULL DEFAULT 'direct', vacancy_external_id TEXT, city TEXT, metadata_json TEXT, created_at INTEGER NOT NULL, UNIQUE(session_id, type))`,
  `CREATE TABLE IF NOT EXISTS conversions (id INTEGER PRIMARY KEY AUTOINCREMENT, lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE, external_conversion_id TEXT NOT NULL, offer_external_id TEXT, offer_name TEXT, status TEXT NOT NULL DEFAULT 'unknown', payout REAL, raw_payload TEXT NOT NULL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, UNIQUE(lead_id, external_conversion_id))`,
  `CREATE TABLE IF NOT EXISTS unmatched_postbacks (id INTEGER PRIMARY KEY AUTOINCREMENT, lead_public_id TEXT, raw_payload TEXT NOT NULL, created_at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS idx_leads_phone_hash_created_at ON leads(phone_hash, created_at)`,
  `CREATE INDEX IF NOT EXISTS idx_leads_created_at ON leads(created_at)`,
  `CREATE INDEX IF NOT EXISTS idx_leads_source ON leads(source)`,
  `CREATE INDEX IF NOT EXISTS idx_leads_vacancy ON leads(vacancy_external_id)`,
  `CREATE INDEX IF NOT EXISTS idx_lead_events_lead_type ON lead_events(lead_id, type)`,
  `CREATE INDEX IF NOT EXISTS idx_lead_events_type_created ON lead_events(type, created_at)`,
  `CREATE INDEX IF NOT EXISTS idx_visitor_events_type_created ON visitor_events(type, created_at)`,
  `CREATE INDEX IF NOT EXISTS idx_visitor_events_vacancy ON visitor_events(vacancy_external_id)`,
  `CREATE INDEX IF NOT EXISTS idx_conversions_status_created ON conversions(status, created_at)`,
];

let ready: Promise<void> | null = null;
export async function ensureDatabase() {
  if (!ready) ready = initializeDatabase().catch((error) => { ready = null; throw error; });
  return ready;
}

async function initializeDatabase() {
  const db = getD1();
  await db.batch(schemaStatements.map((statement) => db.prepare(statement)));
  const now = Date.now();
  await db.prepare(`INSERT OR IGNORE INTO offers (name, slug, active, pampadu_base_url, redirect_mode, income_text, min_age, recent_activity_exclusion_days, created_at, updated_at) VALUES (?, 'courier-default', 1, ?, 'automatic', NULL, 18, 60, ?, ?)`)
    .bind("Курьер — тестовый оффер", process.env.DEFAULT_OFFER_PAMPADU_URL || null, now, now).run();
}

function offerFromRow(row: RawOffer): OfferRecord {
  return { id: row.id, name: row.name, slug: row.slug, active: Boolean(row.active), pampaduBaseUrl: row.pampadu_base_url, redirectMode: row.redirect_mode, incomeText: row.income_text, minAge: row.min_age, recentActivityExclusionDays: row.recent_activity_exclusion_days, createdAt: new Date(row.created_at), updatedAt: new Date(row.updated_at) };
}
function leadFromRow(row: RawLead, offer: OfferRecord): LeadRecord {
  return { id: row.id, publicId: row.public_id, name: row.name, phone: row.phone, phoneHash: row.phone_hash, city: row.city, age: row.age, transport: row.transport, device: row.device, previousYandexActivity: row.previous_yandex_activity, source: row.source, vacancyExternalId: row.vacancy_external_id, utmSource: row.utm_source, utmMedium: row.utm_medium, utmCampaign: row.utm_campaign, utmContent: row.utm_content, utmTerm: row.utm_term, qualified: Boolean(row.qualified), qualificationReason: row.qualification_reason, offerId: row.offer_id, createdAt: new Date(row.created_at), updatedAt: new Date(row.updated_at), redirectedAt: row.redirected_at ? new Date(row.redirected_at) : null, manualRedirectUrl: row.manual_redirect_url, offer };
}
function conversionFromRow(row: RawConversion): ConversionRecord {
  return { id: row.id, leadId: row.lead_id, externalConversionId: row.external_conversion_id, offerExternalId: row.offer_external_id, offerName: row.offer_name, status: row.status, payout: row.payout, rawPayload: row.raw_payload, createdAt: new Date(row.created_at), updatedAt: new Date(row.updated_at) };
}
function eventFromRow(row: RawEvent): LeadEventRecord {
  return { id: row.id, leadId: row.lead_id, type: row.type, metadataJson: row.metadata_json, createdAt: new Date(row.created_at) };
}

export async function getActiveOffer() {
  await ensureDatabase();
  const row = await getD1().prepare("SELECT * FROM offers WHERE active = 1 ORDER BY id ASC LIMIT 1").first<RawOffer>();
  return row ? offerFromRow(row) : null;
}

export async function listOffers() {
  await ensureDatabase();
  const result = await getD1().prepare("SELECT * FROM offers ORDER BY id ASC").all<RawOffer>();
  return result.results.map(offerFromRow);
}

export async function findLeadByPublicId(publicId: string) {
  await ensureDatabase();
  const row = await getD1().prepare("SELECT * FROM leads WHERE public_id = ? LIMIT 1").bind(publicId).first<RawLead>();
  if (!row) return null;
  const offerRow = await getD1().prepare("SELECT * FROM offers WHERE id = ?").bind(row.offer_id).first<RawOffer>();
  return offerRow ? leadFromRow(row, offerFromRow(offerRow)) : null;
}

export async function findRecentLeadByPhoneHash(hash: string, since: Date) {
  await ensureDatabase();
  const row = await getD1().prepare("SELECT * FROM leads WHERE phone_hash = ? AND created_at >= ? ORDER BY created_at DESC LIMIT 1").bind(hash, since.getTime()).first<RawLead>();
  if (!row) return null;
  const offerRow = await getD1().prepare("SELECT * FROM offers WHERE id = ?").bind(row.offer_id).first<RawOffer>();
  return offerRow ? leadFromRow(row, offerFromRow(offerRow)) : null;
}

export type NewLeadRecord = Omit<LeadRecord, "id" | "createdAt" | "updatedAt" | "redirectedAt" | "manualRedirectUrl" | "offer"> & { createdAt: Date };
export async function insertLead(input: NewLeadRecord, offer: OfferRecord) {
  await ensureDatabase();
  const timestamp = input.createdAt.getTime();
  await getD1().prepare(`INSERT INTO leads (public_id,name,phone,phone_hash,city,age,transport,device,previous_yandex_activity,source,vacancy_external_id,utm_source,utm_medium,utm_campaign,utm_content,utm_term,qualified,qualification_reason,offer_id,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
    .bind(input.publicId, input.name, input.phone, input.phoneHash, input.city, input.age, input.transport, input.device, input.previousYandexActivity, input.source, input.vacancyExternalId, input.utmSource, input.utmMedium, input.utmCampaign, input.utmContent, input.utmTerm, input.qualified ? 1 : 0, input.qualificationReason, input.offerId, timestamp, timestamp).run();
  const created = await findLeadByPublicId(input.publicId);
  if (!created) throw new Error("LEAD_INSERT_FAILED");
  return { ...created, offer };
}

export async function addLeadEvent(leadId: number, type: string, metadataJson: string | null = null, createdAt = new Date()) {
  await ensureDatabase();
  await getD1().prepare("INSERT INTO lead_events (lead_id,type,metadata_json,created_at) VALUES (?,?,?,?)").bind(leadId, type, metadataJson, createdAt.getTime()).run();
}

export async function addLeadEvents(events: Array<{ leadId: number; type: string; metadataJson?: string | null }>) {
  await ensureDatabase();
  const db = getD1(); const now = Date.now();
  await db.batch(events.map((event) => db.prepare("INSERT INTO lead_events (lead_id,type,metadata_json,created_at) VALUES (?,?,?,?)").bind(event.leadId, event.type, event.metadataJson || null, now)));
}

export async function upsertVisitorEvent(input: { sessionId: string; type: string; source: string; vacancyExternalId: string | null; city: string | null }) {
  await ensureDatabase(); const now = Date.now();
  await getD1().prepare(`INSERT INTO visitor_events (session_id,type,source,vacancy_external_id,city,created_at) VALUES (?,?,?,?,?,?) ON CONFLICT(session_id,type) DO UPDATE SET source=excluded.source,vacancy_external_id=excluded.vacancy_external_id,city=excluded.city`)
    .bind(input.sessionId, input.type, input.source, input.vacancyExternalId, input.city, now).run();
}

export async function recordRedirect(leadId: number) {
  await ensureDatabase(); const db = getD1(); const now = Date.now();
  await db.batch([
    db.prepare("INSERT INTO lead_events (lead_id,type,metadata_json,created_at) VALUES (?, 'redirect_click', NULL, ?)").bind(leadId, now),
    db.prepare("UPDATE leads SET redirected_at = COALESCE(redirected_at, ?), updated_at = ? WHERE id = ?").bind(now, now, leadId),
  ]);
}

export async function insertUnmatchedPostback(leadPublicId: string | undefined, rawPayload: string) {
  await ensureDatabase();
  await getD1().prepare("INSERT INTO unmatched_postbacks (lead_public_id,raw_payload,created_at) VALUES (?,?,?)").bind(leadPublicId || null, rawPayload, Date.now()).run();
}

export async function upsertConversion(input: { leadId: number; externalConversionId: string; offerExternalId: string | null; offerName: string | null; status: string; payout?: number; rawPayload: string }) {
  await ensureDatabase(); const db = getD1();
  const existingRow = await db.prepare("SELECT * FROM conversions WHERE lead_id = ? AND external_conversion_id = ?").bind(input.leadId, input.externalConversionId).first<RawConversion>();
  const now = Date.now();
  if (existingRow) {
    await db.prepare(`UPDATE conversions SET offer_external_id=COALESCE(?,offer_external_id),offer_name=COALESCE(?,offer_name),status=?,payout=COALESCE(?,payout),raw_payload=?,updated_at=? WHERE id=?`)
      .bind(input.offerExternalId, input.offerName, input.status, input.payout ?? null, input.rawPayload, now, existingRow.id).run();
  } else {
    await db.prepare(`INSERT INTO conversions (lead_id,external_conversion_id,offer_external_id,offer_name,status,payout,raw_payload,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?)`)
      .bind(input.leadId, input.externalConversionId, input.offerExternalId, input.offerName, input.status, input.payout ?? null, input.rawPayload, now, now).run();
  }
  const row = await db.prepare("SELECT * FROM conversions WHERE lead_id = ? AND external_conversion_id = ?").bind(input.leadId, input.externalConversionId).first<RawConversion>();
  if (!row) throw new Error("CONVERSION_UPSERT_FAILED");
  return { conversion: conversionFromRow(row), previousStatus: existingRow?.status || null };
}

export async function createOffer(input: Omit<OfferRecord, "id" | "createdAt" | "updatedAt">) {
  await ensureDatabase(); const now = Date.now();
  const result = await getD1().prepare(`INSERT INTO offers (name,slug,active,pampadu_base_url,redirect_mode,income_text,min_age,recent_activity_exclusion_days,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?)`)
    .bind(input.name, input.slug, input.active ? 1 : 0, input.pampaduBaseUrl, input.redirectMode, input.incomeText, input.minAge, input.recentActivityExclusionDays, now, now).run();
  return Number(result.meta.last_row_id);
}

export async function updateOffer(id: number, input: Omit<OfferRecord, "id" | "createdAt" | "updatedAt">) {
  await ensureDatabase();
  await getD1().prepare(`UPDATE offers SET name=?,slug=?,active=?,pampadu_base_url=?,redirect_mode=?,income_text=?,min_age=?,recent_activity_exclusion_days=?,updated_at=? WHERE id=?`)
    .bind(input.name, input.slug, input.active ? 1 : 0, input.pampaduBaseUrl, input.redirectMode, input.incomeText, input.minAge, input.recentActivityExclusionDays, Date.now(), id).run();
}

export async function countLeadsForOffer(offerId: number) {
  await ensureDatabase(); const row = await getD1().prepare("SELECT COUNT(*) AS count FROM leads WHERE offer_id = ?").bind(offerId).first<{ count: number }>();
  return Number(row?.count || 0);
}
export async function deleteOffer(id: number) { await ensureDatabase(); await getD1().prepare("DELETE FROM offers WHERE id = ?").bind(id).run(); }
export async function updateManualRedirect(publicId: string, url: string | null) { await ensureDatabase(); await getD1().prepare("UPDATE leads SET manual_redirect_url=?,updated_at=? WHERE public_id=?").bind(url, Date.now(), publicId).run(); }

export async function getLeadDetail(publicId: string) {
  const lead = await findLeadByPublicId(publicId); if (!lead) return null; const db = getD1();
  const [eventsResult, conversionResult] = await Promise.all([
    db.prepare("SELECT * FROM lead_events WHERE lead_id = ? ORDER BY created_at DESC").bind(lead.id).all<RawEvent>(),
    db.prepare("SELECT * FROM conversions WHERE lead_id = ? ORDER BY updated_at DESC").bind(lead.id).all<RawConversion>(),
  ]);
  return { ...lead, events: eventsResult.results.map(eventFromRow), conversions: conversionResult.results.map(conversionFromRow) };
}

export type AdminFilters = { q: string; phoneSearchHash?: string; city: string; source: string; vacancy: string; qualified: string; conversionStatus: string };
export async function getAdminSnapshot(from: Date, to: Date, filters: AdminFilters) {
  await ensureDatabase(); const db = getD1(); const fromMs = from.getTime(); const toMs = to.getTime();
  const [visitsRow, leadsRow, qualifiedRow, redirectsRow, conversionsRow, approvedRow, revenueRow, allLeadRows, allConversions, visitorRows] = await Promise.all([
    db.prepare("SELECT COUNT(*) AS count FROM visitor_events WHERE type='form_view' AND created_at BETWEEN ? AND ?").bind(fromMs, toMs).first<{count:number}>(),
    db.prepare("SELECT COUNT(*) AS count FROM leads WHERE created_at BETWEEN ? AND ?").bind(fromMs, toMs).first<{count:number}>(),
    db.prepare("SELECT COUNT(*) AS count FROM leads WHERE qualified=1 AND created_at BETWEEN ? AND ?").bind(fromMs, toMs).first<{count:number}>(),
    db.prepare("SELECT COUNT(*) AS count FROM leads WHERE redirected_at IS NOT NULL AND created_at BETWEEN ? AND ?").bind(fromMs, toMs).first<{count:number}>(),
    db.prepare("SELECT COUNT(*) AS count FROM conversions WHERE created_at BETWEEN ? AND ?").bind(fromMs, toMs).first<{count:number}>(),
    db.prepare("SELECT COUNT(*) AS count FROM conversions WHERE status='approved' AND created_at BETWEEN ? AND ?").bind(fromMs, toMs).first<{count:number}>(),
    db.prepare("SELECT COALESCE(SUM(payout),0) AS total FROM conversions WHERE status='approved' AND created_at BETWEEN ? AND ?").bind(fromMs, toMs).first<{total:number}>(),
    db.prepare("SELECT * FROM leads WHERE created_at BETWEEN ? AND ? ORDER BY created_at DESC").bind(fromMs, toMs).all<RawLead>(),
    db.prepare("SELECT * FROM conversions WHERE created_at BETWEEN ? AND ? ORDER BY updated_at DESC").bind(fromMs, toMs).all<RawConversion>(),
    db.prepare("SELECT vacancy_external_id,source FROM visitor_events WHERE type='form_view' AND created_at BETWEEN ? AND ?").bind(fromMs, toMs).all<{vacancy_external_id:string|null;source:string}>(),
  ]);
  const offerRows = await db.prepare("SELECT * FROM offers").all<RawOffer>();
  const offerMap = new Map(offerRows.results.map((row) => [row.id, offerFromRow(row)]));
  const conversions = allConversions.results.map(conversionFromRow);
  const allPeriodLeads = allLeadRows.results.map((row) => ({ ...leadFromRow(row, offerMap.get(row.offer_id)!), conversions: conversions.filter((item) => item.leadId === row.id) }));
  const filtered = allPeriodLeads.filter((lead) => {
    const queryMatch = !filters.q || lead.name.toLowerCase().includes(filters.q.toLowerCase()) || lead.publicId.includes(filters.q) || (filters.phoneSearchHash && lead.phoneHash === filters.phoneSearchHash);
    return queryMatch && (!filters.city || lead.city === filters.city) && (!filters.source || lead.source === filters.source) && (!filters.vacancy || lead.vacancyExternalId === filters.vacancy) && (!filters.qualified || lead.qualified === (filters.qualified === "true")) && (!filters.conversionStatus || lead.conversions.some((item) => item.status === filters.conversionStatus));
  }).slice(0, 200);
  return {
    visits: Number(visitsRow?.count || 0), leadsCount: Number(leadsRow?.count || 0), qualifiedCount: Number(qualifiedRow?.count || 0), redirectedCount: Number(redirectsRow?.count || 0),
    conversionsCount: Number(conversionsRow?.count || 0), approvedCount: Number(approvedRow?.count || 0), revenue: Number(revenueRow?.total || 0),
    leads: filtered, allPeriodLeads, visitorRows: visitorRows.results.map((row) => ({ vacancyExternalId: row.vacancy_external_id, source: row.source })),
  };
}
