import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { SESSION_COOKIE_NAME, getSessionByRawToken } from '@/lib/security';
import ProductsClient from '@/components/products/ProductsClient';

/**
 * Server Component gate: verifies the session token against PostgreSQL before
 * sending the products catalog HTML/JS shell.
 */
export default async function ProductsPage() {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) {
    redirect('/login?next=/products');
  }

  let session = null;
  try {
    session = await getSessionByRawToken(rawToken);
  } catch {
    redirect('/login?next=/products');
  }

  if (!session) {
    redirect('/login?next=/products');
  }

  return (
    <>
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
      />
      <ProductsClient />
    </>
  );
}
