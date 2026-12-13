import dimensions from '@/content/image-dimensions.json';

export function photoSrcSet(id: keyof typeof dimensions) {
  const {smallWidth, width} = dimensions[id];
  return '/images/' + id + '-720.webp ' + smallWidth + 'w, /images/' + id + '-1600.webp ' + width + 'w';
}
