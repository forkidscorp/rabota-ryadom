type Entry = { count: number; resetAt: number };

const globalRateLimits = globalThis as unknown as { leadRateLimits?: Map<string, Entry> };
const buckets = globalRateLimits.leadRateLimits ?? new Map<string, Entry>();
globalRateLimits.leadRateLimits = buckets;

export function rateLimit(key: string, limit = 10, windowMs = 10 * 60 * 1000) {
  const now = Date.now();
  const current = buckets.get(key);
  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1 };
  }
  if (current.count >= limit) return { allowed: false, remaining: 0 };
  current.count += 1;
  return { allowed: true, remaining: limit - current.count };
}
