import {Resolver} from 'node:dns/promises';
import {isIPv4} from 'node:net';
import {get} from 'node:https';
import sharp from 'sharp';

const maxBytes = 12 * 1024 * 1024;
const allowedTypes = new Set(['image/jpeg','image/png','image/gif','image/webp','image/avif']);
const resolver = new Resolver({timeout:1800, tries:2});

export function publicAddress(address:string) {
  if (!isIPv4(address)) return false;
  const [a,b,c] = address.split('.').map(Number);
  return !(a === 0 || a === 10 || a === 127 || a >= 224 ||
    (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) || (a === 192 && (b === 168 ||
    (b === 0 && (c === 0 || c === 2)) || (b === 88 && c === 99))) ||
    (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) ||
    (a === 203 && b === 0 && c === 113));
}

async function publicImage(source:string, signal:AbortSignal) {
  const url = new URL(source);
  if (url.protocol !== 'https:' || url.username || url.password || url.port) throw Error('Invalid source');
  const addresses = await resolver.resolve4(url.hostname);
  if (!addresses.length || !addresses.every(publicAddress)) throw Error('Invalid address');
  // Connect to the validated address while preserving TLS hostname verification.
  return new Promise<Buffer>((resolve,reject) => {
    const req = get(url, {agent:false, family:4, signal,
      lookup:(_name,_options,callback) => callback(null,addresses[0],4),
      headers:{Accept:'image/avif,image/webp,image/png,image/jpeg,image/gif'}}, async response => {
      try {
        if (response.statusCode !== 200) throw Error('Image unavailable');
        checkHeaders(response.headers['content-type'], response.headers['content-length']);
        resolve(await boundedBytes(response));
      } catch (error) { response.destroy(); reject(error); }
    });
    req.on('error',reject);
  });
}
function checkHeaders(type:unknown, length:unknown) {
  if (!allowedTypes.has(String(type).split(';')[0].trim().toLowerCase()) || Number(length) > maxBytes)
    throw Error('Unsupported image');
}
async function boundedBytes(stream:AsyncIterable<Uint8Array>) {
  const chunks:Buffer[] = [];
  let total=0;
  for await (const chunk of stream) {
    total += chunk.byteLength;
    if (total > maxBytes) throw Error('Oversized image');
    chunks.push(Buffer.from(chunk));
  }
  return Buffer.concat(chunks,total);
}

async function driveImage(source:string, token:()=>Promise<string>, signal:AbortSignal) {
  const [id,key] = source.slice(6).split('/');
  if (!/^[\w-]{10,200}$/.test(id) || (key && !/^[\w-]{1,200}$/.test(key))) throw Error('Invalid file');
  const headers:Record<string,string> = {Authorization:'Bearer ' + await token()};
  if (key) headers['X-Goog-Drive-Resource-Keys'] = id + '/' + key;
  const response=await fetch('https://www.googleapis.com/drive/v3/files/'+id+'?alt=media&supportsAllDrives=true',
    {headers, redirect:'error', cache:'no-store', signal});
  try {
    if (!response.ok || !response.body) throw Error('Image unavailable');
    checkHeaders(response.headers.get('content-type'),response.headers.get('content-length'));
    return await boundedBytes(response.body as unknown as AsyncIterable<Uint8Array>);
  } finally { if (!response.body?.locked) await response.body?.cancel().catch(()=>{}); }
}
export async function raster(bytes:Buffer, edge:number) {
  const magic=bytes.toString('ascii',0,12);
  const recognized=bytes.subarray(0,3).equals(Buffer.from([255,216,255])) ||
    bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])) ||
    /^GIF8[79]a/.test(magic) || (magic.startsWith('RIFF') && magic.endsWith('WEBP')) ||
    (magic.slice(4,8)==='ftyp' && ['avif','avis'].includes(magic.slice(8)));
  if (!recognized) throw Error('Unsupported file contents');
  return sharp(bytes,{limitInputPixels:40000000,failOn:'error',pages:1}).rotate()
    .resize({width:edge,height:edge,fit:'inside',withoutEnlargement:true}).webp({quality:82}).toBuffer();
}

// Per warm instance. Only encoded display copies are retained, never expired data.
const copies=new Map<string,{data:Buffer|null,expires:number}>();
const inFlight=new Map<string,Promise<Buffer|null>>();
let heldBytes=0;
const slots:Array<()=>void>=[];
let active=0;
async function run<T>(job:()=>Promise<T>) {
  if (active >= 4) await new Promise<void>(resolve=>slots.push(resolve));
  else active++;
  try { return await job(); }
  finally { const next=slots.shift(); if(next) next(); else active--; }
}
export function displayCopy(key:string, source:string, edge:number, token:()=>Promise<string>) {
  const slot=key+'-'+edge;
  const current=copies.get(slot);
  if (current && current.expires>Date.now()) return Promise.resolve(current.data);
  const running=inFlight.get(slot);
  if(running) return running;
  if(inFlight.size>=40) return Promise.resolve(null);
  const next=run(async()=>{
    let data:Buffer|null=null;
    try {
      const signal=AbortSignal.timeout(6500);
      const bytes=source.startsWith('drive:') ? await driveImage(source,token,signal) : await publicImage(source,signal);
      data=await raster(bytes,edge);
    } catch { /* An unavailable individual image is omitted by the UI. */ }
    const old=copies.get(slot);
    if(old) heldBytes-=old.data?.length||0;
    copies.delete(slot);
    copies.set(slot,{data,expires:Date.now()+(data?300000:15000)});
    heldBytes+=data?.length||0;
    while(heldBytes>20*1024*1024 || copies.size>128) {
      const first=copies.keys().next().value!;
      heldBytes-=copies.get(first)?.data?.length||0;
      copies.delete(first);
    }
    return data;
  }).finally(()=>inFlight.delete(slot));
  inFlight.set(slot,next);
  return next;
}
