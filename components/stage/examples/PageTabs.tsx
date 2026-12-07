'use client';

import { useId, useMemo, useState } from 'react';
import type { PreviewProps } from './types';
import { ExampleShell } from './ExampleShell';
import { Picture } from './PreviewVisuals';

export function PageTabs({ props, brandWords, compact, forCamera }: PreviewProps) {
  const instanceId = useId();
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
              id={`${instanceId}-page-tab-${index}`}
              type="button"
              role="tab"
              aria-selected={active === index}
              aria-controls={`${instanceId}-panel`}
              onClick={() => setActive(index)}
              className={`border border-b-0 px-3 py-2 text-xs focus-visible:outline-2 focus-visible:outline-[#333333] ${active === index ? 'border-[#333333] bg-white text-neutral-900' : 'border-neutral-300 bg-neutral-100 text-neutral-700'}`}
            >{name}</button>
          ))}
        </div>
        <div id={`${instanceId}-panel`} role="tabpanel" aria-labelledby={`${instanceId}-page-tab-${active}`} className="min-h-36 space-y-2 border border-t-0 border-neutral-300 bg-white p-3">
          <p className="text-xs text-neutral-700">Example page {active + 1}</p>
          <div className="grid items-center gap-3 @sm/example:grid-cols-2">
            <div className="space-y-2"><h4 className="text-xl font-semibold tracking-tight text-neutral-900">{['Welcome to the example', 'About the project', 'Explore services', 'Selected work', 'Get in touch'][active % 5]}</h4><p className="text-xs leading-relaxed text-neutral-600">Illustrative content for this {count === 1 ? 'scrolling page' : 'separate page'}.</p></div>
            <Picture variant={active % 2 ? 'architecture' : 'landscape'} className="h-24" />
          </div>
          {count === 1 && <div className="mt-3 grid gap-2 border-t border-neutral-200 pt-3">
            {['About', 'Services', 'Contact'].map((section, i) => <div key={section} className="flex items-center gap-3 rounded-lg bg-neutral-100 p-3"><span className="font-mono text-xs text-neutral-500">0{i+1}</span><span className="text-sm font-medium">{section}</span><span className="ml-auto text-[10px] text-neutral-500">Same page ↓</span></div>)}
          </div>}
        </div>
      </div>
    </ExampleShell>
  );
}
