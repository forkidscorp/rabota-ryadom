import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { processPampaduPostback, type PostbackPayload } from "@/services/postback-service";

function authorized(payload: PostbackPayload, request: NextRequest) {
  const provided = payload.secret || request.headers.get("x-postback-secret") || "";
  const expected = process.env.PAMPADU_POSTBACK_SECRET || "";
  const left = Buffer.from(provided);
  const right = Buffer.from(expected);
  return Boolean(expected) && left.length === right.length && timingSafeEqual(left, right);
}

async function payloadFromRequest(request: NextRequest): Promise<PostbackPayload> {
  const values: PostbackPayload = Object.fromEntries(new URL(request.url).searchParams.entries());
  if (request.method === "GET") return values;
  const contentType = request.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    const body = await request.json().catch(() => ({}));
    for (const [key, value] of Object.entries(body as Record<string, unknown>)) {
      if (value !== undefined && value !== null) values[key] = String(value);
    }
  } else {
    const form = await request.formData().catch(() => null);
    form?.forEach((value, key) => { values[key] = String(value); });
  }
  return values;
}

async function handle(request: NextRequest) {
  const payload = await payloadFromRequest(request);
  if (!authorized(payload, request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const safePayload = { ...payload };
  delete safePayload.secret;
  const result = await processPampaduPostback(safePayload);
  if (!result.matched) return NextResponse.json({ ok: false, error: "Lead not found" }, { status: 404 });
  return NextResponse.json({ ok: true, status: result.conversion.status });
}

export const GET = handle;
export const POST = handle;
