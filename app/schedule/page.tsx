import {pageMetadata} from '@/lib/page-info';
import {StructuredData} from '@/components/structured-data';
import {SchedulePage} from '@/components/site-pages';

export const dynamic = 'force-dynamic';
export const metadata = pageMetadata('schedule');
export default function Page() {
  return <><StructuredData page="schedule"/><SchedulePage/></>;
}
