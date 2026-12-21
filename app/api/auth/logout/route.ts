import { NextRequest, NextResponse } from 'next/server';
import {
  clearSessionCookie,
  logAuditEvent,
  revokeSessionFromRequest,
  safeErrorResponse,
  verifySameOrigin,
} from '@/lib/security';

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json(
      { success: false, error: 'Cross-origin request rejected.' },
      { status: 403 }
    );
  }

  try {
    const userId = await revokeSessionFromRequest(request);
    if (userId) {
      await logAuditEvent({
        actorId: userId,
        action: 'AUTH_LOGOUT',
        targetType: 'User',
        targetId: userId,
        request,
      });
    }

    const response = NextResponse.json({ success: true });
    clearSessionCookie(response);
    return response;
  } catch (error) {
    return safeErrorResponse('POST /api/auth/logout', error);
  }
}
