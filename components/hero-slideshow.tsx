'use client';

import {useEffect, useRef, useState} from 'react';
import dimensions from '@/content/image-dimensions.json';
import {photoSrcSet} from '@/lib/photo-srcset';

const slides = [
  {id: '3', alt: '打楽器を並べたステージでマレットを使って演奏する細野幸一', credit: '© Tomoko Hidaki'},
  {id: 'hero-stage', alt: '暗い舞台の中央で照明を浴びて演奏する細野幸一', credit: '© Tomoko Hidaki'},
  {id: 'hero-concert', alt: '木目のホールで両手にスティックを持って演奏する細野幸一', credit: ''},
  {id: 'hero-mallets', alt: '打楽器に囲まれ、両手にマレットを構える細野幸一', credit: '© Tomoko Hidaki'},
] as const;

function include(indices: number[], index: number) {
  return indices.includes(index) ? indices : [...indices, index];
}

export function HeroSlideshow() {
  const [current, setCurrent] = useState(0);
  const [playing, setPlaying] = useState(false);

  const [visible, setVisible] = useState(false);
  const [requested, setRequested] = useState<number[]>([0]);
  const [loaded, setLoaded] = useState<number[]>([]);
  const [failed, setFailed] = useState<number[]>([]);
  const [due, setDue] = useState(false);
  const firstImage = useRef<HTMLImageElement>(null);
  const currentSettled = loaded.includes(current) || failed.includes(current);
  const next = slides.map((_, offset) => (current + offset + 1) % slides.length)
    .find(index => index !== current && !failed.includes(index));

  useEffect(() => {
    // The first image can finish before this component hydrates.
    const first = firstImage.current;
    if (first?.complete) {
      if (first.naturalWidth) setLoaded(indices => include(indices, 0));
      else setFailed(indices => include(indices, 0));
    }

    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncMotion = () => {
      setDue(false);
      setPlaying(!preference.matches);
    };
    const syncVisibility = () => {
      setDue(false);
      setVisible(!document.hidden);
    };
    syncMotion();
    syncVisibility();
    preference.addEventListener('change', syncMotion);
    document.addEventListener('visibilitychange', syncVisibility);
    return () => {
      preference.removeEventListener('change', syncMotion);
      document.removeEventListener('visibilitychange', syncVisibility);
    };
  }, []);

  useEffect(() => {
    if (!playing || !visible || !currentSettled || next === undefined) return;
    const preload = window.setTimeout(() => {
      if (!document.hidden) setRequested(indices => include(indices, next));
    }, 3000);
    const advance = window.setTimeout(() => {
      if (!document.hidden) setDue(true);
    }, 5000);
    return () => {
      window.clearTimeout(preload);
      window.clearTimeout(advance);
    };
  }, [current, currentSettled, next, playing, visible]);

  useEffect(() => {
    if (due && playing && visible && !document.hidden && next !== undefined && loaded.includes(next)) {
      setDue(false);
      setCurrent(next);
    }
  }, [due, playing, visible, next, loaded]);

  function togglePlayback() {
    setDue(false);
    setPlaying(value => !value);
  }

  return <>
    <figure className="hero-image">
      {slides.map(({id, alt}, index) => requested.includes(index) && (
        <img key={id} ref={index === 0 ? firstImage : undefined} className={index === current ? 'visible-slide' : undefined}
          src={'/images/' + id + '-1600.webp'} srcSet={photoSrcSet(id)} sizes="100vw"
          width={dimensions[id].width} height={dimensions[id].height}
          alt={alt} aria-hidden={index !== current}
          onLoad={() => setLoaded(indices => include(indices, index))}
          onError={() => setFailed(indices => include(indices, index))}
          fetchPriority={index === 0 ? 'high' : 'low'} decoding="async"/>
      ))}
      {slides[current].credit && <figcaption>{slides[current].credit}</figcaption>}
    </figure>
    <button className="hero-playback" type="button" onClick={togglePlayback}
      aria-label={playing ? 'スライドショーを一時停止' : 'スライドショーを再生'}>
      <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" fill="currentColor">
        <path d={playing ? 'M4 2h3v12H4z M10 2h3v12h-3z' : 'M4 2l10 6-10 6z'}/>
      </svg>
    </button>
  </>;
}
