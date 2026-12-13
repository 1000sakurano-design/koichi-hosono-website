import 'server-only';
import {collectImages} from './published-images';
import { sign } from 'node:crypto';
import { cacheFeed, eventRows, workRows, type Feed } from './sheet-data';
import mode from '@/content/sheets-mode.json';
import legacy from '@/content/site.json';

const email=process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL?.trim();
const key=process.env.GOOGLE_PRIVATE_KEY?.trim().replace(/\\n/g,'\n').replace(/\r/g,'');
const ids={events:process.env.GOOGLE_SCHEDULE_SPREADSHEET_ID?.trim(),works:process.env.GOOGLE_WORKS_SPREADSHEET_ID?.trim()};
const tabs={events:'シート2',works:'シート1'};
const tokenURL='https://oauth2.googleapis.com/token';
const encode=(v:object)=>Buffer.from(JSON.stringify(v)).toString('base64url');
let token:Promise<string>|undefined;
let until=0;
async function authorize(scope:string){
  if(!email || !key)throw Error('Missing credentials');
  const iat=Math.floor(Date.now()/1000);
  const input=encode({alg:'RS256',typ:'JWT'})+'.'+encode({iss:email,iat,exp:iat+3600,aud:tokenURL,
    scope:'https://www.googleapis.com/auth/'+scope});
  const assertion=input+'.'+sign('RSA-SHA256',Buffer.from(input),key).toString('base64url');
  const response=await fetch(tokenURL,{method:'POST',cache:'no-store',redirect:'error',
    body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion}),signal:AbortSignal.timeout(5000)});
  if(!response.ok)throw Error('OAuth failed');
  const result=await response.json();
  if(typeof result.access_token!=='string'||!result.access_token)throw Error('OAuth failed');
  return result.access_token as string;
}
async function read(feed:Feed){
  const id=ids[feed];
  if(!id||!/^[\w-]+$/.test(id))throw Error('Missing ID');
  if(!token||Date.now()>=until){
    until=Date.now()+3000000;
    token=authorize('spreadsheets.readonly').catch(err=>{token=undefined;throw err});
  }
  const range=encodeURIComponent("'"+tabs[feed]+"'!A:Z");
  const url='https://sheets.googleapis.com/v4/spreadsheets/'+id+'/values/'+range+'?valueRenderOption=UNFORMATTED_VALUE&dateTimeRenderOption=SERIAL_NUMBER';
  const r=await fetch(url,{headers:{Authorization:'Bearer '+await token},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(7000)});
  if(r.status===401)token=undefined;
  if(!r.ok)throw Error('Sheets request failed');
  return (await r.json()).values;
}
export const driveAccessToken = (() => {
  let cached: Promise<string> | undefined;
  let expires = 0;
  return () => {
    if (!cached || Date.now() >= expires) {
      expires = Date.now() + 3000000;
      cached = authorize('drive.readonly').catch(error => { cached = undefined; throw error; });
    }
    return cached;
  };
})();

// The frozen pre-migration snapshot is available only before setup, never on a read failure.
const unset=['GOOGLE_SERVICE_ACCOUNT_EMAIL','GOOGLE_PRIVATE_KEY','GOOGLE_SCHEDULE_SPREADSHEET_ID','GOOGLE_WORKS_SPREADSHEET_ID','GOOGLE_SHEETS_ENABLED']
  .every(name=>process.env[name]===undefined);
function snapshot(rows:object[]){
  const keys=Array.from(new Set(rows.flatMap(r=>Object.keys(r)))).filter(k=>k && k!=='category' && k!=='id');
  return [[...keys,'PUBLISH'],...rows.map(r=>[...keys.map(k=>(r as Record<string,string>)[k]??''),true])];
}
async function rows(feed:Feed) {
  if (unset && mode.allowLegacyWhenUnset) return snapshot(legacy[feed]);
  if (process.env.GOOGLE_SHEETS_ENABLED !== 'true') throw Error('Feed disabled');
  return read(feed);
}
const events = cacheFeed(async () => {
  const grid = await rows('events');
  return collectImages('events', project => eventRows(grid, project));
});
const works = cacheFeed(async () => {
  const grid = await rows('works');
  return collectImages('works', project => workRows(grid, project));
});
export async function getEvents() { return (await events())?.items ?? null; }
export async function getWorks() { return (await works())?.items ?? null; }
export async function publishedImage(feed: Feed, key: string) {
  const result = await (feed === 'events' ? events() : works());
  return result?.sources.get('/api/sheet-image/' + feed + '/' + key);
}
