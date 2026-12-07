import type { Metadata, Viewport } from 'next';
import { Archivo, Noto_Sans } from 'next/font/google';
import SiteHeader from '@/components/SiteHeader';
import './globals.css';

// Archivo carries the headlines - sturdy and geometric, closer to civic
// signage than a SaaS marketing site. Noto Sans handles UI and body text
// because it has matching Devanagari/Oriya/Bengali/Tamil/Telugu siblings,
// so vernacular verdicts render in the same visual family as the English
// chrome around them instead of falling back to a mismatched system font.
const archivo = Archivo({
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  variable: '--font-archivo',
  display: 'swap',
});

const notoSans = Noto_Sans({
  subsets: ['latin', 'devanagari'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-noto',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Sanket - forward it before you tap it',
  description:
    "A real-time scam checker for WhatsApp and SMS. Forward a suspicious message, get a plain-language verdict in your language, and a one-tap route to 1930 or cybercrime.gov.in.",
};

export const viewport: Viewport = { themeColor: '#101A33' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${archivo.variable} ${notoSans.variable}`}>
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:font-semibold">
          Skip to content
        </a>
        <SiteHeader />
        {children}
      </body>
    </html>
  );
}
