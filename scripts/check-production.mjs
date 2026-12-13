// Runs the real Next.js production server locally. Never sends an email.
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { siteSettings } from '../lib/site-config.ts';
import nextEnv from '@next/env';
nextEnv.loadEnvConfig(process.cwd(), false);
// Explicit empty values below keep real credentials out of this smoke test.
const socket=createServer();
await new Promise(resolve=>socket.listen(0,'127.0.0.1',resolve));
const port=socket.address().port;
await new Promise(resolve=>socket.close(resolve));
const base=`http://127.0.0.1:${port}`;
const server=spawn(process.execPath,['node_modules/next/dist/bin/next','start','--hostname','127.0.0.1','--port',String(port)],{
 stdio:['ignore','pipe','pipe'],env:{...process.env,RESEND_API_KEY:'',CONTACT_TO_EMAIL:'',CONTACT_FROM_EMAIL:'',TURNSTILE_SECRET_KEY:'',NEXT_PUBLIC_TURNSTILE_SITE_KEY:''}
});
let logs='';server.stdout.on('data',x=>logs+=x);server.stderr.on('data',x=>logs+=x);
const {url:canonical,indexable}=siteSettings();
const routes=['/','/profile','/schedule','/works','/gallery','/lesson','/contact','/privacy'];
const htmls=new Map();
let checks=0;
async function get(path,status=200){const r=await fetch(new URL(path,base));assert.equal(r.status,status,path);checks++;return r}
try {
 let ready=false;
 for(let i=0;i<150;i++){try{await fetch(base);ready=true;break}catch{if(server.exitCode!==null)break;await new Promise(r=>setTimeout(r,100))}}
 assert.ok(ready,logs);
 for(const path of routes){
  const html=await (await get(path)).text();htmls.set(path,html);
  assert.match(html,/<html[^>]*lang="ja"/);
  assert.match(html,/<title>[^<]+<\/title>/);
  assert.match(html,/<meta name="description" content="[^"]+"/);
  const canon=html.match(/<link rel="canonical" href="([^"]+)"/);assert.ok(canon,'Canonical is present');assert.equal(new URL(canon[1]).href,new URL(path,canonical).href);
  assert.ok(html.includes(`${canonical.origin}/images/og.jpg`),'Absolute OGP URL: '+path);
  assert.match(html,indexable?/<meta name="robots" content="index, follow"/:/<meta name="robots" content="noindex, nofollow"/);
  assert.ok(!html.includes('chatgpt.site'),'Sites URL must be absent');
 }
 // Resolve all local links, local fragment targets, CSS/JS and image assets in rendered HTML.
 const local=new Set();let anchors=0;
 for(const [page,html] of htmls){
  for(const match of html.matchAll(/\b(?:href|src)="([^"]+)"/g)){
   const href=match[1].replaceAll('&amp;','&');
   if(!href.startsWith('/')&&!href.startsWith('#'))continue;
   const target=new URL(href,new URL(page,base));local.add(target.pathname+target.search);
   if(target.hash&&htmls.has(target.pathname)){
    assert.ok(htmls.get(target.pathname).includes(`id="${decodeURIComponent(target.hash.slice(1))}"`),href);anchors++;
   }
  }
 }
 for(const path of local)await get(path);
 for(const file of await readdir('public/images'))await get('/images/'+file);
 for(const file of await readdir('public/fonts'))if(file.endsWith('.woff2')){
  const r=await get('/fonts/'+file);assert.equal(Buffer.from(await r.arrayBuffer()).subarray(0,4).toString(),'wOF2');
 }
 const fonts=await readFile('app/fonts.css','utf8');
 for(const m of fonts.matchAll(/url\(([^)]+)\)/g)){assert.ok(m[1].startsWith('/fonts/'));await readFile('public'+m[1]);}
 await get('/favicon.svg');
 await get('/google2533d59031b5483d.html');
 for(const invalid of ['/no-such-page','/__proto__','/constructor'])await get(invalid,404);
 const robots=await (await get('/robots.txt')).text();
 const sitemap=await (await get('/sitemap.xml')).text();
 if(indexable){
  assert.ok(robots.includes('Allow: /'));assert.ok(robots.includes(`${canonical.origin}/sitemap.xml`));
  for(const path of routes)assert.ok(sitemap.includes(`<loc>${new URL(path,canonical).href}</loc>`));
 }else{assert.ok(robots.includes('Disallow: /'));assert.ok(!sitemap.includes('<loc>'))}
 const config=await(await get('/api/contact')).json();assert.deepEqual(config,{ready:false,siteKey:''});
 const payload={name:'Local test',email:'test@example.com',category:'演奏依頼',message:'Local smoke test; providers are disabled.',consent:'on',startedAt:Date.now()-10000,token:'not-a-real-token'};
 const post=await fetch(base+'/api/contact',{method:'POST',headers:{'content-type':'application/json',origin:canonical.origin},body:JSON.stringify(payload)});
 assert.equal(post.status,503);checks++;
 const foreign=await fetch(base+'/api/contact',{method:'POST',headers:{'content-type':'application/json',origin:'https://foreign.example'},body:'{}'});
 assert.equal(foreign.status,403);checks++;
 console.log(`PASS: ${routes.length} pages; ${checks} HTTP checks; ${anchors} local anchors; all images/fonts; canonical/OGP/robots/sitemap/favicon; unavailable-form and foreign-origin rejection. No email sent.`);
} catch(error){console.error(logs);throw error}
finally {server.kill('SIGTERM');}
