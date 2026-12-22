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
  return children;
}
