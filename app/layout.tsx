import type { Metadata } from 'next';
import { Header, Footer } from '@/components/site-shell';
import './fonts.css';
import './globals.css';
import { siteSettings } from '@/lib/site-config';
const site = siteSettings();
const configuredId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() || '';
const analyticsId = process.env.NODE_ENV === 'production' && process.env.VERCEL_ENV === 'production'
  && site.indexable && /^G-[A-Z0-9]+$/.test(configuredId) ? configuredId : '';
export const metadata: Metadata = {
 metadataBase: site.url,
 title: { default: '細野幸一 | Koichi Hosono — Percussionist / Drummer', template: '%s | 細野幸一 Koichi Hosono' },
 description: '打楽器奏者・ドラマー 細野幸一の公式サイト。プロフィール、公演予定、演奏・レコーディング実績、レッスンのご案内。',
 openGraph: { title: '細野幸一 | Koichi Hosono', description: 'Percussionist / Drummer — プロフィール、公演予定、演奏・録音実績。', url: '/', siteName: '細野幸一 | Koichi Hosono', type: 'website', locale: 'ja_JP', images: [{ url: '/images/og.jpg', width: 1200, height: 630, alt: '打楽器奏者 細野幸一' }] },
 twitter: { card: 'summary_large_image' }, robots: { index: site.indexable, follow: site.indexable }, icons: { icon: '/favicon.svg' },
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
 return <html lang="ja"><body id="top"><a className="skip-link" href="#main">本文へ移動</a><Header />{children}<Footer analyticsId={analyticsId} origin={site.url.origin}/></body></html>;
}
