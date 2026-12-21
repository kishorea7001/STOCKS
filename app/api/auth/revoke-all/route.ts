import { NextRequest, NextResponse } from 'next/server';
import {
  clearSessionCookie,
  logAuditEvent,
  requireAuth,
  revokeAllUserSessions,
  safeErrorResponse,
} from '@/lib/security';
import { checkRateLimitAsync, rateLimitResponse } from '@/lib/rate-limit';

/**
 * POST /api/auth/revoke-all
 * Invalidates all active sessions for the currently authenticated user.
 */
export async function POST(request: NextRequest) {
  const auth = await requireAuth(request);
  if (!auth.ok) return auth.response;

  const rl = await checkRateLimitAsync(`auth:revoke:${auth.session.userId}`, 5, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl);

  try {
    const revokedCount = await revokeAllUserSessions(auth.session.userId);

    await logAuditEvent({
      actorId: auth.session.userId,
      action: 'AUTH_REVOKE_ALL_SESSIONS',
      targetType: 'User',
      targetId: auth.session.userId,
      metadata: { revokedCount },
      request,
    });

    const response = NextResponse.json({
      success: true,
      revokedCount,
    });
    clearSessionCookie(response);
    return response;
  } catch (error) {
    return safeErrorResponse('POST /api/auth/revoke-all', error);
  }
}
