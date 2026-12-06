'use client';

import { useMemo, useState } from 'react';
import type { PreviewProps } from './types';
import { ExampleShell } from './ExampleShell';

export function PageTabs({ props, brandWords, compact, forCamera }: PreviewProps) {
  const countValue = typeof props.count === 'number' ? props.count : 1;
  const count = Math.max(1, Math.min(20, Math.floor(countValue)));
  const names = useMemo(() => Array.from({ length: count }, (_, index) => {
    const supplied = brandWords?.pageNames?.[index]?.trim();
    return supplied || `Page ${index + 1}`;
  }), [brandWords?.pageNames, count]);
  const [active, setActive] = useState(0);
  const [customName] = useState(Boolean(brandWords?.pageNames?.length));
  const subpages = props.variant === 'subpages';

  return (
    <ExampleShell compact={compact} forCamera={forCamera}>
      <div>
        <p className="mb-2 text-xs text-neutral-700">{customName ? 'Names from your quoted request' : 'Example names'}</p>
        {subpages && (
          <ul aria-label="Example page tree" className="mb-3 space-y-1 border-l border-neutral-300 pl-3 text-xs text-neutral-700">
            {names.map((name, index) => <li key={name} className={index > 0 ? 'ml-3' : ''}>{name}{index > 0 ? ' (sub-page)' : ''}</li>)}
          </ul>
        )}
        <div role="tablist" aria-label="Example pages" className="flex flex-wrap gap-1 border-b border-neutral-300">
          {names.map((name, index) => (
            <button
              key={`${name}-${index}`}
              id={`page-tab-${index}`}
              type="button"
              role="tab"
              aria-selected={active === index}
              aria-controls="page-example-panel"
              onClick={() => setActive(index)}
              className={`border border-b-0 px-3 py-2 text-xs focus-visible:outline-2 focus-visible:outline-[#1F4D3A] ${active === index ? 'border-[#1F4D3A] bg-white text-neutral-900' : 'border-neutral-300 bg-neutral-100 text-neutral-700'}`}
            >{name}</button>
          ))}
        </div>
        <div id="page-example-panel" role="tabpanel" aria-labelledby={`page-tab-${active}`} className="min-h-36 space-y-2 border border-t-0 border-neutral-300 bg-white p-3">
          <p className="text-xs text-neutral-700">Example page {active + 1}</p>
          <div className="h-4 w-2/3 bg-neutral-200" aria-hidden="true" />
          <div className="h-3 w-full bg-neutral-100" aria-hidden="true" />
          <div className="h-3 w-4/5 bg-neutral-100" aria-hidden="true" />
        </div>
      </div>
    </ExampleShell>
  );
}
