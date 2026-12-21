import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { UserRole } from '@prisma/client';
import { db } from '@/lib/db';

export const SESSION_COOKIE_NAME = 'talkstock_session';
// Reduced from 7 days to 24 hours to shrink stolen-cookie exposure window
export const SESSION_TTL_MS = 1000 * 60 * 60 * 24;
export const MAX_SESSIONS_PER_USER = 10;

// Tuned OWASP-grade scrypt parameters (32 MiB RAM, N=32768, r=8, p=1)
const SCRYPT_N = 32768;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const SCRYPT_MAXMEM = 64 * 1024 * 1024;
const SCRYPT_KEYLEN = 64;
const SCRYPT_SALT_BYTES = 16;

// Bounded semaphore prevents scrypt bursts from starving Node's 4-thread libuv pool
const MAX_CONCURRENT_HASHES = 3;
const MAX_HASH_QUEUE = 16;
let activeHashes = 0;
const hashWaiters: Array<() => void> = [];

export class AuthCapacityError extends Error {
  constructor() {
    super('Authentication service is temporarily busy. Please retry shortly.');
    this.name = 'AuthCapacityError';
  }
}

async function withHashPermit<T>(fn: () => Promise<T>): Promise<T> {
  if (activeHashes >= MAX_CONCURRENT_HASHES) {
    if (hashWaiters.length >= MAX_HASH_QUEUE) {
      throw new AuthCapacityError();
    }
    await new Promise<void>((resolve) => {
      hashWaiters.push(resolve);
    });
  }
  activeHashes += 1;
  try {
    return await fn();
  } finally {
    activeHashes -= 1;
    const next = hashWaiters.shift();
    if (next) next();
  }
}

function scryptDerive(
  password: string,
  salt: string,
  keylen: number,
  options: { N: number; r: number; p: number; maxmem: number }
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, keylen, options, (err, derivedKey) => {
      if (err) reject(err);
      else resolve(derivedKey);
    });
  });
}

// Per-process CSPRNG fallback salt ONLY when unset outside strict prod checks (never a repo literal)
const globalForSecurity = globalThis as unknown as {
  __talkstockEphemeralIpSalt?: string;
  __talkstockWarnedIpSalt?: boolean;
};

function getIpHashSalt(): string {
  const configured = process.env.IP_HASH_SALT?.trim();
  if (configured && configured.length >= 16) {
    return configured;
  }

  if (process.env.NODE_ENV === 'production' && !globalForSecurity.__talkstockWarnedIpSalt) {
    globalForSecurity.__talkstockWarnedIpSalt = true;
    console.warn(
      '[security] IP_HASH_SALT is missing or shorter than 16 chars in production; using ephemeral process salt.'
    );
  }

  if (!globalForSecurity.__talkstockEphemeralIpSalt) {
    globalForSecurity.__talkstockEphemeralIpSalt = randomBytes(32).toString('hex');
  }
  return globalForSecurity.__talkstockEphemeralIpSalt;
}

export interface AuthSession {
  sessionId: string;
  userId: string;
  email: string;
  name: string;
  role: UserRole;
  expiresAt: Date;
}

export async function hashPassword(password: string): Promise<string> {
  return withHashPermit(async () => {
    const salt = randomBytes(SCRYPT_SALT_BYTES).toString('hex');
    const derived = await scryptDerive(password, salt, SCRYPT_KEYLEN, {
      N: SCRYPT_N,
      r: SCRYPT_R,
      p: SCRYPT_P,
      maxmem: SCRYPT_MAXMEM,
    });
    return `scrypt$N=${SCRYPT_N},r=${SCRYPT_R},p=${SCRYPT_P}$${salt}$${derived.toString('hex')}`;
  });
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  return withHashPermit(async () => {
    try {
      // Current parameterized format: scrypt$N=32768,r=8,p=1$<salt>$<hexHash>
      if (storedHash.startsWith('scrypt$')) {
        const parts = storedHash.split('$');
        if (parts.length !== 4) return false;
        const paramParts = Object.fromEntries(
          parts[1].split(',').map((pair) => pair.split('='))
        );
        const N = Number(paramParts.N);
        const r = Number(paramParts.r);
        const p = Number(paramParts.p);
        const salt = parts[2];
        const hexHash = parts[3];
        if (!salt || !hexHash || !Number.isInteger(N) || N < 16384 || N > 131072) return false;
        if (!Number.isInteger(r) || r < 1 || r > 16 || !Number.isInteger(p) || p < 1 || p > 4) {
          return false;
        }
        const expected = Buffer.from(hexHash, 'hex');
        const derived = await scryptDerive(password, salt, expected.length, {
          N,
          r,
          p,
          maxmem: SCRYPT_MAXMEM,
        });
        return expected.length === derived.length && timingSafeEqual(expected, derived);
      }

      // Backward-compatible legacy format: scrypt:<salt>:<hexHash>
      const legacy = storedHash.split(':');
      if (legacy.length !== 3 || legacy[0] !== 'scrypt') return false;
      const [, salt, hexHash] = legacy;
      if (!salt || !hexHash) return false;
      const expected = Buffer.from(hexHash, 'hex');
      const derived = await scryptDerive(password, salt, expected.length, {
        N: 16384,
        r: 8,
        p: 1,
        maxmem: SCRYPT_MAXMEM,
      });
      return expected.length === derived.length && timingSafeEqual(expected, derived);
    } catch {
      return false;
    }
  });
}

