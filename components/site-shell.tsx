'use client';
import {AnalyticsConsent} from './analytics-consent';
import Link from 'next/link';
import {useEffect,useState} from 'react';
import {usePathname} from 'next/navigation';
export const nav=[['/','Home'],['/profile','Profile'],['/schedule','Schedule'],['/works','Works'],['/gallery','Gallery'],['/lesson','Lesson'],['/contact','Contact']];
export function Header(){const [open,setOpen]=useState(false);const path=usePathname();
 useEffect(()=>{setOpen(false)},[path]);
 useEffect(()=>{const onKey=(e:KeyboardEvent)=>{if(e.key==='Escape')setOpen(false)};window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey)},[]);
 return <header className={`site-header${path==='/'?' home-header':''}`}><a className="wordmark" href="/" aria-label="細野幸一 ホーム">KOICHI HOSONO</a><nav id="site-nav" className={open?'nav open':'nav'} aria-label="メインナビゲーション">{nav.map(([href,label])=><Link prefetch={false} key={href} href={href} aria-current={path===href?'page':undefined} onClick={()=>setOpen(false)}>{label}</Link>)}</nav><div className="header-actions"><SocialLinks compact/><button className="menu-toggle" aria-label={open?'メニューを閉じる':'メニューを開く'} aria-controls="site-nav" aria-expanded={open} onClick={()=>setOpen(!open)}><span className="menu-label">{open?'CLOSE':'MENU'}</span><span aria-hidden="true">{open?'−':'+'}</span></button></div></header>
}
const socials = [
 {name:'Instagram',href:'https://www.instagram.com/k_herman95/',icon:'instagram'},
 {name:'X',href:'https://x.com/hermaaan7214',icon:'x'},
 {name:'YouTube',href:'https://youtube.com/@k_herman95',icon:'youtube'},
] as const;
function SocialIcon({name}:{name:typeof socials[number]['icon']}) {
 return <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">{name==='instagram'?<g fill="none" stroke="currentColor" strokeWidth="1.7"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></g>:name==='x'?<path fill="currentColor" d="M18.9 2H22l-6.8 7.8L23.2 22h-6.3L12 14.6 5.5 22H2.3l7.2-8.5L1.8 2h6.4l4.4 6.7L18.9 2ZM17.9 20h1.8L7.2 4H5.3l12.6 16Z"/>:<><path fill="currentColor" d="M23 7s-.2-1.7-.9-2.4c-.9-.9-1.9-.9-2.4-1C16.3 3.3 12 3.3 12 3.3s-4.3 0-7.7.3c-.5.1-1.5.1-2.4 1C1.2 5.3 1 7 1 7S.7 9 .7 11v2c0 2 .3 4 .3 4s.2 1.7.9 2.4c.9.9 2 .9 2.6 1 2 .2 7.5.3 7.5.3s4.3 0 7.7-.3c.5-.1 1.5-.1 2.4-1 .7-.7.9-2.4.9-2.4s.3-2 .3-4v-2c0-2-.3-4-.3-4Z"/><path fill="var(--social-cutout, var(--paper))" d="m10 8 6 4-6 4Z"/></>}</svg>
}
export function SocialLinks({compact=false}:{compact?:boolean}){return <div className={`social-links${compact?' social-icons':''}`} aria-label="SNS">{socials.map(s=><a key={s.name} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={`${s.name}（新しいタブで開く）`} title={s.name}><SocialIcon name={s.icon}/><span className={compact?'sr-only':undefined}>{s.name}</span>{!compact&&<span aria-hidden="true">↗</span>}</a>)}</div>}
export function Footer({analyticsId,origin}:{analyticsId:string;origin:string}){return <footer className="site-footer"><div className="footer-top"><a href="/" className="footer-name">KOICHI HOSONO<span>Percussionist / Drummer</span></a><SocialLinks /></div><div className="footer-bottom"><small>© {new Date().getFullYear()} Koichi Hosono</small><div className="footer-privacy"><a href="/privacy">プライバシーポリシー</a>{analyticsId&&<AnalyticsConsent id={analyticsId} origin={origin}/>}</div><a href="#top" onClick={e=>{e.preventDefault();window.scrollTo({top:0,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})}}>BACK TO TOP ↑</a></div></footer>}
