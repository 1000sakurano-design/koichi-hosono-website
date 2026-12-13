import {createHash} from 'node:crypto';
import type {ProjectImages} from './image-input.ts';

export function collectImages<T extends {images:string[]}>(
  feed: 'events' | 'works', parse: (project: ProjectImages) => T[],
) {
  const sources = new Map<string,string>();
  const items = parse(list => list.map(source => {
    if (source.startsWith('/images/')) return source;
    const key = createHash('sha256').update(source).digest('hex');
    const path = '/api/sheet-image/' + feed + '/' + key;
    sources.set(path, source);
    return path;
  }));
  // A published row can still be excluded by its date or status.
  const visible = new Set(items.flatMap(item => item.images));
  for (const path of sources.keys()) if (!visible.has(path)) sources.delete(path);
  return {items, sources};
}
