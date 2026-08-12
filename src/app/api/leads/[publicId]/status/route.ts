import { NextRequest, NextResponse } from "next/server";
import { findLeadByPublicId } from "@/lib/repository";
import { hasValidOrigin, publicCorsHeaders } from "@/lib/request-security";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ publicId: string }> },
) {
  if (!hasValidOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  const cors = publicCorsHeaders(request);
  const { publicId } = await params;
  const lead = await findLeadByPublicId(publicId);
  if (!lead) return NextResponse.json({ error: "Lead not found" }, { status: 404, headers: cors });
  return NextResponse.json({
    qualified: lead.qualified,
    ready: Boolean(lead.qualified && lead.offer.active && (lead.offer.redirectMode === "automatic" || lead.manualRedirectUrl)),
  }, { headers: cors });
}

export async function OPTIONS(request: NextRequest) {
  if (!hasValidOrigin(request)) return new NextResponse(null, { status: 403 });
  return new NextResponse(null, { status: 204, headers: publicCorsHeaders(request) });
}
