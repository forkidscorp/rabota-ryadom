import { NextRequest, NextResponse } from "next/server";
import { hasValidOrigin, publicCorsHeaders } from "@/lib/request-security";

export async function GET(request: NextRequest) {
  if (!hasValidOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  return NextResponse.json({
    legal: {
      name: process.env.LEGAL_NAME || "",
      inn: process.env.LEGAL_INN || "",
      email: process.env.LEGAL_EMAIL || "",
      phone: process.env.LEGAL_PHONE || "",
    },
  }, { headers: publicCorsHeaders(request) });
}

export async function OPTIONS(request: NextRequest) {
  if (!hasValidOrigin(request)) return new NextResponse(null, { status: 403 });
  return new NextResponse(null, { status: 204, headers: publicCorsHeaders(request) });
}
