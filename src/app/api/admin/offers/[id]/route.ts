import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { offerSchema } from "@/lib/offer-validation";
import { countLeadsForOffer, deleteOffer, updateOffer } from "@/lib/repository";
import { hasValidOrigin } from "@/lib/request-security";

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasValidOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  const { id } = await params;
  const parsed = offerSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Проверьте поля" }, { status: 400 });
  try {
    await updateOffer(Number(id), { ...parsed.data, pampaduBaseUrl: parsed.data.pampaduBaseUrl || null, incomeText: parsed.data.incomeText || null });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Не удалось сохранить оффер" }, { status: 409 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasValidOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  const { id } = await params;
  const leadCount = await countLeadsForOffer(Number(id));
  if (leadCount) return NextResponse.json({ error: "Оффер с лидами нельзя удалить — выключите его" }, { status: 409 });
  await deleteOffer(Number(id));
  return NextResponse.json({ ok: true });
}
