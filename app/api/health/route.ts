import { NextResponse } from 'next/server';
import { checkRuntimeEnv } from '@/lib/env';

/**
 * GET /api/health
 * Non-sensitive runtime readiness & environment validation endpoint.
 * Never returns secret values, connection strings, or stack traces.
 */
export async function GET() {
  const envCheck = checkRuntimeEnv();
  return NextResponse.json(
    {
      ok: envCheck.valid,
      envValid: envCheck.valid,
      warningsCount: envCheck.warnings.length,
      errorsCount: envCheck.errors.length,
      timestamp: new Date().toISOString(),
    },
    { status: envCheck.valid ? 200 : 503 }
  );
}
