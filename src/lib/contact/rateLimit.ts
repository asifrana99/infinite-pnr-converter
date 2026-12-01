/**
 * Fixed-window rate limiter kept in server memory. Good enough for a low-traffic form; on serverless
 * hosting each instance has its own memory, so use a shared store (e.g. Upstash Redis) if abuse appears.
 */
export function createRateLimiter(limit: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  return {
    /** Records a hit; returns false when the key is over the limit. */
    allow(key: string, now = Date.now()): boolean {
      const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
      if (recent.length >= limit) {
        hits.set(key, recent);
        return false;
      }
      recent.push(now);
      hits.set(key, recent);
      if (hits.size > 10_000) for (const k of [...hits.keys()].slice(0, 5_000)) hits.delete(k); // bound memory
      return true;
    },
  };
}
