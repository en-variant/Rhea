'use client';

import { useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import type { RegionId } from '@/lib/schemas';
import { useZoom } from './useZoom';

const regions: Array<{ id: RegionId; label: string; width: string; height: string }> = [
  { id: 'header', label: 'Header', width: '38%', height: '2.5rem' },
  { id: 'hero', label: 'Hero', width: '88%', height: '3.75rem' },
  { id: 'content', label: 'Content', width: '100%', height: '5rem' },
  { id: 'form', label: 'Form', width: '64%', height: '3.75rem' },
  { id: 'footer', label: 'Footer', width: '100%', height: '2.5rem' },
];

interface MiniMapProps {
  region: RegionId;
  seenZoom: boolean;
  onComplete: () => void;
}

export function MiniMap({ region, seenZoom, onComplete }: MiniMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const targetRef = useRef<HTMLDivElement | null>(null);
  const reducedMotion = useReducedMotion() ?? false;
  const zoom = useZoom(containerRef, targetRef, true, seenZoom ? 450 : 700, reducedMotion);

  return (
    <div>
      <p className="mb-2 text-xs text-neutral-700">Typical layout, for orientation. This is not your site.</p>
      <div ref={containerRef} className="relative h-56 overflow-hidden border border-neutral-300 bg-[#f7f5ef]" aria-label="Typical page map">
        <motion.div
          className="absolute left-0 top-0 flex w-full origin-top-left flex-col gap-2 p-3"
          animate={{ x: zoom.transform.x, y: zoom.transform.y, scale: zoom.transform.scale }}
          transition={zoom.transition}
          onAnimationComplete={onComplete}
        >
          {regions.map((item) => (
            <div
              key={item.id}
              ref={(node) => { if (item.id === region) targetRef.current = node; }}
              data-region={item.id}
              className={`flex shrink-0 items-center border bg-neutral-100 px-2 text-xs text-neutral-800 ${item.id === region ? 'border-dotted border-2 border-[#1F4D3A]' : 'border-neutral-300'}`}
              style={{ width: item.width, height: item.height }}
            >
              {item.label}
            </div>
          ))}
        </motion.div>
      </div>
    </div>
  );
}
