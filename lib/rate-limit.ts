import { NextResponse } from 'next/server';

interface RateLimitBucket {
  timestamps: number[];
}

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
  retryAfterSec: number;
}

const globalForRateLimit = globalThis as unknown as {
  __talkstockRateLimits?: Map<string, RateLimitBucket>;
  __talkstockLastPrune?: number;
};

const buckets = globalForRateLimit.__talkstockRateLimits ?? new Map<string, RateLimitBucket>();
globalForRateLimit.__talkstockRateLimits = buckets;

const PRUNE_INTERVAL_MS = 60_000;
const MAX_BUCKETS = 10_000;

function pruneExpiredBuckets(now: number, maxWindowMs: number) {
  const lastPrune = globalForRateLimit.__talkstockLastPrune ?? 0;
  if (now - lastPrune < PRUNE_INTERVAL_MS && buckets.size < MAX_BUCKETS) return;
  globalForRateLimit.__talkstockLastPrune = now;

  for (const [key, bucket] of buckets.entries()) {
    const active = bucket.timestamps.filter((ts) => now - ts < maxWindowMs);
    if (active.length === 0) {
      buckets.delete(key);
    } else {
      bucket.timestamps = active;
    }
  }
}

/**
 * Eviction-safe in-memory sliding-window limiter.
 * Never evicts active unexpired buckets (prevents lockout-reset attacks under IP churn).
 * If capacity is exhausted by active entries, fails closed with 429 for unseen keys.
 */
export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now();
  pruneExpiredBuckets(now, Math.max(windowMs, 15 * 60_000));

  const existing = buckets.get(key);
  if (!existing && buckets.size >= MAX_BUCKETS) {
    // Fail closed rather than wiping an existing victim's brute-force lockout bucket
    return {
      allowed: false,
      limit,
      remaining: 0,
      resetAt: now + 30_000,
      retryAfterSec: 30,
    };
  }

  const bucket = existing ?? { timestamps: [] };
  const active = bucket.timestamps.filter((ts) => now - ts < windowMs);

  if (active.length >= limit) {
    const oldest = active[0] ?? now;
    const resetAt = oldest + windowMs;
    const retryAfterSec = Math.max(1, Math.ceil((resetAt - now) / 1000));
    bucket.timestamps = active;
    buckets.set(key, bucket);
    return {
      allowed: false,
      limit,
      remaining: 0,
      resetAt,
      retryAfterSec,
    };
  }

  active.push(now);
  bucket.timestamps = active;
  buckets.set(key, bucket);

  return {
    allowed: true,
    limit,
    remaining: Math.max(0, limit - active.length),
    resetAt: active[0] + windowMs,
    retryAfterSec: 0,
  };
}

/**
 * Multi-instance distributed rate limiter using Upstash Redis REST pipeline when configured,
 * falling back cleanly to the eviction-safe in-memory limiter for local/single-instance runs.
 */
export async function checkRateLimitAsync(
  key: string,
  limit: number,
  windowMs: number
): Promise<RateLimitResult> {
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!redisUrl || !redisToken) {
    return checkRateLimit(key, limit, windowMs);
  }

  const windowSec = Math.max(1, Math.ceil(windowMs / 1000));
  const windowBucket = Math.floor(Date.now() / windowMs);
  const redisKey = `rl:${key}:${windowBucket}`;

  try {
    const res = await fetch(`${redisUrl.replace(/\/$/, '')}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${redisToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify([
        ['INCR', redisKey],
        ['EXPIRE', redisKey, windowSec, 'NX'],
      ]),
      cache: 'no-store',
      signal: AbortSignal.timeout(1500),
    });

    if (!res.ok) {
      console.warn('[rate-limit] Upstash Redis returned non-OK status; using local limiter fallback.');
      return checkRateLimit(key, limit, windowMs);
    }

    const payload = (await res.json()) as Array<{ result?: number }>;
    const count = Number(payload?.[0]?.result ?? 0);
    const resetAt = (windowBucket + 1) * windowMs;
    const retryAfterSec = Math.max(1, Math.ceil((resetAt - Date.now()) / 1000));

    return {
      allowed: count <= limit,
      limit,
      remaining: Math.max(0, limit - count),
      resetAt,
      retryAfterSec: count <= limit ? 0 : retryAfterSec,
    };
  } catch {
    console.warn('[rate-limit] Upstash Redis unreachable; using local limiter fallback.');
    return checkRateLimit(key, limit, windowMs);
  }
}

export function rateLimitResponse(result: RateLimitResult) {
  return NextResponse.json(
    {
      success: false,
      error: 'Too many requests. Please wait and try again.',
    },
    {
      status: 429,
      headers: {
        'Retry-After': String(result.retryAfterSec),
        'X-RateLimit-Limit': String(result.limit),
        'X-RateLimit-Remaining': String(result.remaining),
        'X-RateLimit-Reset': String(Math.ceil(result.resetAt / 1000)),
      },
    }
  );
}
