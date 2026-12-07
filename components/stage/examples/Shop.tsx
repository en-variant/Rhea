'use client';

import { useState } from 'react';
import type { PreviewProps } from './types';
import { ExampleShell } from './ExampleShell';
import { Picture } from './PreviewVisuals';

export function Shop({ props, compact, forCamera }: PreviewProps) {
  const variant = typeof props.variant === 'string' ? props.variant : 'catalogue';
  const productCount = typeof props.products === 'number' ? Math.max(0, Math.min(8, props.products)) : 4;
  const [cartCount, setCartCount] = useState(0);
  const [cartOpen, setCartOpen] = useState(false);
  const [message, setMessage] = useState('');

  if (variant === 'none') return (
    <ExampleShell compact={compact} forCamera={forCamera}>
      <div className="space-y-3 rounded-lg border border-neutral-300 bg-white p-4">
        <div className="flex items-center justify-between gap-2 text-xs"><strong>EXAMPLE.</strong><span>Home · About · Contact</span></div>
        <Picture className="h-28" />
        <p className="text-lg font-semibold tracking-tight">An informational website</p>
        <p className="text-xs text-neutral-600">Visitors can read about the project and how to get in touch.</p>
        <p className="rounded-md border border-neutral-300 bg-neutral-100 p-2 text-xs font-semibold">No shop</p>
      </div>
    </ExampleShell>
  );

  return (
    <ExampleShell compact={compact} forCamera={forCamera}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-neutral-900">Example catalogue</p>
        {variant === 'checkout' && <button type="button" aria-expanded={cartOpen} aria-controls="example-cart" onClick={() => setCartOpen((open) => !open)} className="rounded-md border border-neutral-400 bg-white px-2 py-1 text-xs text-neutral-900 focus-visible:outline-2 focus-visible:outline-[#333333]">Cart ({cartCount})</button>}
      </div>
      <ul className="grid grid-cols-2 gap-3 @sm/example:grid-cols-4">
        {Array.from({ length: productCount }, (_, index) => (
          <li key={index} className="space-y-2 border border-neutral-300 bg-white p-2">
            <Picture variant="product" className="h-24" label="Image placeholder" />
            <p className="text-xs text-neutral-900">Example product {index + 1}</p>
            {variant === 'checkout' ? (
              <button type="button" onClick={() => { setCartCount((count) => count + 1); setMessage(''); }} className="w-full border border-[#333333] px-2 py-1 text-xs text-[#262626] focus-visible:outline-2 focus-visible:outline-[#333333]">Add to cart</button>
            ) : (
              <button type="button" onClick={() => setMessage('Demo only. A freelancer can discuss a request.')} className="w-full border border-[#333333] px-2 py-1 text-xs text-[#262626] focus-visible:outline-2 focus-visible:outline-[#333333]">Request quote</button>
            )}
          </li>
        ))}
      </ul>
      {variant === 'checkout' && cartOpen && (
        <aside id="example-cart" aria-label="Example cart" className="mt-3 rounded-lg border border-neutral-300 bg-white p-3 text-sm text-neutral-900">
          <p>Example cart: {cartCount} {cartCount === 1 ? 'item' : 'items'}</p>
          <button type="button" onClick={() => setMessage('Demo only. No order was placed.')} className="mt-2 border border-[#333333] px-3 py-2 text-xs text-[#262626] focus-visible:outline-2 focus-visible:outline-[#333333]">Checkout</button>
        </aside>
      )}
      <p className="mt-3 min-h-5 text-xs text-neutral-800" role="status" aria-live="polite">{message}</p>
    </ExampleShell>
  );
}
