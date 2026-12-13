'use client';

import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { toCanvas } from 'html-to-image';
import { BlockRenderer } from './blocks/BlockRenderer';
import { applyTokensToElement } from './useCanvasTokens';
import { STUDIO_FONT_VARIABLES_CLASS } from '@/lib/studio/fontsLoader';
import type { DesignDoc } from '@/lib/studio/schema';
import type { BriefPreviewImage } from '@/lib/brief-document';
import './canvas.css';

function within<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  return Promise.race([promise, new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(new Error('Design preview capture timed out.')),ms);})]).finally(()=>clearTimeout(timer));
}

// Render the same shared, sanitized Studio blocks (no external photo URLs).
// Splitting tall pages keeps each image readable on a normal Word page.
export async function captureBriefDesign(doc: DesignDoc): Promise<BriefPreviewImage[]> {
  const host=document.createElement('div');
  host.className=STUDIO_FONT_VARIABLES_CLASS;
  host.setAttribute('aria-hidden','true');
  host.inert=true;
  Object.assign(host.style,{position:'fixed',left:'-20000px',top:'0',width:'1100px',pointerEvents:'none'});
  document.body.appendChild(host);
  const root=createRoot(host);
  const images: BriefPreviewImage[]=[];
  try {
    for(const page of doc.pages){
      flushSync(()=>root.render(<div className="studio-canvas" data-edit="false" style={{minHeight:300}}>
        {page.blocks.map(block=><BlockRenderer key={block.id} block={block} context={{pageNames:doc.pages.map(p=>p.name),activePageName:page.name,preview:true}}/>)}
      </div>));
      const target=host.firstElementChild as HTMLElement;
      applyTokensToElement(target,doc.tokens,doc.colorSystem);
      for(const el of target.querySelectorAll<HTMLElement>('.sc-block-wrap')) {el.style.contentVisibility='visible';el.style.containIntrinsicSize='none';}
      if(document.fonts) await within(document.fonts.ready,5000).catch(()=>undefined);
      const height=target.scrollHeight;
      if(!height || height>24000) throw new Error('A design page is too large to capture.');
      const canvas=await within(toCanvas(target,{pixelRatio:1,backgroundColor:doc.tokens.colors.background,skipAutoScale:true}),12000);
      const sliceHeight=Math.floor(canvas.width*1.25);
      if(!canvas.width||!canvas.height||sliceHeight<1) throw new Error('No design preview produced.');
      for(let y=0;y<canvas.height;y+=sliceHeight){
        const slice=document.createElement('canvas');
        slice.width=canvas.width;
        slice.height=Math.min(sliceHeight,canvas.height-y);
        const ctx=slice.getContext('2d');
        if(!ctx)throw new Error('Could not create a design preview.');
        ctx.drawImage(canvas,0,y,slice.width,slice.height,0,0,slice.width,slice.height);
        const url=slice.toDataURL('image/jpeg',0.78);
        if(!url.startsWith('data:image/jpeg;base64,'))throw new Error('Could not encode a design preview.');
        images.push({title:page.name+(y?' (continued)':''),base64:url.split(',')[1],width:slice.width,height:slice.height});
        if(images.length>64)throw new Error('This design has too many preview pages.');
      }
    }
    return images;
  } finally {root.unmount();host.remove();}
}
