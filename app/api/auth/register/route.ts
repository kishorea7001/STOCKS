import { NextRequest, NextResponse } from 'next/server';
import { Prisma, UserRole } from '@prisma/client';
import { db } from '@/lib/db';
import { registerSchema, readJsonWithLimit } from '@/lib/validation';
import {
  AuthCapacityError,
  attachSessionCookie,
  createSession,
  getClientIp,
  hashPassword,
  logAuditEvent,
  safeErrorResponse,
  timingSafeStringEqual,
  verifySameOrigin,
} from '@/lib/security';
import { checkRateLimitAsync, rateLimitResponse } from '@/lib/rate-limit';

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json(
      { success: false, error: 'Cross-origin request rejected.' },
      { status: 403 }
    );
  }

  const ip = getClientIp(request);
  const rl = await checkRateLimitAsync(`auth:register:${ip}`, 5, 15 * 60_000);
  if (!rl.allowed) return rateLimitResponse(rl);

  try {
    const bodyRead = await readJsonWithLimit(request, 16_384);
    if (!bodyRead.ok) {
      return NextResponse.json(
        {
          success: false,
          error: bodyRead.status === 413 ? 'Request payload too large.' : 'Invalid JSON body.',
        },
        { status: bodyRead.status }
      );
    }
    const parsed = registerSchema.safeParse(bodyRead.data);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || 'Invalid registration details.',
        },
        { status: 400 }
      );
    }

    const { name, email, password, inviteCode } = parsed.data;

    // Gate registration: never allow unrestricted open OWNER signups with paid AI access
    const publicEnabled = process.env.ALLOW_PUBLIC_REGISTRATION === 'true';
    const configuredInvite = process.env.REGISTRATION_INVITE_CODE?.trim();
    const hasValidInvite = Boolean(
      configuredInvite && inviteCode && timingSafeStringEqual(inviteCode, configuredInvite)
    );
    const requiresBootstrapCheck = !publicEnabled && !hasValidInvite;

    if (requiresBootstrapCheck && process.env.NODE_ENV === 'production') {
      return NextResponse.json(
        {
          success: false,
          error: 'Registration is invite-only. Provide a valid invite code or ask an administrator.',
        },
        { status: 403 }
      );
    }

    // Hash before database write to equalize timing against enumeration probes
    const passwordHash = await hashPassword(password);

    // Serializable check prevents TOCTOU race during first-account local bootstrap
    const user = await db.$transaction(
      async (tx) => {
        if (requiresBootstrapCheck) {
          const count = await tx.user.count();
          if (count > 0) {
            return null;
          }
        }
        return tx.user.create({
          data: {
            name,
            email,
            passwordHash,
            role: UserRole.OWNER,
          },
          select: {
            id: true,
            email: true,
            name: true,
            role: true,
          },
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          error: 'Registration is invite-only. Provide a valid invite code or ask an administrator.',
        },
        { status: 403 }
      );
    }

    const { rawToken, expiresAt } = await createSession(user.id, request);
    const response = NextResponse.json({ success: true, user }, { status: 201 });
    attachSessionCookie(response, rawToken, expiresAt);

    await logAuditEvent({
      actorId: user.id,
      action: 'USER_REGISTER',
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
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      // Avoid 409 Conflict user-enumeration signal
      return NextResponse.json(
        {
          success: false,
          error: 'Unable to complete registration. If you already have an account, try signing in.',
        },
        { status: 400 }
      );
    }
    return safeErrorResponse('POST /api/auth/register', error);
  }
}
