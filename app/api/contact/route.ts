import { handleContact, type ContactEnv } from '@/lib/contact-handler';
import { siteSettings } from '@/lib/site-config';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;
function config(): ContactEnv {
  return {
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    CONTACT_TO_EMAIL: process.env.CONTACT_TO_EMAIL,
    CONTACT_FROM_EMAIL: process.env.CONTACT_FROM_EMAIL,
    TURNSTILE_SECRET_KEY: process.env.TURNSTILE_SECRET_KEY,
    TURNSTILE_SITE_KEY: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
    SITE_URL: siteSettings().url.origin,
    VERCEL_URL: process.env.VERCEL_ENV === 'preview' ? process.env.VERCEL_URL : undefined,
  };
}
export async function GET(request: Request) { return handleContact(request, config()); }
export async function POST(request: Request) { return handleContact(request, config()); }
