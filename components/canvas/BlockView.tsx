'use client';

import { Button } from '@/components/ui/Button';


import { useEffect, useRef, type MouseEvent } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Check, CircleDashed, TriangleAlert } from 'lucide-react';
import type { CanvasBlock } from '@/lib/preview/deriveSpec';
import { SkeletonBox, SkeletonLine } from './Skeleton';

interface BlockViewProps {
  block: CanvasBlock;
  active?: boolean;
  pulsing?: boolean;
  onActivate: (block: CanvasBlock) => void;
  onHover: (block: CanvasBlock | null) => void;
  onMouseMove: (event: MouseEvent) => void;
}

export function BlockView({ block, active = false, pulsing = false, onActivate, onHover, onMouseMove }: BlockViewProps) {
  const prefersReduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (active && typeof ref.current?.scrollIntoView === 'function') {
      ref.current.scrollIntoView({ block: 'center', behavior: prefersReduced ? 'instant' : 'smooth' });
    }
  }, [active, prefersReduced]);

  const canOpen = block.state !== 'confirmed';
  const stateLabel = block.state === 'confirmed'
    ? 'Confirmed'
    : block.state === 'suggested'
      ? 'Suggested, not yet confirmed'
      : block.state === 'previewing'
        ? 'Previewing'
        : 'To be confirmed';

  const statusClass = block.state === 'confirmed'
    ? 'border-solid border-[#1F4D3A] bg-[#EEF4EF]'
    : block.state === 'suggested'
      ? 'canvas-hatch border-solid border-[#D9A441]'
      : block.state === 'previewing'
        ? 'canvas-preview border-dotted border-[#1F4D3A] bg-white'
        : 'canvas-dashed border-[#B8432F] bg-[#FFF8F5]';


  return (
    <motion.div
      ref={ref}
      layout
      layoutId={block.id}
      id={block.id}
      data-state={block.state}
      data-topic={block.topicIds.join(' ')}
      transition={prefersReduced ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 34 }}
      animate={pulsing && !prefersReduced ? { scale: 1.015 } : { scale: 1 }}
      className={`w-full border-2 ${statusClass} ${active ? 'ring-2 ring-neutral-950 ring-offset-2' : ''}`}
    >
      <div className="flex min-h-10 items-center justify-between gap-3 border-b border-neutral-300 px-3 py-2">
        <Button
          type="button"
          onMouseEnter={() => onHover(block)}
          onMouseLeave={() => onHover(null)}
          onMouseMove={onMouseMove}
          onFocus={() => onHover(block)}
          onBlur={() => onHover(null)}
          onClick={() => onActivate(block)}
          className="flex min-w-0 flex-1 items-center gap-2 text-left text-neutral-950 focus-visible:outline-2 focus-visible:outline-neutral-950"
        >
          {block.state === 'confirmed' && <Check className="h-4 w-4 shrink-0 text-[#1F4D3A]" aria-hidden="true" />}
          {block.state === 'suggested' && <TriangleAlert className="h-4 w-4 shrink-0 text-[#14352A] canvas-wavy" aria-hidden="true" />}
          {block.state === 'tbc' && <CircleDashed className="h-4 w-4 shrink-0 text-[#B8432F]" aria-hidden="true" />}
          <span className="font-display text-sm font-semibold">{block.label}</span>
          <span className="ml-auto font-mono text-[11px] text-neutral-950">{stateLabel}</span>
        </Button>

        {block.state === 'tbc' && canOpen && (
          <Button
            type="button"
            onClick={() => onActivate(block)}
            className="shrink-0 border border-[#B8432F] bg-white px-2 py-1 text-xs font-semibold text-[#B8432F]"
          >
            Decide
          </Button>
        )}
        {block.state === 'previewing' && (
          <span className="shrink-0 border border-dotted border-[#1F4D3A] bg-white px-2 py-1 text-[10px] font-semibold text-[#14352A]">
            Previewing option {String(block.props?.previewOption ?? '')}
          </span>
        )}
      </div>

      {(block.state === 'confirmed' || block.state === 'previewing') && <div className="w-full bg-white/70 p-3">
        {block.kind === 'header' && (
          <div className="flex min-h-16 items-center justify-between gap-4">
            <SkeletonBox className="h-8 w-28" />
            <div className="flex w-1/2 justify-end gap-2 @max-[520px]/canvas:hidden">
              {[0, 1, 2, 3].map((index) => <SkeletonLine key={index} className="w-12" />)}
            </div>
          </div>
        )}

        {block.kind === 'nav' && (
          <div className="flex min-h-12 items-center justify-end gap-3">
            {Array.from({ length: Number(block.props?.items ?? 3) }, (_, index) => <SkeletonLine key={index} className="w-14 @max-[520px]/canvas:hidden" />)}
            <span className="h-7 w-7 border border-neutral-500 @min-[521px]/canvas:hidden" aria-hidden="true" />
          </div>
        )}

        {block.kind === 'page-tabs' && (
          <div className="flex min-h-12 flex-wrap items-end gap-2">
            {(Array.isArray(block.props?.items) ? block.props.items : []).map((name, index) => (
              <span key={`${name}-${index}`} className="border border-neutral-400 bg-neutral-100 px-3 py-2 text-xs text-neutral-950">{name}</span>
            ))}
          </div>
        )}

        {block.kind === 'form' && (
          <div className="grid gap-3 @md/canvas:grid-cols-2">
            <SkeletonBox className="h-10 w-full" />
            <SkeletonBox className="h-10 w-full" />
            <SkeletonBox className="h-24 w-full @md/canvas:col-span-2" />
          </div>
        )}

        {block.kind === 'blog-cards' && (
          <div className="grid gap-3 @sm/canvas:grid-cols-3">
            {[0, 1, 2].map((index) => <div key={index} className="space-y-2 border border-neutral-300 p-3"><SkeletonBox className="h-20 w-full" /><SkeletonLine /><SkeletonLine className="w-2/3" /></div>)}
          </div>
        )}

        {block.kind === 'product-grid' && (
          <div className="grid grid-cols-2 gap-3 @sm/canvas:grid-cols-4">{[0,1,2,3].map((index)=><SkeletonBox key={index} className="h-24 w-full" />)}</div>
        )}

        {block.kind === 'cart' && <SkeletonBox className="h-10 w-28" />}
        {block.kind === 'tag' && <SkeletonBox className="h-6 w-24" />}
        {block.kind === 'note' && <span className="block text-xs font-medium text-neutral-950">{block.props?.value ? String(block.props.value) : block.label}</span>}
        {block.kind === 'logo' && <div className="grid grid-cols-2 gap-3 @sm/canvas:grid-cols-3">{Array.from({length:Number(block.props?.count??3)},(_,i)=><SkeletonBox key={i} className="aspect-square w-full" />)}</div>}
        {block.kind === 'colour-chips' && <div className="grid grid-cols-5 gap-2">{[0,1,2,3,4].map(i=><SkeletonBox key={i} className="h-12 w-full" />)}</div>}
        {block.kind === 'type-sample' && <div className="space-y-2"><SkeletonBox className="h-10 w-32" /><SkeletonLine className="w-48" /></div>}
        {block.kind === 'file-badges' && <div className="flex flex-wrap gap-2">{(Array.isArray(block.props?.formats)?block.props.formats:['','']).map((format,i)=><span key={`${format}-${i}`} className="border border-neutral-400 px-2 py-1 font-mono text-xs">{format || 'Format'}</span>)}</div>}
      </div>}
    </motion.div>
  );
}
