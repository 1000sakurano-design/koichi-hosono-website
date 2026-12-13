import {pageMetadata} from '@/lib/page-info';
import {StructuredData} from '@/components/structured-data';
import {WorksPage} from '@/components/site-pages';

export const dynamic = 'force-dynamic';
export const metadata = pageMetadata('works');
export default function Page() {
  return <><StructuredData page="works"/><WorksPage/></>;
}
