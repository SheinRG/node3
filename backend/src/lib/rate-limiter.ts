/**
 * Small in-memory sliding-window rate limiter.
 *
 * For every key (a user id) we remember the timestamps of recent hits. A new
 * hit is allowed when fewer than `limit` hits happened in the last `windowMs`.
 * State lives in this process only: it resets on restart and is not shared
 * between server instances, which is fine for a single small server.
 */

export type RateLimitResult =
  | { allowed: true; remaining: number }
  | { allowed: false; retryAfterSeconds: number };

export interface RateLimiterOptions {
  limit: number;
  windowMs: number;
  /** Injectable clock so tests can move time forward. */
  now?: () => number;
}

export interface RateLimiter {
  /** Records a hit for `key` if allowed. Rejected hits are not recorded. */
  consume(key: string): RateLimitResult;
}

/** Above this many tracked keys we sweep out keys with no recent hits. */
const SWEEP_THRESHOLD = 1000;

export function createRateLimiter({
  limit,
  windowMs,
  now = Date.now,
}: RateLimiterOptions): RateLimiter {
  const hits = new Map<string, number[]>();

  function recentHits(key: string, currentTime: number): number[] {
    const windowStart = currentTime - windowMs;
    const recent = (hits.get(key) ?? []).filter((time) => time > windowStart);
    if (recent.length > 0) hits.set(key, recent);
    else hits.delete(key);
    return recent;
  }

  function sweep(currentTime: number) {
    for (const key of [...hits.keys()]) recentHits(key, currentTime);
  }

  return {
    consume(key) {
      const currentTime = now();
      if (hits.size > SWEEP_THRESHOLD) sweep(currentTime);

      const recent = recentHits(key, currentTime);
      if (recent.length >= limit) {
        // The oldest hit in the window is the first one to expire.
        const oldest = recent[0] ?? currentTime;
        const waitMs = oldest + windowMs - currentTime;
        return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil(waitMs / 1000)) };
      }

      hits.set(key, [...recent, currentTime]);
      return { allowed: true, remaining: limit - recent.length - 1 };
    },
  };
}
