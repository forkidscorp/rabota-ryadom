import { NextRequest, NextResponse } from "next/server";
import { findLeadByPublicId } from "@/lib/repository";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ publicId: string }> },
) {
  const { publicId } = await params;
  const lead = await findLeadByPublicId(publicId);
  if (!lead) return NextResponse.json({ error: "Lead not found" }, { status: 404 });
  return NextResponse.json({
    qualified: lead.qualified,
    ready: Boolean(lead.qualified && lead.offer.active && (lead.offer.redirectMode === "automatic" || lead.manualRedirectUrl)),
  });
}
