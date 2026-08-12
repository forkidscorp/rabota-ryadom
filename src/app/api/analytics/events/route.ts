import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { upsertVisitorEvent } from "@/lib/repository";
import { hasValidOrigin, publicCorsHeaders } from "@/lib/request-security";

const schema = z.object({
  sessionId: z.string().uuid(),
  type: z.enum(["form_view", "form_start", "step_1_completed"]),
  source: z.string().trim().max(80).optional().default("direct"),
  vacancyExternalId: z.string().trim().max(160).nullable().optional(),
  city: z.string().trim().max(100).nullable().optional(),
});

export async function POST(request: NextRequest) {
  if (!hasValidOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  const cors = publicCorsHeaders(request);
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid event" }, { status: 400, headers: cors });
  await upsertVisitorEvent({
    sessionId: parsed.data.sessionId, type: parsed.data.type, source: parsed.data.source || "direct",
    vacancyExternalId: parsed.data.vacancyExternalId || null, city: parsed.data.city || null,
  });
  return NextResponse.json({ ok: true }, { headers: cors });
}

export async function OPTIONS(request: NextRequest) {
  if (!hasValidOrigin(request)) return new NextResponse(null, { status: 403 });
  return new NextResponse(null, { status: 204, headers: publicCorsHeaders(request) });
}
