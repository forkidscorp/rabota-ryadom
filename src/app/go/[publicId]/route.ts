import { NextRequest, NextResponse } from "next/server";
import { findLeadByPublicId, recordRedirect } from "@/lib/repository";
import { buildPampaduUrl } from "@/services/pampadu-url-service";

function messagePage(title: string, message: string, status = 400) {
  const html = `<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><style>body{margin:0;background:#f7f5ef;color:#17231f;font:16px Arial,sans-serif;display:grid;place-items:center;min-height:100vh;padding:20px;box-sizing:border-box}.c{max-width:520px;background:#fff;border-radius:28px;padding:34px;text-align:center;box-shadow:0 20px 60px rgba(23,48,39,.09)}h1{font-size:28px;margin:0 0 14px}p{color:#65716b;line-height:1.6}a{display:block;background:#176b52;color:white;text-decoration:none;padding:16px;border-radius:16px;font-weight:700;margin-top:24px}</style><div class="c"><h1>${title}</h1><p>${message}</p><a href="/apply">Заполнить анкету</a></div></html>`;
  return new NextResponse(html, { status, headers: { "content-type": "text/html; charset=utf-8" } });
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ publicId: string }> },
) {
  const { publicId } = await params;
  const lead = await findLeadByPublicId(publicId);
  if (!lead) return messagePage("Ссылка устарела или недействительна", "Вернитесь к анкете.", 404);
  if (!lead.qualified) return messagePage("Переход недоступен", "Для этой анкеты переход к партнёру не предусмотрен.", 403);
  if (!lead.offer.active) return messagePage("Этот вариант временно недоступен", "Мы сохранили вашу заявку.", 409);

  const target = lead.offer.redirectMode === "manual" ? lead.manualRedirectUrl : lead.offer.pampaduBaseUrl;
  if (!target) return messagePage("Регистрация готовится", "Мы сохранили вашу заявку. Ссылка для продолжения пока не настроена.", 409);

  let redirectUrl: string;
  try {
    redirectUrl = buildPampaduUrl(target, lead);
  } catch {
    return messagePage("Регистрация временно недоступна", "Мы уже сохранили вашу заявку. Попробуйте немного позже.", 503);
  }

  await recordRedirect(lead.id);

  return NextResponse.redirect(redirectUrl, 302);
}
