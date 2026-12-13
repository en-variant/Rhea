'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { FilePlus, Search, X } from 'lucide-react';
import { Button } from '@/components/ui/AuthPrimitives';
import {
  PAGE_TEMPLATES,
  PAGE_TEMPLATE_CATEGORIES,
  type PageTemplate,
} from '@/lib/studio/pageTemplates';
import type { BlockType, Page } from '@/lib/studio/schema';
import { useDesignStore } from '@/lib/studio/store';

interface AddPagePickerProps {
  open: boolean;
  pages: Page[];
  onClose: () => void;
  onAdded?: (name: string) => void;
}

export function AddPagePicker({
  open,
  pages,
  onClose,
  onAdded,
}: AddPagePickerProps) {
  const addPageFromTemplate = useDesignStore((s) => s.addPageFromTemplate);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>('All');
  const [checkoutPrompt, setCheckoutPrompt] = useState(false);

  useEffect(() => {
    if (!open) return;
    const id = window.setTimeout(() => searchRef.current?.focus(), 20);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PAGE_TEMPLATES.filter((t) => {
      if (category !== 'All' && t.category !== category) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
      );
    });
  }, [query, category]);

  if (!open) return null;

  const atLimit = pages.length >= 12;

  const applyTemplate = (tpl: PageTemplate, alsoAddShopFlow = false) => {
    if (atLimit) return;
    const res = addPageFromTemplate(tpl.name, tpl.sections);
    if (res.ok && alsoAddShopFlow) {
      const existingNames = new Set(pages.map((p) => p.name.toLowerCase()));
      if (!existingNames.has('cart')) {
        addPageFromTemplate('Cart', ['header', 'cart', 'footer'] as BlockType[]);
      }
      if (!existingNames.has('order confirmed')) {
        addPageFromTemplate('Order confirmed', [
          'header',
          'orderConfirmation',
          'footer',
        ] as BlockType[]);
      }
    }
    if (res.ok) {
      onAdded?.(res.data?.name ?? tpl.name);
      onClose();
    }
  };

  const handleSelect = (tpl: PageTemplate) => {
    if (atLimit) return;
    if (tpl.id === 'checkout') {
      const names = new Set(pages.map((p) => p.name.toLowerCase()));
      if (!names.has('cart') || !names.has('order confirmed')) {
        setCheckoutPrompt(true);
        return;
      }
    }
    applyTemplate(tpl, false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Add a page"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-forestDeep/45 p-4"
    >
      <div className="flex max-h-[85vh] w-full max-w-3xl flex-col rounded-2xl border border-forest/20 bg-cream text-forestDeep shadow-2xl">
        <div className="flex items-center justify-between border-b border-forest/15 px-5 py-4">
          <h2 className="font-display text-xl font-semibold">Add a page</h2>
          <Button
            variant="ghost"
            onClick={onClose}
            aria-label="Close"
            className="min-h-10! px-3!"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            Close
          </Button>
        </div>

        <div className="space-y-3 border-b border-forest/10 px-5 py-3">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-forestDeep/50"
              aria-hidden="true"
            />
            <input
              ref={searchRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search page templates..."
              aria-label="Search page templates"
              className="w-full rounded-xl border border-forest/20 bg-white py-2 pl-9 pr-3 text-xs text-forestDeep placeholder:text-forestDeep/50 focus-visible:outline-2 focus-visible:outline-forest"
            />
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Page categories">
            {(['All', ...PAGE_TEMPLATE_CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-full px-3 py-1 text-xs font-medium cursor-pointer ${
                  category === cat
                    ? 'bg-forest text-cream'
                    : 'bg-creamSoft text-forestDeep hover:bg-forest/10'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {checkoutPrompt ? (
          <div className="mx-5 mt-4 rounded-xl border border-forest/25 bg-creamSoft/70 p-4 text-xs space-y-3">
            <p className="font-semibold text-forestDeep">
              Also add Cart and Order confirmed?
            </p>
            <p className="text-forestDeep/80">
              A checkout page usually follows Cart and leads to Order confirmed.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="primary"
                className="min-h-9! px-3! py-1! text-xs!"
                onClick={() => {
                  const tpl = PAGE_TEMPLATES.find((t) => t.id === 'checkout');
                  if (tpl) applyTemplate(tpl, true);
                }}
              >
                Also add Cart and Order confirmed
              </Button>
              <Button
                variant="secondary"
                className="min-h-9! px-3! py-1! text-xs!"
                onClick={() => {
                  const tpl = PAGE_TEMPLATES.find((t) => t.id === 'checkout');
                  if (tpl) applyTemplate(tpl, false);
                }}
              >
                Just Checkout
              </Button>
            </div>
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-3 overflow-y-auto p-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((tpl) => (
            <div
              key={tpl.id}
              className="flex flex-col justify-between gap-2 rounded-xl border border-forest/15 bg-white p-3.5"
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-forestDeep">
                    {tpl.name}
                  </span>
                  <span className="rounded bg-creamSoft px-1.5 py-0.5 text-[10px] font-medium text-forestDeep/75">
                    {tpl.category}
                  </span>
                </div>
                <p className="text-xs text-forestDeep/75">{tpl.description}</p>
              </div>
              <Button
                variant="secondary"
                disabled={atLimit}
                className="min-h-9! w-full px-3! py-1! text-xs!"
                onClick={() => handleSelect(tpl)}
              >
                <FilePlus className="h-3.5 w-3.5" aria-hidden="true" />
                {atLimit ? '12 page limit reached' : `Add ${tpl.name}`}
              </Button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
