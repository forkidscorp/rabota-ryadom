import { NextRequest, NextResponse } from "next/server";
import { findLeadByPublicId, recordRedirect } from "@/lib/repository";
import { hasValidOrigin, publicCorsHeaders } from "@/lib/request-security";
import { buildPampaduUrl } from "@/services/pampadu-url-service";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ publicId: string }> },
) {
  if (!hasValidOrigin(request)) return NextResponse.json({ error: "Запрос отклонён" }, { status: 403 });
  const cors = publicCorsHeaders(request);
  const { publicId } = await params;
  const lead = await findLeadByPublicId(publicId);
  if (!lead) return NextResponse.json({ error: "Ссылка устарела или недействительна" }, { status: 404, headers: cors });
  if (!lead.qualified) return NextResponse.json({ error: "Переход недоступен" }, { status: 403, headers: cors });
  if (!lead.offer.active) return NextResponse.json({ error: "Этот вариант временно недоступен" }, { status: 409, headers: cors });

  const target = lead.offer.redirectMode === "manual" ? lead.manualRedirectUrl : lead.offer.pampaduBaseUrl;
  if (!target) return NextResponse.json({ error: "Регистрация готовится" }, { status: 409, headers: cors });

  try {
    const url = buildPampaduUrl(target, lead);
    await recordRedirect(lead.id);
    return NextResponse.json({ url }, { headers: cors });
  } catch {
    return NextResponse.json({ error: "Регистрация временно недоступна" }, { status: 503, headers: cors });
  }
}

export async function OPTIONS(request: NextRequest) {
  if (!hasValidOrigin(request)) return new NextResponse(null, { status: 403 });
  return new NextResponse(null, { status: 204, headers: publicCorsHeaders(request) });
}