export function timingSafeStringEqual(a: string, b: string): boolean {
  const bufA = createHash('sha256').update(a).digest();
  const bufB = createHash('sha256').update(b).digest();
  return timingSafeEqual(bufA, bufB);
}

export function generateSessionToken(): string {
  return randomBytes(32).toString('base64url');
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/**
 * Extracts client IP without trusting spoofable client-supplied leftmost X-Forwarded-For entries.
 * - On Vercel: uses platform-overwritten x-vercel-forwarded-for / x-real-ip.
 * - Behind known reverse proxies: set TRUSTED_PROXY_HOPS=<count> to read from the right.
 */
export function getClientIp(request: NextRequest): string {
  if (process.env.VERCEL === '1') {
    const vercelIp = request.headers.get('x-vercel-forwarded-for')?.trim();
    if (vercelIp) return vercelIp.split(',').at(-1)?.trim() || 'unknown';
    const realIp = request.headers.get('x-real-ip')?.trim();
    if (realIp) return realIp;
  }

  const hopsRaw = process.env.TRUSTED_PROXY_HOPS;
  if (hopsRaw) {
    const hops = Number.parseInt(hopsRaw, 10);
    const forwarded = request.headers.get('x-forwarded-for');
    if (Number.isInteger(hops) && hops >= 1 && forwarded) {
      const parts = forwarded
        .split(',')
        .map((p) => p.trim())
        .filter(Boolean);
      if (parts.length > 0) {
        return parts[Math.max(0, parts.length - hops)] || 'unknown';
      }
    }
  }

  if (process.env.TRUST_PROXY_HEADERS === 'true') {
    const realIp = request.headers.get('x-real-ip')?.trim();
    if (realIp) return realIp;
  }

  return 'local';
}

export function hashIp(ip: string): string {
  const salt = getIpHashSalt();
  return createHash('sha256').update(`${salt}:${ip}`).digest('hex').slice(0, 32);
}

function getAllowedOrigins(): Set<string> | null {
  const configured = process.env.APP_ORIGIN?.trim();
  if (!configured) return null;
  const set = new Set<string>();
  for (const item of configured.split(',')) {
    const trimmed = item.trim();
    if (!trimmed) continue;
    try {
      set.add(new URL(trimmed).origin);
    } catch {
      // ignore invalid origin entries
    }
  }
  return set.size > 0 ? set : null;
}

/**
 * Verifies same-origin for state-changing requests against configured APP_ORIGIN allowlist
 * (or exact request URL origin in local development), and rejects missing Origin/Sec-Fetch-Site in prod.
 */
export function verifySameOrigin(request: NextRequest): boolean {
  if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) return true;

  const origin = request.headers.get('origin');
  const secFetchSite = request.headers.get('sec-fetch-site');
  const allowedOrigins = getAllowedOrigins();

  if (origin) {
    try {
      const parsedOrigin = new URL(origin).origin;
      if (allowedOrigins) {
        return allowedOrigins.has(parsedOrigin);
      }
      const host = request.headers.get('host');
      if (!host) return false;
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }

  if (secFetchSite === 'cross-site') return false;
  if (secFetchSite === 'same-origin') return true;

  // Require Origin or Sec-Fetch-Site on state-changing browser endpoints in production
  if (process.env.NODE_ENV === 'production') {
    return false;
  }
  return true;
}

export function attachSessionCookie(
  response: NextResponse,
  rawToken: string,
  expiresAt: Date
): void {
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: rawToken,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    expires: expiresAt,
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: '',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
}

export async function createSession(
  userId: string,
  request: NextRequest
): Promise<{ rawToken: string; expiresAt: Date; sessionId: string }> {
  // Rotate out any pre-existing session presented by this caller
  const priorToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (priorToken) {
    await db.session
      .deleteMany({ where: { tokenHash: hashToken(priorToken) } })
      .catch(() => undefined);
  }

  const rawToken = generateSessionToken();
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  const ipHash = hashIp(getClientIp(request));
  const userAgent = request.headers.get('user-agent')?.slice(0, 200) || null;

  const session = await db.session.create({
    data: {
      tokenHash,
      userId,
      expiresAt,
      ipHash,
      userAgent,
    },
    select: { id: true },
  });

  // Await session-cap & expired cleanup so serverless freezes don't skip pruning
  try {
    const overflow = await db.session.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      skip: MAX_SESSIONS_PER_USER,
      select: { id: true },
    });
    if (overflow.length > 0) {
      await db.session.deleteMany({
        where: { id: { in: overflow.map((s) => s.id) } },
      });
    }
    await db.session.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  } catch {
    // Non-fatal cleanup failure; fresh session is already stored safely
  }

  return { rawToken, expiresAt, sessionId: session.id };
}

