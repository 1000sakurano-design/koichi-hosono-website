type Cell = string | number | boolean | null;
type Row = Record<string, Cell>;
export type Feed = 'events' | 'works';
const str = (v: unknown) => typeof v === 'string' || typeof v === 'number' ? String(v).trim() : '';
const pad = (n:number) => String(n).padStart(2,'0');

function date(v: Cell) {
  if (typeof v === 'number' && v > 0 && v < 2958466)
    return new Date((Math.floor(v)-25569)*86400000).toISOString().slice(0,10);
  const m = str(v).match(/^(\d{4})[-/年](\d{1,2})[-/月](\d{1,2})日?(?: 00:00:00)?$/);
  if (!m) return '';
  const iso = m[1]+'-'+pad(+m[2])+'-'+pad(+m[3]);
  const d = new Date(iso+'T00:00:00Z');
  return Number.isFinite(+d) && d.toISOString().startsWith(iso) ? iso : '';
}
function time(v: Cell) {
  if (typeof v==='number' && v>=0 && v<1) {
    const minutes=Math.round(v*1440)%1440;
    return pad(Math.floor(minutes/60))+':'+pad(minutes%60);
  }
  const m=str(v).match(/^([01]?\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?$/);
  return m ? pad(+m[1])+':'+m[2] : '';
}
function link(v:Cell) {
  try {
    const u=new URL(str(v));
    if (['http:','https:'].includes(u.protocol) && !u.username && !u.password) return u.href;
  } catch {}
  return '';
}
const images:Record<string,string>={
 '1Pz8K_ldHOa3X9SMyvPs0EIx-18xlqSmF':'extra1',
 '1uKIHBs-q_6h6ugt_vEtZrtFBAbsNTb6y':'extra2',
 '1-PPlECcCfaaPIigg9ZPkGaW-jO64zD-O':'extra3',
 '1iSYN8fKuJ4rViEAT-P21UcJvuuH_-YQt':'14',
};
function image(v:Cell) {
  const file=str(v).split(/[,\n]/)[0].trim();
  const id=file.match(/^https:\/\/drive\.google\.com\/file\/d\/([\w-]+)/)?.[1];
  if(id && Object.hasOwn(images,id))return '/images/'+images[id]+'-1600.webp';
  return /^\/images\/[a-z0-9_-][a-z0-9_.-]*\.(webp|jpg|jpeg|png|avif)$/i.test(file) ? file : '';
}
function category(c:string) {
  if(/recording|film|movie|anime|album|blu-?ray|\btv\b|録音|レコーディング|映画|アニメ|アルバム|テレビ|映像/i.test(c))return 'recording';
  if(/orchestra|オーケストラ/i.test(c))return 'orchestra';
  if(/stage|舞台|オペラ|^other$/i.test(c))return 'stage';
  return 'performance';
}
function published(grid:Cell[][],required:string[]) {
  if(!Array.isArray(grid) || !Array.isArray(grid[0])) throw Error('Invalid header');
  const headers=grid[0].map(v=>str(v).toUpperCase());
  const keys=headers.filter(Boolean);
  if(new Set(keys).size!==keys.length || !['PUBLISH','TITLE',...required].every(k=>keys.includes(k)))
    throw Error('Invalid header');
  const flag=headers.indexOf('PUBLISH');
  // UNFORMATTED_VALUE returns real checkbox booleans. Strings and numbers are not flags.
  return grid.slice(1).filter(row=>Array.isArray(row) && row[flag]===true)
    .map(row=>Object.fromEntries(headers.map((k,i)=>[k,row[i]])) as Row)
    .filter(row=>str(row.TITLE));
}
export function eventRows(grid:Cell[][]) {
  return published(grid,['DATE']).map(r=>{
    const status=str(r.STATUS).toLowerCase();
    return {DATE:date(r.DATE),TITLE:str(r.TITLE),VENUE:str(r.VENUE),CITY:str(r.CITY),
      OPEN:time(r.OPEN),START:time(r.START),ROLE:str(r.ROLE),DESCRIPTION:str(r.DESCRIPTION),
      ticket:link(r['TICKET URL']),official:link(r['OFFICIAL URL']),image:image(r.IMAGE),
      STATUS:['cancelled','canceled','中止'].includes(status)?'Cancelled':
        ['finished','終了'].includes(status)?'Finished':!status||['upcoming','予定'].includes(status)?'Upcoming':''};
  }).filter(e=>e.DATE && e.STATUS).sort((a,b)=>a.DATE.localeCompare(b.DATE)||a.START.localeCompare(b.START));
}
export function workRows(grid:Cell[][]) {
  return published(grid,['CATEGORY']).map((r,i)=>{
    const label=str(r.CATEGORY), d=date(r.DATE);
    const file=str(r['IMAGE FILE']);
    // The existing Merkin Hall link was entered in IMAGE FILE.
    const legacy=file.startsWith('https://www.kaufmanmusiccenter.org/mch/event/')?link(file):'';
    return {id:'work-'+i, YEAR:str(r.YEAR)||d.slice(0,4),DATE:d||str(r.DATE),CATEGORY:label,
      category:category(label),TITLE:str(r.TITLE),ROLE:str(r.ROLE),VENUE:str(r.VENUE),
      city:str(r['CITY / COUNTRY']),DESCRIPTION:str(r.DESCRIPTION),official:link(r['OFFICIAL URL'])||legacy,
      image:image(file),featured:r.FEATURED===true||['YES','TRUE'].includes(str(r.FEATURED).toUpperCase())};
  });
}
export type EventItem = ReturnType<typeof eventRows>[number];
export type Work = ReturnType<typeof workRows>[number];
export function splitEvents(events:EventItem[],now=new Date()){
  const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tokyo'}).format(now);
  return {upcoming:events.filter(e=>e.STATUS==='Upcoming' && e.DATE>=today),
    past:events.filter(e=>e.STATUS==='Finished'||(e.STATUS==='Upcoming' && e.DATE<today)),
    cancelled:events.filter(e=>e.STATUS==='Cancelled')};
}

// Cache only the filtered projection. An expired entry is never served, even on error.
export function cacheFeed<T>(read:()=>Promise<T>,clock=Date.now) {
  let entry:{expires:number,promise:Promise<T|null>}|undefined;
  return async () => {
    const now=clock();
    if(!entry || now>=entry.expires) {
      const next={expires:now+300000,promise:Promise.resolve().then(read).catch(()=>{
        next.expires=Math.min(next.expires,clock()+15000);
        return null;
      })};
      entry=next;
    }
    const current=entry;
    const result=await current.promise;
    return clock()<current.expires ? result : null;
  };
}
