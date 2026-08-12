import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { offerSchema } from "@/lib/offer-validation";
import { createOffer } from "@/lib/repository";
import { hasValidOrigin } from "@/lib/request-security";

export async function POST(request: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasValidOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  const parsed = offerSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Проверьте поля" }, { status: 400 });
  try {
    const id = await createOffer({ ...parsed.data, pampaduBaseUrl: parsed.data.pampaduBaseUrl || null, incomeText: parsed.data.incomeText || null });
    return NextResponse.json({ id });
  } catch {
    return NextResponse.json({ error: "Не удалось создать оффер. Проверьте уникальность slug." }, { status: 409 });
  }
}
