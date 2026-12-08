import type { Metadata } from 'next';
import { WorksPage } from '@/components/site-pages';

export const dynamic = 'force-dynamic';
const title = 'Works';
const description = '細野幸一の演奏・録音実績。ソロ、現代音楽、アンサンブル、オーケストラ、映画・TV・アニメのレコーディング。';
export const metadata: Metadata = {
  title, description, alternates: { canonical: '/works' },
  openGraph: { title: title+' | 細野幸一 Koichi Hosono', description, url: '/works',
    images: [{ url: '/images/og.jpg', width: 1200, height: 630 }] },
};
export default WorksPage;
