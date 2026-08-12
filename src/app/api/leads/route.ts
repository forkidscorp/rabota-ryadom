import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { hasValidOrigin, publicCorsHeaders, requestIp } from "@/lib/request-security";
import { rateLimit } from "@/lib/rate-limit";
import { createOrGetLead, leadInputSchema } from "@/services/lead-service";

export async function POST(request: NextRequest) {
  if (!hasValidOrigin(request)) return NextResponse.json({ error: "Запрос отклонён" }, { status: 403 });
  const cors = publicCorsHeaders(request);
  const limit = rateLimit(`lead:${requestIp(request)}`);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Слишком много попыток. Подождите несколько минут и попробуйте снова." },
      { status: 429, headers: { "Retry-After": "600", ...cors } },
    );
  }

  try {
    const body = await request.json();
    const input = leadInputSchema.parse(body);
    if (input.website) return NextResponse.json({ ok: true }, { status: 202 });
    const { lead, duplicate } = await createOrGetLead(input);
    return NextResponse.json({
      publicId: lead.publicId,
      qualified: lead.qualified,
      qualificationReason: lead.qualificationReason,
      redirectMode: lead.offer.redirectMode,
      duplicate,
    }, { headers: cors });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json({ error: "Проверьте заполнение полей", details: error.issues }, { status: 400, headers: cors });
    }
    if (error instanceof Error && error.message === "INVALID_PHONE") {
      return NextResponse.json({ error: "Введите корректный телефон" }, { status: 400, headers: cors });
    }
    if (error instanceof Error && error.message === "NO_ACTIVE_OFFER") {
      return NextResponse.json({ error: "Этот вариант временно недоступен" }, { status: 503, headers: cors });
    }
    console.error("Lead submission failed without PII", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "Не удалось сохранить анкету. Попробуйте ещё раз." }, { status: 500, headers: cors });
  }
}

export async function OPTIONS(request: NextRequest) {
  if (!hasValidOrigin(request)) return new NextResponse(null, { status: 403 });
  return new NextResponse(null, { status: 204, headers: publicCorsHeaders(request) });
}
