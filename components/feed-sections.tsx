import {SheetPhotos} from './sheet-photos';
import type { EventItem, Work } from '@/lib/sheet-data';

export function Unavailable(){
  return <p className="empty-state">現在、情報を取得できません。時間をおいて再度ご覧ください。</p>;
}
function External({url,children}:{url:string;children:React.ReactNode}){
  return <a href={url} target="_blank" rel="noopener noreferrer">{children}</a>;
}
export function ScheduleList({full=false,events}:{full?:boolean;events:EventItem[]}){
  return <div className="schedule-list">{events.length ? events.map((e,i)=>{
    const d=e.DATE;
    const day=new Intl.DateTimeFormat('en-US',{weekday:'short',timeZone:'UTC'}).format(new Date(d+'T12:00:00Z'));
    const cancelled=e.STATUS==='Cancelled';
    const ticket=!cancelled && e.ticket;
    const official=cancelled && e.official===e.ticket?'':e.official;
    const url=ticket || official;
    return <article className="schedule-row" key={i}>
      <time className="date-block" dateTime={d}><span>{d.slice(0,4)}</span><strong>{d.slice(5,7)}.{d.slice(8,10)}</strong><span>{day.toUpperCase()}</span></time>
      <SheetPhotos images={e.images} title={e.TITLE}/>
      <div className="schedule-info">
        {(e.CITY||e.ROLE||cancelled)&&<p className="eyebrow">{e.CITY}{e.ROLE&&<span>{e.CITY?' ／ ':''}{e.ROLE}</span>}{cancelled&&((e.CITY||e.ROLE?' ／ ':'')+'中止')}</p>}
        <h3>{e.TITLE}</h3>{e.VENUE&&<p>{e.VENUE}</p>}
        {full&&(e.OPEN||e.START)&&<p className="event-time">{e.OPEN&&'OPEN '+e.OPEN}{e.OPEN&&e.START&&<span> / </span>}{e.START&&'START '+e.START}</p>}
        {full&&e.DESCRIPTION&&<p className="event-description">{e.DESCRIPTION}</p>}
        {full&&ticket&&e.official&&e.official!==ticket&&<External url={e.official}>OFFICIAL ↗</External>}
      </div>
      {url&&<a className="arrow-link" href={url} target="_blank" rel="noopener noreferrer">{ticket?'TICKETS':'OFFICIAL'}<span aria-hidden="true">↗</span></a>}
    </article>;
  }):<p className="empty-state">今後の公演情報は、決まり次第お知らせいたします。</p>}</div>;
}

export function Feature({work:w,compact=false}:{work:Work;compact?:boolean}){
  const recital=w.TITLE==='細野幸一 パーカッションリサイタル';
  const date=w.DATE.replaceAll('-','.')||w.YEAR;
  return <article className={'recital-feature '+(compact?'compact':'')}>
    <SheetPhotos images={w.images} title={w.TITLE} large/>
    <div className="recital-copy">
      <p className="eyebrow">FEATURED <span>／ {[w.CATEGORY,w.YEAR].filter(Boolean).join(' · ')}</span></p>
      <h3>{recital?<>Percussion<br/>Recital</>:w.TITLE}</h3>
      {recital&&<p className="recital-jp">細野幸一<br className="desktop-br"/> パーカッションリサイタル</p>}
      <p className="muted">{[date,w.VENUE,w.city].filter(Boolean).map(v=><span style={{display:'block'}} key={v}>{v}</span>)}</p>
      {compact?<a className="arrow-link" href="/works#featured">VIEW WORK<span aria-hidden="true">↗</span></a>:
        <>{w.ROLE&&<p className="role">{w.ROLE} — 細野幸一</p>}{w.DESCRIPTION&&<p className="muted">{w.DESCRIPTION}</p>}{w.official&&<External url={w.official}>DETAILS ↗</External>}</>}
    </div>
  </article>;
}
export function Selected({works}:{works:Work[]|null}){
  if(!works)return <Unavailable/>;
  if(!works.length)return null;
  const ranked=works.slice().sort((a,b)=>Number(b.featured)-Number(a.featured)||(a.featured?0:Number(b.YEAR)-Number(a.YEAR)||b.DATE.localeCompare(a.DATE)));
  const [first,second,third]=ranked;
  const recordings=works.some(w=>w.category==='recording');
  const cover=works.find(w=>w.category==='recording' && w.images.length);
  const summary=recordings&&!third?.featured;
  return <div className="selected-layout">
    <Feature compact work={first}/>
    <div className="selected-side">
      {[second,...(summary?[]:[third])].filter(Boolean).map(w=>{
        const reich=w.TITLE==='REICH90 by Kuniko Kato & Musicians';
        return <div key={w.id} className="selected-entry"><SheetPhotos images={w.images} title={w.TITLE}/><a className="selected-link" href={'/works#'+w.id}>
          <p className="eyebrow">{[w.CATEGORY,w.YEAR].filter(Boolean).join(' / ')}</p>
          <h3 style={{overflowWrap:'anywhere'}}>{reich?'REICH90':w.TITLE}</h3>
          {reich&&<p>by Kuniko Kato &amp; Musicians</p>}
          <p className="muted">{[w.VENUE.replace('Kaufman Music Center : ',''),w.city].filter(Boolean).join(', ')}</p>
          <span className="large-arrow" aria-hidden="true">↗</span>
        </a></div>;
      })}
      {summary&&<div className="selected-entry">{cover&&<SheetPhotos images={cover.images} title={cover.TITLE}/>}<a className="selected-link recording-link" href="/works#recording"><p className="eyebrow">RECORDING</p><h3>Film, TV<br/>&amp; Music</h3><p>映画・TV・アニメ・アルバム</p><span className="large-arrow" aria-hidden="true">↗</span></a></div>}
    </div>
  </div>;
}
