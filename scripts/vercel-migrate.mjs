import { execSync } from 'node:child_process';

/**
 * Runs Prisma migrations automatically on Vercel deployments when PostgreSQL DATABASE_URL is present.
 * Skips gracefully during local builds when DATABASE_URL is not yet switched to PostgreSQL.
 */
const isVercel = process.env.VERCEL === '1';
const dbUrl = process.env.DATABASE_URL || '';
const isPostgres = dbUrl.startsWith('postgresql://') || dbUrl.startsWith('postgres://');

if (isVercel && isPostgres) {
  console.log('[vercel-migrate] Running prisma migrate deploy on Vercel...');
  execSync('npx prisma migrate deploy', { stdio: 'inherit' });
  console.log('[vercel-migrate] Migrations applied successfully.');
} else if (isVercel) {
  console.warn('[vercel-migrate] Skipping migrations: DATABASE_URL is missing or not PostgreSQL.');
} else {
  console.log('[vercel-migrate] Local build detected; skipping automatic migrate deploy.');
}
