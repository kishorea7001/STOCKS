import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { loginSchema, readJsonWithLimit } from '@/lib/validation';
import {
  AuthCapacityError,
  attachSessionCookie,
  createSession,
  getClientIp,
  logAuditEvent,
  safeErrorResponse,
  verifyPassword,
  verifySameOrigin,
} from '@/lib/security';
import { checkRateLimitAsync, rateLimitResponse } from '@/lib/rate-limit';

// Dummy scrypt hash matching current N=32768 cost to equalize timing when email does not exist
const DUMMY_PASSWORD_HASH =
  'scrypt$N=32768,r=8,p=1$00000000000000000000000000000000$' + '0'.repeat(128);

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json(
      { success: false, error: 'Cross-origin request rejected.' },
      { status: 403 }
    );
  }

  const ip = getClientIp(request);
  const ipLimit = await checkRateLimitAsync(`auth:login:ip:${ip}`, 20, 15 * 60_000);
  if (!ipLimit.allowed) return rateLimitResponse(ipLimit);

  try {
    const bodyRead = await readJsonWithLimit(request, 8_192);
    if (!bodyRead.ok) {
      return NextResponse.json(
        { success: false, error: bodyRead.status === 413 ? 'Payload too large.' : 'Invalid email or password.' },
        { status: bodyRead.status }
      );
    }
    const parsed = loginSchema.safeParse(bodyRead.data);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: 'Invalid email or password.' },
        { status: 400 }
      );
    }

    const { email, password } = parsed.data;
    // Composite (ip + email) key prevents attackers from locking out the real owner globally
    const pairLimit = await checkRateLimitAsync(`auth:login:pair:${ip}:${email}`, 8, 15 * 60_000);
    if (!pairLimit.allowed) return rateLimitResponse(pairLimit);

    const user = await db.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        passwordHash: true,
      },
    });

    const passwordValid = await verifyPassword(
      password,
      user?.passwordHash ?? DUMMY_PASSWORD_HASH
    );

    if (!user || !passwordValid) {
      await logAuditEvent({
        actorId: user?.id ?? null,
        action: 'AUTH_LOGIN_FAILED',
        targetType: 'User',
        targetId: user?.id ?? null,
        metadata: { reason: user ? 'bad_password' : 'unknown_account' },
        request,
      });
      return NextResponse.json(
        { success: false, error: 'Invalid email or password.' },
        { status: 401 }
      );
    }

    // Rotates out any prior session cookie and enforces MAX_SESSIONS_PER_USER
    const { rawToken, expiresAt } = await createSession(user.id, request);

    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });
    attachSessionCookie(response, rawToken, expiresAt);

    await logAuditEvent({
      actorId: user.id,
      action: 'AUTH_LOGIN_SUCCESS',
      targetType: 'User',
      targetId: user.id,
      request,
    });

    return response;
  } catch (error) {
    if (error instanceof AuthCapacityError) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 503, headers: { 'Retry-After': '5' } }
      );
    }
    return safeErrorResponse('POST /api/auth/login', error);
  }
}
