const localFile = /^\/images\/[\w-][\w.-]*\.(?:webp|jpe?g|png|gif|avif)$/i;
const driveId = /^[\w-]{10,200}$/;
const resourceKey = /^[\w-]{1,200}$/;

// Return canonical server-side sources. The browser receives only projected paths.
export function imageSources(cell: unknown): string[] {
  if (typeof cell !== 'string') return [];
  const sources = new Set<string>();
  for (const value of cell.slice(0, 32768).split(/[\s、]+|[,;](?=https:\/\/|\/images\/)/i)) {
    const entry = value.replace(/[,;]$/, '');
    if (entry.length > 4096 || !entry) continue;
    if (localFile.test(entry)) sources.add(entry);
    else {
      let url: URL;
      try { url = new URL(entry); } catch { continue; }
      if (url.protocol !== 'https:' || url.username || url.password || url.port) continue;
      if (url.hostname === 'drive.google.com') {
        const file = url.pathname.match(/^\/file\/d\/([\w-]+)(?:\/view|\/preview)?\/?$/)?.[1]
          ?? (['/open','/uc','/thumbnail'].includes(url.pathname) ? url.searchParams.get('id') : '');
        if (!file || !driveId.test(file)) continue;
        const key = url.searchParams.get('resourcekey');
        if (key && !resourceKey.test(key)) continue;
        sources.add('drive:' + file + (key ? '/' + key : ''));
      } else {
        if (!/^(?:[a-z0-9-]+\.)+[a-z][a-z0-9-]*$/i.test(url.hostname)) continue;
        if (/\.(?:localhost|local|internal|test|invalid)$/i.test(url.hostname)) continue;
        if (/\.(?:html?|pdf|svgz?|js|xml|mp4|zip)\/?$/i.test(url.pathname)) continue;
        if (url.hostname==='www.kaufmanmusiccenter.org' && url.pathname.startsWith('/mch/event/')) continue;
        url.hash = '';
        sources.add(url.href);
      }
    }
    if (sources.size === 8) break;
  }
  return [...sources];
}
export type ProjectImages = (sources: string[]) => string[];
export const localImages: ProjectImages = sources => sources.filter(source => localFile.test(source));
