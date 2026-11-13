import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { handleContact } from '../lib/contact-handler.ts';
const origin='https://example.com';
const config={SITE_URL:origin,RESEND_API_KEY:'test-only',CONTACT_TO_EMAIL:'recipient@example.com',CONTACT_FROM_EMAIL:'sender@example.com',TURNSTILE_SECRET_KEY:'test-only',TURNSTILE_SITE_KEY:'test-only'};
const body=()=>({name:'Test User',email:'test@example.com',category:'演奏依頼',message:'This is a local mocked test message.',consent:'on',startedAt:Date.now()-10000,token:'fake-test-token'});
const request=(payload=body(),originHeader=origin)=>new Request(origin+'/api/contact',{method:'POST',headers:{origin:originHeader,'Content-Type':'application/json'},body:JSON.stringify(payload)});
describe('Contact endpoint',()=>{
 it('does not expose secrets or recipient in config',async()=>{const r=await handleContact(new Request(origin+'/api/contact'),config);assert.deepEqual(await r.json(),{ready:true,siteKey:'test-only'})});
 it('reports unavailable service instead of false success',async()=>{const r=await handleContact(request(),{SITE_URL:origin});assert.equal(r.status,503)});
 it('rejects a cross-origin submission before sending',async()=>{assert.equal((await handleContact(request(body(),'https://unrelated.example'),config)).status,403)});
 it('rejects malformed and honeypot submissions',async()=>{assert.equal((await handleContact(request({...body(),email:'invalid'}),config)).status,400);assert.equal((await handleContact(request({...body(),website:'spam'}),config)).status,400)});
 it('does not send when CAPTCHA verification fails',async()=>{let calls=0;const fetcher=async()=>{calls++;return Response.json({success:false})};assert.equal((await handleContact(request(),config,fetcher)).status,400);assert.equal(calls,1)});
 it('rejects CAPTCHA solved for a different hostname',async()=>{const fetcher=async()=>Response.json({success:true,hostname:'other.example'});assert.equal((await handleContact(request(),config,fetcher)).status,400)});
 it('reports success only after provider accepts email',async()=>{const calls=[];const fetcher=async(url,opts)=>{calls.push({url,body:JSON.parse(opts.body)});return Response.json(calls.length===1?{success:true,hostname:'example.com',action:'contact'}:{id:'mock-email-id'})};const r=await handleContact(request(),config,fetcher);assert.equal(r.status,200);assert.equal(calls.length,2);assert.equal(calls[1].body.reply_to,'test@example.com');assert.deepEqual(calls[1].body.to,['recipient@example.com'])});
 it('reports provider errors as failures',async()=>{let calls=0;const fetcher=async()=>{calls++;return calls===1?Response.json({success:true,hostname:'example.com',action:'contact'}):Response.json({error:'test'}, {status:500})};assert.equal((await handleContact(request(),config,fetcher)).status,502)});
});
it('allows a configured Vercel preview hostname',async()=>{
 const preview='project-branch.vercel.app';
 const req=new Request(`https://${preview}/api/contact`,{method:'POST',headers:{origin:`https://${preview}`,'content-type':'application/json'},body:JSON.stringify(body())});
 let calls=0;const fetcher=async()=>Response.json(++calls===1?{success:true,hostname:preview,action:'contact'}:{id:'mock'});
 assert.equal((await handleContact(req,{...config,VERCEL_URL:preview},fetcher)).status,200);
});
it('rejects an incorrect Turnstile action before emailing',async()=>{
 let calls=0;const fetcher=async()=>{calls++;return Response.json({success:true,hostname:'example.com',action:'login'})};
 assert.equal((await handleContact(request(),config,fetcher)).status,400);assert.equal(calls,1);
});
it('rejects oversized bodies even without content-length',async()=>{
 assert.equal((await handleContact(request({...body(),message:'a'.repeat(31000)}),config)).status,413);
});
it('rejects unsupported methods and content types',async()=>{
 assert.equal((await handleContact(new Request(origin+'/api/contact',{method:'DELETE'}),config)).status,405);
 const req=new Request(origin+'/api/contact',{method:'POST',headers:{origin,'content-type':'text/plain'},body:'{}'});
 assert.equal((await handleContact(req,config)).status,415);
});
it('rejects missing consent, too-fast submissions and missing tokens',async()=>{
 for(const patch of [{consent:''},{startedAt:Date.now()},{token:''},{name:'A\nB'}])assert.equal((await handleContact(request({...body(),...patch}),config)).status,400);
});
it('handles provider connection errors without false success',async()=>{
 const fetcher=async()=>{throw new Error('mock outage')};
 assert.equal((await handleContact(request(),config,fetcher)).status,502);
});
