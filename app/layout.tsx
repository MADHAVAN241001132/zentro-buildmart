import type { Metadata, Viewport } from 'next';
import {
  Cinzel,
  Cormorant_Garamond,
  DM_Sans,
  DM_Serif_Display,
  Inter,
  Jost,
  Lora,
  Manrope,
  Noto_Sans_Tamil,
  Playfair_Display,
  Space_Grotesk,
} from 'next/font/google';
import type { ReactNode } from 'react';
import { currentLocale } from '@/lib/i18n/server';
import { htmlLang } from '@/lib/i18n/locales';
import { LocaleProvider } from '@/components/i18n/locale-provider';
import { PwaShell } from '@/components/pwa/pwa-shell';
import './globals.css';

const playfair = Playfair_Display({ subsets: ['latin'], variable: '--font-playfair', display: 'swap' });
const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });
const manrope = Manrope({ subsets: ['latin'], variable: '--font-manrope', display: 'swap' });
const cormorant = Cormorant_Garamond({ subsets: ['latin'], weight: ['400', '600', '700'], variable: '--font-cormorant', display: 'swap' });
const dmSerif = DM_Serif_Display({ subsets: ['latin'], weight: ['400'], variable: '--font-dm-serif', display: 'swap' });
const dmSans = DM_Sans({ subsets: ['latin'], variable: '--font-dm-sans', display: 'swap' });
const spaceGrotesk = Space_Grotesk({ subsets: ['latin'], variable: '--font-space-grotesk', display: 'swap' });
const lora = Lora({ subsets: ['latin'], variable: '--font-lora', display: 'swap' });
const cinzel = Cinzel({ subsets: ['latin'], variable: '--font-cinzel', display: 'swap' });
const jost = Jost({ subsets: ['latin'], variable: '--font-jost', display: 'swap' });
// Noto Sans Tamil is under the SIL Open Font License, which permits embedding and redistribution.
const tamil = Noto_Sans_Tamil({ subsets: ['tamil'], variable: '--font-tamil', display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'ZENTRO BuildMart', template: '%s | ZENTRO BuildMart' },
  description: 'Digital showroom and store management for construction retail.',
  manifest: '/manifest.json',
  appleWebApp: { capable: true, title: 'ZENTRO BuildMart', statusBarStyle: 'default' },
  icons: {
    icon: [
      { url: '/icons/icon-192.png?v=2', sizes: '192x192', type: 'image/png' },
      { url: '/favicon.ico?v=2', sizes: 'any' },
    ],
    apple: [{ url: '/icons/apple-touch-icon.png?v=2', sizes: '180x180', type: 'image/png' }],
  },
};

export const viewport: Viewport = {
  themeColor: '#6A0D2A',
  width: 'device-width',
  initialScale: 1,
  minimumScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
};

/**
 * The language cookie is read here, so the document carries the right lang attribute for every portal.
 * Reading cookies makes the app render per request.
 */
export default async function RootLayout({ children }: { children: ReactNode }) {
  const locale = await currentLocale();
  const fontVars = [
    playfair.variable,
    inter.variable,
    manrope.variable,
    cormorant.variable,
    dmSerif.variable,
    dmSans.variable,
    spaceGrotesk.variable,
    lora.variable,
    cinzel.variable,
    jost.variable,
    tamil.variable,
  ].join(' ');

  return (
    <html lang={htmlLang(locale)} className={fontVars}>
      <body className="min-h-screen bg-cream font-sans text-ink antialiased">
        <LocaleProvider locale={locale}>
          {children}
          <PwaShell />
        </LocaleProvider>
      </body>
    </html>
  );
}
