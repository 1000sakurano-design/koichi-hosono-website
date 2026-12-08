import type { Metadata } from 'next';
import { SchedulePage } from '@/components/site-pages';

export const dynamic = 'force-dynamic';
const title = 'Schedule';
const description = '細野幸一の今後の出演予定。日時・会場・チケット情報をご案内します。';
export const metadata: Metadata = {
  title, description, alternates: { canonical: '/schedule' },
  openGraph: { title: title+' | 細野幸一 Koichi Hosono', description, url: '/schedule',
    images: [{ url: '/images/og.jpg', width: 1200, height: 630 }] },
};
export default SchedulePage;
