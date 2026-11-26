import type { MetadataRoute } from 'next';
import { siteSettings } from '@/lib/site-config';
export default function robots(): MetadataRoute.Robots {
  const { url, indexable } = siteSettings();
  return indexable
    ? { rules: { userAgent: '*', allow: '/', disallow: '/api/' }, sitemap: new URL('/sitemap.xml', url).href }
    : { rules: { userAgent: '*', disallow: '/' } };
}
