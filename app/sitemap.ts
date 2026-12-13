import type { MetadataRoute } from 'next';
import { siteSettings } from '@/lib/site-config';
export default function sitemap(): MetadataRoute.Sitemap {
  const { url, indexable } = siteSettings();
  if (!indexable) return [];
  return ['/', '/profile', '/schedule', '/works', '/gallery', '/lesson', '/contact', '/privacy']
    .map(path => ({ url: new URL(path, url).href }));
}
