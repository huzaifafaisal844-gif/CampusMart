// shortcut: in-memory fixed window, per server instance; move to Redis when running more than one instance.
const hits = new Map<string, { count: number; reset: number }>();
export function rateLimit(key: string, limit = 5, windowMs = 15 * 60_000, now = Date.now()) {
  const entry = hits.get(key);
  if (!entry || entry.reset < now) {
    hits.set(key, { count: 1, reset: now + windowMs });
    return { ok: true, retryAfter: 0 };
  }
  entry.count++;
  return entry.count > limit ? { ok: false, retryAfter: Math.ceil((entry.reset - now) / 1000) } : { ok: true, retryAfter: 0 };
}
export const resetRateLimit = (key: string) => hits.delete(key);
