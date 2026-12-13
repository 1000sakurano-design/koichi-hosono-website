import type {Metadata} from 'next';

export const pages = {
  home: {title:'細野幸一 Koichi Hosono｜打楽器奏者・ドラマー', description:'打楽器奏者・ドラマー、細野幸一（Koichi Hosono）の公式サイト。国内外の公演、現代音楽とレコーディングの実績、打楽器レッスン、演奏依頼の窓口をご案内します。'},
  profile: {title:'プロフィール・経歴｜Profile', description:'打楽器奏者・パーカッショニスト、細野幸一（Koichi Hosono）のプロフィール。群馬県太田市出身。打楽器との歩み、受賞歴、国内外での活動を紹介します。'},
  schedule: {title:'出演予定・公演情報｜Schedule', description:'細野幸一の出演予定と過去の公演。公演日、会場、出演内容やチケットの公式案内をご確認いただけます。'},
  works: {title:'演奏・レコーディング実績｜Works', description:'細野幸一の代表作と参加作品。ソロ、現代音楽、アンサンブル、オーケストラの演奏から、映画・TV・アニメのレコーディングまで。'},
  gallery: {title:'演奏写真｜Gallery', description:'打楽器奏者・ドラマー、細野幸一のフォトギャラリー。演奏の様子やステージの楽器、ポートレートを写真でご覧いただけます。'},
  lesson: {title:'打楽器・ドラムレッスン｜Lesson', description:'群馬県太田市のSTUDIO OCTAで行う、細野幸一の打楽器・ドラム・マリンバの個人レッスン。体験レッスン、料金、吹奏楽部への出張指導をご案内します。'},
  contact: {title:'演奏・録音・レッスンのご依頼｜Contact', description:'細野幸一への演奏依頼、レコーディング、打楽器レッスンのご相談はこちらのフォームからお問い合わせください。'},
  privacy: {title:'プライバシーポリシー｜Privacy', description:'細野幸一公式サイトでのアクセス解析、Cookieの設定、お問い合わせ情報の取り扱いについてご案内します。'},
} as const;
export type Page = keyof typeof pages;
export const socialProfiles = {
  instagram:'https://www.instagram.com/k_herman95/',
  x:'https://x.com/hermaaan7214',
  youtube:'https://youtube.com/@k_herman95',
};
export function pageMetadata(page: Page): Metadata {
  const {title, description} = pages[page];
  const path = page === 'home' ? '/' : '/' + page;
  const fullTitle = page === 'home' ? title + ' | Percussionist / Drummer' : title + ' | 細野幸一 Koichi Hosono';
  const image = {url:'/images/og.jpg', width:1200, height:630, alt:'打楽器奏者 細野幸一 Koichi Hosono'};
  return {title:{absolute:fullTitle}, description, alternates:{canonical:path},
    openGraph:{title:fullTitle, description, url:path, type:'website', locale:'ja_JP', siteName:'細野幸一 Koichi Hosono', images:[image]},
    twitter:{card:'summary_large_image', title:fullTitle, description, images:[image]}};
}
