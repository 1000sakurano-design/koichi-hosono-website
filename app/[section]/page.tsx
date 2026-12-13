import {pageMetadata} from '@/lib/page-info';
import {StructuredData} from '@/components/structured-data';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ProfilePage, GalleryPage, LessonPage, ContactPage } from '@/components/site-pages';
const pages = {
 profile: ProfilePage,
 gallery: GalleryPage,
 lesson: LessonPage,
 contact: ContactPage,
};
type Section = keyof typeof pages;
export async function generateMetadata({params}: {params:Promise<{section:string}>}):Promise<Metadata>{
 const {section}=await params;if(!Object.hasOwn(pages,section))return {};
 return pageMetadata(section as Section);
}
export default async function SectionPage({params}: {params:Promise<{section:string}>}){
 const {section}=await params; const p=pages[section as Section];if(!Object.hasOwn(pages,section))notFound();const Page=p;return <><StructuredData page={section as Section}/><Page /></>;
}

export const revalidate = 60;
export function generateStaticParams() { return Object.keys(pages).map(section => ({ section })); }
