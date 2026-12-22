import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { SESSION_COOKIE_NAME, getSessionByRawToken } from '@/lib/security';

/**
 * Root entry route: always launches the Warm Paper & Editorial Craft experience.
 * - Authenticated users (valid PostgreSQL session) go straight to /tactile.
 * - Signed-out visitors go straight to /login (3D flippable card + Demo Shopkeeper sandbox).
 * The legacy dark-obsidian TalkStock globe landing page is preserved at /overview.
 */
export default async function HomePage() {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (rawToken) {
    let session = null;
    try {
      session = await getSessionByRawToken(rawToken);
    } catch {
      session = null;
    }
    if (session) {
      redirect('/tactile');
    }
  }

  redirect('/login');
}
