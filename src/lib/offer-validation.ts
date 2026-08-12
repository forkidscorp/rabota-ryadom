import { z } from "zod";

function isHttpUrl(value?: string | null) {
  if (!value) return true;
  try { return ["http:", "https:"].includes(new URL(value).protocol); } catch { return false; }
}

export const offerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/),
  active: z.boolean(),
  pampaduBaseUrl: z.string().trim().max(2000).nullable().optional().refine(isHttpUrl, "Некорректный URL"),
  redirectMode: z.enum(["automatic", "manual"]),
  incomeText: z.string().trim().max(120).nullable().optional(),
  minAge: z.coerce.number().int().min(16).max(80),
  recentActivityExclusionDays: z.coerce.number().int().min(0).max(365),
});
