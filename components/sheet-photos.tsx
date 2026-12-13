'use client';
import {useEffect,useRef,useState} from 'react';
import dimensions from '@/content/image-dimensions.json';
import {photoSrcSet} from '@/lib/photo-srcset';

function photoURL(src:string,edge:number) {
  return src.startsWith('/api/sheet-image/') ? src+'?w='+edge : src;
}
function candidates(src:string,large:boolean) {
  if(src.startsWith('/api/sheet-image/')) {
    // Sizes describe the bounding box, including portrait and square originals.
    return photoURL(src,large?800:400)+' 1x, '+photoURL(src,large?1600:800)+' 2x';
  }
  const id=src.match(/^\/images\/([\w-]+)-1600\.webp$/)?.[1];
  return id && Object.hasOwn(dimensions,id) ? photoSrcSet(id as keyof typeof dimensions) : undefined;
}

export function SheetPhotos({images,title,large=false}:{images:string[];title:string;large?:boolean}) {
  const [failed,setFailed]=useState<string[]>([]);
  const [selected,setSelected]=useState<string|null>(null);
  const dialog=useRef<HTMLDialogElement>(null);
  const thumbnail=useRef<HTMLImageElement>(null);
  const opener=useRef<HTMLButtonElement>(null);
  const available=images.filter(src=>!failed.includes(src));
  const first=available[0];
  const current=selected && available.includes(selected) ? selected : first;
  const index=available.indexOf(current);
  const showing=Boolean(selected && first);
  useEffect(()=>{
    const el=dialog.current;
    if(!el || !showing) return;
    el.showModal();
    const saved=document.body.style.overflow;
    document.body.style.overflow='hidden';
    return ()=>{ el.close(); document.body.style.overflow=saved; opener.current?.focus({preventScroll:true}); };
  },[showing]);
  function omit(src:string){setFailed(prev=>prev.includes(src)?prev:[...prev,src]);}
  // A small failed response may finish before React attaches its error listener.
  useEffect(()=>{
    const image=thumbnail.current;
    if(first && image?.complete && image.naturalWidth===0) omit(first);
  },[first]);
  function move(step:number){setSelected(available[(index+step+available.length)%available.length]);}
  if(!first) return null;
  return <div className={'sheet-photos'+(large?' sheet-feature':'')}>
    <button type="button" className="sheet-thumb" ref={opener} aria-label={title+'の画像を拡大（'+available.length+'枚）'} onClick={()=>setSelected(first)}>
      <img ref={thumbnail} key={first} src={photoURL(first,large?800:400)} srcSet={candidates(first,large)}
        sizes={first.startsWith('/images/')?(large?'(max-width:700px) 80vw, 35vw':'140px'):undefined}
        alt={title+'の掲載画像'} loading="lazy" decoding="async" onError={()=>omit(first)}/>
      <span className="sheet-count" aria-hidden="true">{available.length>1?'1 / '+available.length:'＋'}</span>
    </button>
    {showing && <dialog ref={dialog} className="sheet-dialog" aria-label={title+'の拡大画像'}
      onCancel={e=>{e.preventDefault();setSelected(null);}}
      onClick={e=>{if(e.target===e.currentTarget)setSelected(null);}}
      onKeyDown={e=>{if(e.key==='ArrowLeft')move(-1);if(e.key==='ArrowRight')move(1);}}>
      <div className="sheet-dialog-inner"><button className="sheet-close" type="button" autoFocus onClick={()=>setSelected(null)}>閉じる ×</button>
        <img key={current} src={photoURL(current,1600)} alt={title+'の掲載画像 '+(index+1)+'枚目'} onError={()=>omit(current)}/>
        <div className="sheet-controls"><span>{title}</span>{available.length>1 && <div>
          <button type="button" aria-label="前の画像" onClick={()=>move(-1)}>←</button>
          <span aria-live="polite">{index+1} / {available.length}</span>
          <button type="button" aria-label="次の画像" onClick={()=>move(1)}>→</button>
        </div>}</div>
      </div>
    </dialog>}
  </div>;
}
