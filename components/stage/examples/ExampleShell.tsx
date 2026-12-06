'use client';

import { useState, type ReactNode } from 'react';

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
                className={`border px-2 py-1 text-neutral-900 focus-visible:outline-2 focus-visible:outline-[#1F4D3A] ${mobile === (label === 'Mobile') ? 'border-[#1F4D3A] bg-[#EEF4EF]' : 'border-neutral-300 bg-white'}`}
              >{label}</button>
            ))}
          </div>
        </div>
      )}
      <div className="@container/example relative max-w-full border border-neutral-300 bg-[#f7f5ef] p-3" style={{ width: mobile ? '390px' : compact ? '100%' : '100%' }}>
        {children}
      </div>
      {!forCamera && <p className="text-xs text-neutral-700">Example of this option. Look and style are decided separately.</p>}
    </div>
  );
}
