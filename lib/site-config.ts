export type SiteEnvironment = {
  SITE_URL?: string;
  SITE_PUBLIC?: string;
  VERCEL_ENV?: string;
  VERCEL_PROJECT_PRODUCTION_URL?: string;
};

export function siteSettings(env: SiteEnvironment = {
  SITE_URL: process.env.SITE_URL, SITE_PUBLIC: process.env.SITE_PUBLIC,
  VERCEL_ENV: process.env.VERCEL_ENV, VERCEL_PROJECT_PRODUCTION_URL: process.env.VERCEL_PROJECT_PRODUCTION_URL,
}) {
  const raw = env.SITE_URL?.trim() || (env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000');
  const url = new URL(raw);
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.search || url.hash || url.pathname !== '/') {
    throw new Error('SITE_URL must be an origin such as https://your-domain.com, without a path, query, or credentials.');
  }
  const indexable = env.SITE_PUBLIC === 'true' && (!env.VERCEL_ENV || env.VERCEL_ENV === 'production');
  if (indexable && (!env.SITE_URL || url.protocol !== 'https:' || ['localhost', '127.0.0.1'].includes(url.hostname))) {
    throw new Error('Set SITE_URL to your real HTTPS production origin before enabling SITE_PUBLIC=true.');
  }
  return { url, indexable };
}
