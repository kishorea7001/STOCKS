import type { Metadata, Viewport } from 'next';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#F3F0EA',
};

export const metadata: Metadata = {
  title: 'Sign In — TalkStock Editorial Ledger',
  description:
    'Invite-only access to TalkStock inventory workspace, products catalog, and 3D tactile index stack.',
};

export default function LoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
      />
      {children}
    </>
  );
}
