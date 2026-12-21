import { z } from 'zod';

const envSchema = z.object({
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  GEMINI_API_KEY: z.string().optional(),
  ENABLE_DEMO_RESET: z.enum(['true', 'false']).optional(),
  ALLOW_PUBLIC_REGISTRATION: z.enum(['true', 'false']).optional(),
  REGISTRATION_INVITE_CODE: z.string().optional(),
  APP_ORIGIN: z.string().optional(),
  IP_HASH_SALT: z.string().optional(),
  UPSTASH_REDIS_REST_URL: z.string().optional(),
  UPSTASH_REDIS_REST_TOKEN: z.string().optional(),
  TRUSTED_PROXY_HOPS: z.string().optional(),
  NODE_ENV: z.enum(['development', 'test', 'production']).optional(),
});

export interface EnvCheckResult {
  valid: boolean;
  warnings: string[];
  errors: string[];
}

/**
 * Runtime environment validator. Call from server handlers (not at module top-level)
 * so Next.js static build passes without requiring production secrets.
 */
export function checkRuntimeEnv(): EnvCheckResult {
  const warnings: string[] = [];
  const errors: string[] = [];

  const parsed = envSchema.safeParse({
    DATABASE_URL: process.env.DATABASE_URL,
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    ENABLE_DEMO_RESET: process.env.ENABLE_DEMO_RESET,
    ALLOW_PUBLIC_REGISTRATION: process.env.ALLOW_PUBLIC_REGISTRATION,
    REGISTRATION_INVITE_CODE: process.env.REGISTRATION_INVITE_CODE,
    APP_ORIGIN: process.env.APP_ORIGIN,
    IP_HASH_SALT: process.env.IP_HASH_SALT,
    UPSTASH_REDIS_REST_URL: process.env.UPSTASH_REDIS_REST_URL,
    UPSTASH_REDIS_REST_TOKEN: process.env.UPSTASH_REDIS_REST_TOKEN,
    TRUSTED_PROXY_HOPS: process.env.TRUSTED_PROXY_HOPS,
    NODE_ENV: process.env.NODE_ENV,
  });

  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      errors.push(`${issue.path.join('.')}: ${issue.message}`);
    }
    return { valid: false, warnings, errors };
  }

  const d = parsed.data;
  const isProd = d.NODE_ENV === 'production';

  if (!d.DATABASE_URL.startsWith('postgresql://') && !d.DATABASE_URL.startsWith('postgres://')) {
    errors.push('DATABASE_URL must use postgresql:// or postgres://.');
  } else if (
    isProd &&
    !d.DATABASE_URL.includes('sslmode=require') &&
    !d.DATABASE_URL.includes('sslmode=verify-full')
  ) {
    warnings.push('Production DATABASE_URL should include sslmode=require for TLS in transit.');
  }

  if (isProd) {
    if (!d.IP_HASH_SALT || d.IP_HASH_SALT.length < 16) {
      errors.push('IP_HASH_SALT (min 16 chars) is required in production.');
    }
    if (!d.APP_ORIGIN) {
      warnings.push('APP_ORIGIN is recommended in production for strict CSRF Origin verification.');
    }
    if (!d.UPSTASH_REDIS_REST_URL || !d.UPSTASH_REDIS_REST_TOKEN) {
      warnings.push(
        'UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN unset; falling back to single-instance rate limiting.'
      );
    }
    if (d.ALLOW_PUBLIC_REGISTRATION === 'true') {
      warnings.push('ALLOW_PUBLIC_REGISTRATION=true permits open signup with AI quota access.');
    }
  }

  if (!d.GEMINI_API_KEY || d.GEMINI_API_KEY === 'your-gemini-api-key-here') {
    warnings.push('GEMINI_API_KEY is not configured; audio transcription is disabled.');
  }

  return { valid: errors.length === 0, warnings, errors };
}
