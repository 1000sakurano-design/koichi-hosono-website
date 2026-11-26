import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ProfilePage, WorksPage, SchedulePage, GalleryPage, LessonPage, ContactPage } from '@/components/site-pages';
const pages = {
 profile: { title: 'Profile', description: '打楽器奏者・ドラマー 細野幸一のプロフィール。経歴、受賞歴。', component: ProfilePage },
 works: { title: 'Works', description: '細野幸一の演奏・録音実績。ソロ、現代音楽、アンサンブル、オーケストラ、映画・TV・アニメのレコーディング。', component: WorksPage },
 schedule: { title: 'Schedule', description: '細野幸一の今後の出演予定。日時・会場・チケット情報をご案内します。', component: SchedulePage },
 gallery: { title: 'Gallery', description: '細野幸一の演奏写真・ポートレート。', component: GalleryPage },
 lesson: { title: 'Lesson', description: '打楽器・ドラム・マリンバの個人レッスン、出張レッスン。群馬県太田市 STUDIO OCTA。', component: LessonPage },
 contact: { title: 'Contact', description: '細野幸一への演奏依頼、レコーディング、レッスン、その他のお問い合わせ。', component: ContactPage },
};
type Section = keyof typeof pages;
export async function generateMetadata({params}: {params:Promise<{section:string}>}):Promise<Metadata>{
 const {section}=await params;const p=pages[section as Section];if(!Object.hasOwn(pages,section))return {};
 return {title:p.title,description:p.description,alternates:{canonical:`/${section}`},openGraph:{title:`${p.title} | 細野幸一 Koichi Hosono`,description:p.description,url:`/${section}`,images:[{url:'/images/og.jpg',width:1200,height:630}]}};
}
export default async function SectionPage({params}: {params:Promise<{section:string}>}){
 const {section}=await params; const p=pages[section as Section];if(!Object.hasOwn(pages,section))notFound();const Page=p.component;return <Page />;
}

export const revalidate = 60;
export function generateStaticParams() { return Object.keys(pages).map(section => ({ section })); }
