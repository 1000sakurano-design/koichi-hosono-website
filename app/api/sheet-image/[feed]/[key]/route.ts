import {publishedImage,driveAccessToken} from '@/lib/sheets';
import {displayCopy} from '@/lib/image-delivery';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex'};

export async function GET(request: Request, {params}:{params:Promise<{feed:string;key:string}>}) {
  const {feed,key}=await params;
  const width = new URL(request.url).searchParams.get('w') || '400';
  const missing=()=>new Response(null,{status:404,headers});
  if ((feed!=='events' && feed!=='works') || !/^[a-f0-9]{64}$/.test(key) || !['400','800','1600'].includes(width)) return missing();
  const source=await publishedImage(feed,key);
  if (!source) return missing();
  const data=await displayCopy(key,source,Number(width),driveAccessToken);
  if (!data || await publishedImage(feed,key)!==source) return missing();
  return new Response(new Uint8Array(data),{headers:{...headers,'Content-Type':'image/webp'}});
}
