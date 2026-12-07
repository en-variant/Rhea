'use client';

import { useState, type ReactNode } from 'react';
import { BrowserBar } from './PreviewVisuals';

export function ExampleShell({ children, compact, forCamera = false }: { children: ReactNode; compact: boolean; forCamera?: boolean }) {
  const [mobile, setMobile] = useState(false);
  return (
    <div className="space-y-2">
      {!forCamera && (
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="text-neutral-700">Preview width</span>
          <div className="flex gap-1" role="group" aria-label="Preview width">
            {(['Desktop', 'Mobile'] as const).map((label) => (
              <button
                key={label}
                type="button"
                aria-pressed={label === 'Mobile' ? mobile : !mobile}
                onClick={() => setMobile(label === 'Mobile')}
                className={`border px-2 py-1 text-neutral-900 focus-visible:outline-2 focus-visible:outline-[#333333] ${mobile === (label === 'Mobile') ? 'border-neutral-800 bg-neutral-200' : 'border-neutral-300 bg-white'}`}
              >{label}</button>
            ))}
          </div>
        </div>
      )}
      <div className="relative max-w-full overflow-hidden rounded-xl border border-neutral-300 bg-white shadow-sm" style={{ width: mobile ? '320px' : compact ? '100%' : '100%' }}>
        <BrowserBar />
        <div className="@container/example min-w-0 bg-neutral-50 p-3 sm:p-4">{children}</div>
      </div>
      {!forCamera && <p className="text-xs text-neutral-700">Example of this option. Look and style are decided separately.</p>}
    </div>
  );
}
