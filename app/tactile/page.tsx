import type { Metadata, Viewport } from 'next';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { SESSION_COOKIE_NAME, getSessionByRawToken } from '@/lib/security';
import { TactileStackApp } from '@/components/tactile/TactileStackApp';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#F3F0EA',
};

export const metadata: Metadata = {
  title: 'Inventory Ledger — Warm Paper & Editorial Craft',
  description:
    'Tactile matte index-card inventory stack with live low-stock watchlist and activity ledger persisted locally.',
};

/**
 * Server Component gate: verifies the session token against PostgreSQL before
 * sending the /tactile HTML/JS shell (invite-only access via REGISTRATION_INVITE_CODE).
 */
export default async function TactilePage() {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) {
    redirect('/login?next=/tactile');
  }

  let session = null;
  try {
    session = await getSessionByRawToken(rawToken);
  } catch {
    // Fail closed if auth store is unreachable
    redirect('/login?next=/tactile');
  }

  if (!session) {
    redirect('/login?next=/tactile');
  }

  return (
    <>
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
      />
      <TactileStackApp />
    </>
  );
}
