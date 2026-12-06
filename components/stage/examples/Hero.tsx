'use client';

import { useState } from 'react';
import type { PreviewProps } from './types';
import { ExampleShell } from './ExampleShell';
import { Picture } from './PreviewVisuals';

export function Hero({ props, compact, forCamera }: PreviewProps) {
  const imageVariant = props.variant === 'image' || props.image === true;
  const [activated, setActivated] = useState(false);
  return (
    <ExampleShell compact={compact} forCamera={forCamera}>
      <section className={`grid min-h-44 items-center gap-4 rounded-lg border border-neutral-300 bg-white p-4 ${imageVariant ? "@sm/example:grid-cols-2" : ""}`} aria-label="Example homepage introduction">
        {imageVariant && <Picture className="min-h-28" label="Image placeholder" />}
        <div className="flex flex-col items-start justify-center gap-3">
          <span className="text-[10px] uppercase tracking-widest text-neutral-500">Introduction</span>
          <h3 className="text-2xl font-semibold leading-tight tracking-tight">Make the first impression count.</h3>
          <p className="text-xs leading-relaxed text-neutral-600">A sample headline and short description introduce the website.</p>
          <button type="button" onClick={() => setActivated(true)} className="rounded-md border border-[#333333] bg-[#333333] px-3 py-2 text-xs font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#333333]">Example button</button>
          <span className="text-xs text-neutral-700" role="status" aria-live="polite">{activated ? 'Example action only.' : ''}</span>
        </div>
      </section>
    </ExampleShell>
  );
}
