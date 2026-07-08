import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

const MAX_REQUESTS = 20;
const WINDOW = "1 h";

let upstashLimiter: Ratelimit | null = null;

if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
  upstashLimiter = new Ratelimit({
    redis: new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL,
      token: process.env.UPSTASH_REDIS_REST_TOKEN,
    }),
    limiter: Ratelimit.slidingWindow(MAX_REQUESTS, WINDOW),
    analytics: false,
    prefix: "linkmask:ratelimit",
  });
}

// --- In-memory fallback (dev only) ---
// NOTE: resets on server restart and is NOT shared across multiple server
// instances. Fine for local development; use Upstash in production.
const memoryStore = new Map<string, { count: number; resetAt: number }>();
const HOUR_MS = 60 * 60 * 1000;

function checkMemoryLimit(key: string): { success: boolean } {
  const now = Date.now();
  const entry = memoryStore.get(key);

  if (!entry || now > entry.resetAt) {
    memoryStore.set(key, { count: 1, resetAt: now + HOUR_MS });
    return { success: true };
  }

  if (entry.count >= MAX_REQUESTS) {
    return { success: false };
  }

  entry.count += 1;
  return { success: true };
}

export async function checkRateLimit(userId: string): Promise<{ success: boolean }> {
  if (upstashLimiter) {
    const { success } = await upstashLimiter.limit(userId);
    return { success };
  }
  return checkMemoryLimit(userId);
}