export async function revokeAllUserSessions(userId: string): Promise<number> {
  const result = await db.session.deleteMany({ where: { userId } });
  return result.count;
}

export async function revokeSessionFromRequest(request: NextRequest): Promise<string | null> {
  const rawToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;

  const tokenHash = hashToken(rawToken);
  const existing = await db.session.findUnique({
    where: { tokenHash },
    select: { id: true, userId: true },
  });
  if (!existing) return null;

  await db.session.delete({ where: { id: existing.id } }).catch(() => undefined);
  return existing.userId;
}

export async function getSessionByRawToken(
  rawToken: string | undefined
): Promise<AuthSession | null> {
  if (!rawToken || rawToken.length < 20) return null;

  const tokenHash = hashToken(rawToken);
  const record = await db.session.findUnique({
    where: { tokenHash },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
        },
      },
    },
  });

  if (!record) return null;

  if (record.expiresAt.getTime() <= Date.now()) {
    await db.session.delete({ where: { id: record.id } }).catch(() => undefined);
    return null;
  }

  return {
    sessionId: record.id,
    userId: record.user.id,
    email: record.user.email,
    name: record.user.name,
    role: record.user.role,
    expiresAt: record.expiresAt,
  };
}

export async function getSessionFromRequest(
  request: NextRequest
): Promise<AuthSession | null> {
  const rawToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  return getSessionByRawToken(rawToken);
}

export async function requireAuth(request: NextRequest): Promise<
  | { ok: true; session: AuthSession }
  | { ok: false; response: NextResponse }
> {
  if (!verifySameOrigin(request)) {
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, error: 'Cross-origin request rejected.' },
        { status: 403 }
      ),
    };
  }

  try {
    const session = await getSessionFromRequest(request);
    if (!session) {
      return {
        ok: false,
        response: NextResponse.json(
          { success: false, error: 'Authentication required. Please sign in.' },
          { status: 401 }
        ),
      };
    }

    return { ok: true, session };
  } catch (error) {
    return {
      ok: false,
      response: safeErrorResponse('requireAuth', error, 503, 'Authentication service unavailable.'),
    };
  }
}

export function requireRole(session: AuthSession, allowed: UserRole[]): NextResponse | null {
  if (!allowed.includes(session.role)) {
    return NextResponse.json(
      { success: false, error: 'Insufficient permissions.' },
      { status: 403 }
    );
  }
  return null;
}

export async function logAuditEvent(params: {
  actorId?: string | null;
  action: string;
  targetType: string;
  targetId?: string | null;
  metadata?: Record<string, string | number | boolean | null>;
  request?: NextRequest;
}): Promise<void> {
  try {
    const ipHash = params.request ? hashIp(getClientIp(params.request)) : null;
    await db.auditLog.create({
      data: {
        actorId: params.actorId ?? null,
        action: params.action,
        targetType: params.targetType,
        targetId: params.targetId ?? null,
        metadata: params.metadata ? JSON.stringify(params.metadata).slice(0, 1000) : null,
        ipHash,
      },
    });
  } catch {
    console.warn(`[AuditLog] Failed to persist event action=${params.action}`);
  }
}

/**
 * Safe error response that never leaks stack traces, database schemas, or internal paths.
 */
export function safeErrorResponse(
  context: string,
  error: unknown,
  status = 500,
  publicMessage = 'An unexpected server error occurred.'
): NextResponse {
  const requestId = randomUUID();
  const errCode =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : undefined;

  console.error(`[${context}] requestId=${requestId}`, {
    name: error instanceof Error ? error.name : 'UnknownError',
    code: errCode,
  });

  return NextResponse.json(
    {
      success: false,
      error: publicMessage,
      requestId,
    },
    { status }
  );
}
