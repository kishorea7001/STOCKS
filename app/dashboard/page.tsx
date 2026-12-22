import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { SESSION_COOKIE_NAME, getSessionByRawToken } from '@/lib/security';
import DashboardClient from '@/components/dashboard/DashboardClient';

/**
 * Server Component gate: verifies the session token against PostgreSQL before
 * sending the dashboard HTML/JS shell (defeats dummy-cookie proxy bypasses).
 */
export default async function DashboardPage() {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) {
    redirect('/login?next=/dashboard');
  }

  let session = null;
  try {
    session = await getSessionByRawToken(rawToken);
  } catch {
    // Fail closed if auth store is unreachable
    redirect('/login?next=/dashboard');
  }

  if (!session) {
    redirect('/login?next=/dashboard');
  }

  return (
    <>
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
      />
      <DashboardClient />
    </>
  );
}
