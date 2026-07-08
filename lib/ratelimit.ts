// ponytail: in-memory fixed-window limiter - per-instance only. Swap for
// Upstash/Redis if this ever runs on more than one instance.
const WINDOW_MS = 60_000;

const buckets = new Map<string, { count: number; windowStart: number }>();

/** Returns true if this call is within `limit` calls per minute for `key`. */
export function rateLimit(key: string, limit: number): boolean {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || now - bucket.windowStart >= WINDOW_MS) {
    // opportunistic cleanup so the map can't grow unbounded under IP churn
    if (buckets.size > 10_000) {
      for (const [k, v] of buckets) {
        if (now - v.windowStart >= WINDOW_MS) buckets.delete(k);
      }
    }
    buckets.set(key, { count: 1, windowStart: now });
    return limit >= 1;
  }
  bucket.count += 1;
  return bucket.count <= limit;
}
