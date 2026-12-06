'use client';

import { useState } from 'react';
import type { PreviewProps } from './types';
import { ExampleShell } from './ExampleShell';

export function Hero({ props, compact, forCamera }: PreviewProps) {
  const imageVariant = props.variant === 'image' || props.image === true;
  const [activated, setActivated] = useState(false);
  return (
    <ExampleShell compact={compact} forCamera={forCamera}>
      <section className="grid min-h-44 gap-4 border border-neutral-300 bg-white p-4 @sm/example:grid-cols-2" aria-label="Example homepage introduction">
        {imageVariant && <div className="flex min-h-28 items-center justify-center bg-neutral-200 text-sm text-neutral-700" role="img" aria-label="Image placeholder">Image</div>}
        <div className="flex flex-col items-start justify-center gap-3">
          <div className="h-5 w-3/4 bg-neutral-200" aria-hidden="true" />
          <div className="h-3 w-full bg-neutral-100" aria-hidden="true" />
          <div className="h-3 w-2/3 bg-neutral-100" aria-hidden="true" />
          <button type="button" onClick={() => setActivated(true)} className="border border-[#1F4D3A] bg-[#1F4D3A] px-3 py-2 text-xs font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4D3A]">Example button</button>
          <span className="text-xs text-neutral-700" role="status" aria-live="polite">{activated ? 'Example action only.' : ''}</span>
        </div>
      </section>
    </ExampleShell>
  );
}
