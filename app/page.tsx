import {preload} from 'react-dom';
import {pageMetadata} from '@/lib/page-info';
import {StructuredData} from '@/components/structured-data';
import {HomePage} from '@/components/site-pages';

export const dynamic = 'force-dynamic';
export const metadata = pageMetadata('home');
export default function Page() {
  preload('/images/3-1600.webp', {as:'image', imageSrcSet:'/images/3-720.webp 720w, /images/3-1600.webp 1600w', imageSizes:'100vw', fetchPriority:'high'});
  return <><StructuredData page="home"/><HomePage/></>;
}
