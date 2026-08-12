import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";

export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}

export function parseDateRange(fromValue?: string, toValue?: string) {
  const now = new Date();
  const fallback = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const from = fromValue && !Number.isNaN(Date.parse(fromValue)) ? new Date(`${fromValue}T00:00:00`) : fallback;
  const to = toValue && !Number.isNaN(Date.parse(toValue)) ? new Date(`${toValue}T23:59:59.999`) : now;
  return { from, to };
}

export function dateInputValue(date: Date) {
  return date.toISOString().slice(0, 10);
}
