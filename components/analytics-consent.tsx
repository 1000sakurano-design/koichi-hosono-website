'use client';
import {useCallback, useEffect, useRef, useState} from 'react';
import {usePathname} from 'next/navigation';

const preferenceKey = 'kh.analytics.v1';
const routes = new Set(['/', '/profile', '/schedule', '/works', '/gallery', '/lesson', '/contact', '/privacy']);
const searchHosts = new Set(['www.google.com', 'www.google.co.jp', 'www.bing.com', 'search.yahoo.co.jp']);
type Choice = 'allow' | 'deny';
type Message = {id: string; event: 'page_view' | 'generate_lead'; path: string; referrer: string};

function preference(): Choice | null {
  try {
    const value = localStorage.getItem(preferenceKey);
    return value === 'allow' || value === 'deny' ? value : null;
  } catch { return null; }
}
function safeReferrer() {
  try {
    const url = new URL(document.referrer);
    if (url.origin === location.origin && routes.has(url.pathname)) return url.origin + url.pathname;
    return searchHosts.has(url.hostname) ? 'https://' + url.hostname + '/' : '';
  } catch { return ''; }
}

export function AnalyticsConsent({id, origin}:{id:string; origin:string}) {
  const path = usePathname();
  const [eligible, setEligible] = useState(false);
  const [choice, setChoice] = useState<Choice | null>(null);
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState('');
  const frame = useRef<HTMLIFrameElement | null>(null);
  const pending = useRef<Message[]>([]);
  const ready = useRef(false);
  const settings = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);

  const stop = useCallback(() => {
    const child = frame.current?.contentWindow;
    if (child) Reflect.set(child, 'ga-disable-' + id, true);
    frame.current?.remove();
    frame.current = null;
    ready.current = false;
    pending.current = [];
    for (const name of ['_ga', '_ga_' + id.slice(2)]) {
      document.cookie = name + '=; Max-Age=0; Path=/; SameSite=Lax';
    }
  }, [id]);

  useEffect(() => {
    const sync = () => {
      const saved = preference();
      setChoice(saved);
      if (saved !== 'allow') stop();
    };
    if (location.origin !== origin) return;
    setEligible(true);
    sync();
    const changed = (e: StorageEvent) => { if (!e.key || e.key === preferenceKey) sync(); };
    window.addEventListener('storage', changed);
    window.addEventListener('pageshow', sync);
    return () => {
      window.removeEventListener('storage', changed);
      window.removeEventListener('pageshow', sync);
      frame.current?.remove();
      frame.current = null;
      ready.current = false;
      pending.current = [];
    };
  }, [origin, stop]);

  const send = useCallback((event: Message['event'], pathname: string) => {
    if (!routes.has(pathname) || preference() !== 'allow' || location.origin !== origin) return;
    if (!frame.current) {
      const element = document.createElement('iframe');
      element.hidden = true;
      element.title = 'アクセス解析';
      element.referrerPolicy = 'no-referrer';
      element.src = '/analytics/frame.html';
      frame.current = element;
      element.onload = () => {
        if (frame.current !== element || preference() !== 'allow') return;
        ready.current = true;
        for (const message of pending.current) element.contentWindow?.postMessage(message, origin);
        pending.current = [];
      };
      document.body.appendChild(element);
    }
    const message = {id, event, path: pathname, referrer: safeReferrer()};
    if (ready.current) frame.current.contentWindow?.postMessage(message, origin);
    else pending.current.push(message);
  }, [id, origin]);

  useEffect(() => {
    if (eligible && choice === 'allow') send('page_view', path);
  }, [eligible, choice, path, send]);

  useEffect(() => {
    const lead = () => { if (location.pathname === '/contact') send('generate_lead', '/contact'); };
    window.addEventListener('kh:contact-success', lead);
    return () => window.removeEventListener('kh:contact-success', lead);
  }, [send]);

  function choose(value: Choice) {
    try { localStorage.setItem(preferenceKey, value); }
    catch { stop(); setNotice('このブラウザーでは設定を保存できないため、アクセス解析は停止しています。'); }
    if (value === 'deny') stop();
    setChoice(preference() || 'deny');
    setEditing(false);
    settings.current?.focus({preventScroll:true});
  }
  useEffect(() => { if (editing) panel.current?.focus({preventScroll:true}); }, [editing]);
  if (!eligible) return null;
  return <><button type="button" ref={settings} className="settings-link" onClick={() => setEditing(true)}>Cookie設定</button>
    {(choice === null || editing) && <section ref={panel} tabIndex={-1} className="consent-panel" aria-label="アクセス解析の設定">
      <strong>アクセス解析の設定</strong>
      <p>閲覧されたページとお問い合わせの送信件数を把握するため、Google Analytics のCookieを使用します。<a href="/privacy">プライバシーポリシー</a></p>
      {editing && <p>現在の設定　{choice === 'allow' ? '同意' : choice === 'deny' ? '拒否' : '未選択'}</p>}
      <div><button type="button" onClick={() => choose('deny')}>拒否する</button><button type="button" onClick={() => choose('allow')}>同意する</button></div>
    </section>}{notice && <small role="status">{notice}</small>}</>;
}
