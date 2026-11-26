export type ContactEnv = {
 RESEND_API_KEY?: string; CONTACT_TO_EMAIL?: string; CONTACT_FROM_EMAIL?: string;
 TURNSTILE_SECRET_KEY?: string; TURNSTILE_SITE_KEY?: string;
 SITE_URL?: string; VERCEL_URL?: string;
};
const json=(value:unknown,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export async function handleContact(request:Request,env:ContactEnv,fetcher:typeof fetch=fetch):Promise<Response>{
 const ready=Boolean(env.RESEND_API_KEY&&env.CONTACT_TO_EMAIL&&env.CONTACT_FROM_EMAIL&&env.TURNSTILE_SECRET_KEY&&env.TURNSTILE_SITE_KEY);
 if(request.method==='GET')return json({ready,siteKey:ready?env.TURNSTILE_SITE_KEY:''});
 if(request.method!=='POST')return new Response(null,{status:405,headers:{Allow:'GET, POST'}});
 const origin=request.headers.get('origin');
 const allowedOrigins=[env.SITE_URL,env.VERCEL_URL?`https://${env.VERCEL_URL}`:undefined].filter(Boolean).map(value=>{try{return new URL(value!).origin}catch{return ''}});
 if(!origin||!allowedOrigins.includes(origin))return json({error:'このページから再度お試しください。'},403);
 if(!request.headers.get('content-type')?.includes('application/json'))return json({error:'送信形式が正しくありません。'},415);
 if(Number(request.headers.get('content-length')||0)>30000)return json({error:'入力内容が長すぎます。'},413);
 let raw='';
 try {
  const reader=request.body?.getReader();let size=0;const decoder=new TextDecoder();
  if(reader) { while(true) { const {done,value}=await reader.read();if(done)break;size+=value.byteLength;
   if(size>30000){await reader.cancel();return json({error:'入力内容が長すぎます。'},413)}
   raw+=decoder.decode(value,{stream:true});
  } raw+=decoder.decode(); }
 } catch{return json({error:'入力内容を確認してください。'},400)}
 if(raw.length>25000)return json({error:'入力内容が長すぎます。'},413);
 let body:Record<string,unknown>;try{body=JSON.parse(raw);if(!body||Array.isArray(body)||typeof body!=='object')throw new Error()}catch{return json({error:'入力内容を確認してください。'},400)}
 if(body.website)return json({error:'送信を受け付けられませんでした。'},400);
 const name=typeof body.name==='string'?body.name.trim():'';const email=typeof body.email==='string'?body.email.trim():'';const category=typeof body.category==='string'?body.category:'';const message=typeof body.message==='string'?body.message.trim():'';
 if(!name||name.length>100||/\r|\n/.test(name)||email.length>254||!/^\S+@[^\s@]+\.[^\s@]+$/.test(email)||/[\r\n]/.test(email)||!['演奏依頼','レコーディング','レッスン','その他'].includes(category)||message.length<10||message.length>5000||body.consent!=='on')return json({error:'必須項目とメールアドレスを確認してください。内容は10〜5,000文字でご入力ください。'},400);
 if(typeof body.startedAt!=='number'||!Number.isFinite(body.startedAt)||Date.now()-body.startedAt<3000)return json({error:'入力内容をご確認のうえ、もう一度お試しください。'},400);
 if(!ready)return json({error:'フォームは現在準備中です。InstagramまたはXのDMからお問い合わせください。'},503);
 if(typeof body.token!=='string'||!body.token||body.token.length>2048)return json({error:'スパム対策の認証を完了してください。'},400);
 try {
  const verification=await fetcher('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({secret:env.TURNSTILE_SECRET_KEY,response:body.token}),signal:AbortSignal.timeout(10000)});
  if(!verification.ok)return json({error:'認証に接続できませんでした。再度お試しください。'},502);
  const challenge=await verification.json() as {success:boolean;hostname?:string;action?:string};
  if(!challenge.success||challenge.hostname!==new URL(origin).hostname||challenge.action!=='contact')return json({error:'認証を確認できませんでした。再度お試しください。'},400);
  const result=await fetcher('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${env.RESEND_API_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({from:env.CONTACT_FROM_EMAIL,to:[env.CONTACT_TO_EMAIL],reply_to:email,subject:`【公式サイト / ${category}】${name}`,text:`お名前: ${name}\nメールアドレス: ${email}\nお問い合わせ: ${category}\n\n${message}`}),signal:AbortSignal.timeout(15000)});
  if(!result.ok)return json({error:'送信できませんでした。時間をおいて再度お試しいただくか、SNSのDMからご連絡ください。'},502);
  const delivered=await result.json() as {id?:string};if(!delivered.id)return json({error:'送信結果を確認できませんでした。'},502);
  return json({ok:true});
 } catch {return json({error:'通信に失敗しました。時間をおいて再度お試しいただくか、SNSのDMからご連絡ください。'},502)}
}
