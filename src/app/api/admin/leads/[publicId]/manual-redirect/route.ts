import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isAdmin } from "@/lib/auth";
import { findLeadByPublicId, updateManualRedirect } from "@/lib/repository";
import { hasValidOrigin } from "@/lib/request-security";

function isHttpUrl(value: string) {
  if (!value) return true;
  try { return ["http:", "https:"].includes(new URL(value).protocol); } catch { return false; }
}
const schema = z.object({ manualRedirectUrl: z.string().trim().max(2000).refine(isHttpUrl, "Некорректный URL") });

export async function PUT(request: NextRequest, { params }: { params: Promise<{ publicId: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasValidOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Некорректный URL" }, { status: 400 });
  const { publicId } = await params;
  const lead = await findLeadByPublicId(publicId);
  if (!lead) return NextResponse.json({ error: "Lead not found" }, { status: 404 });
  if (lead.offer.redirectMode !== "manual") return NextResponse.json({ error: "Оффер не в manual mode" }, { status: 409 });
  await updateManualRedirect(publicId, parsed.data.manualRedirectUrl || null);
  return NextResponse.json({ ok: true });
}
