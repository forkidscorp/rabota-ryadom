import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE, adminCookieOptions, makeAdminSession } from "@/lib/auth";
import { hasValidOrigin } from "@/lib/request-security";
import { rateLimit, } from "@/lib/rate-limit";
import { requestIp } from "@/lib/request-security";

function equal(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export async function POST(request: NextRequest) {
  if (!hasValidOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  if (!rateLimit(`admin-login:${requestIp(request)}`, 10, 15 * 60 * 1000).allowed) {
    return NextResponse.json({ error: "Слишком много попыток" }, { status: 429 });
  }
  const body = await request.json().catch(() => null) as { password?: string } | null;
  const configured = process.env.ADMIN_PASSWORD || "";
  if (!configured || !body?.password || !equal(configured, body.password)) {
    return NextResponse.json({ error: "Неверный пароль" }, { status: 401 });
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_COOKIE, makeAdminSession(), adminCookieOptions);
  return response;
}
