import type { Metadata, Viewport } from 'next';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import './globals.css';
import { Providers } from '@/components/Providers';

export const metadata: Metadata = {
  title: { default: 'Recruteo — Le recrutement public, au mérite', template: '%s · Recruteo' },
  description:
    'Concours et recrutements publics : consultez les postes ouverts, calculez votre score au barème officiel, déposez votre dossier et suivez chaque étape du contrôle.',
};
export const viewport: Viewport = { themeColor: '#060b24', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${GeistSans.variable} ${GeistMono.variable}`} suppressHydrationWarning>
      <body className="min-h-dvh font-sans">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
