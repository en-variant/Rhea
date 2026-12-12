'use client';

import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { Button } from '@/components/ui/AuthPrimitives';
import { BLOCK_CATALOG_MAP, createDefaultBlock } from '@/lib/studio/blocks';
import { FRIENDLY_BLOCKS, PICKER_GROUPS } from '@/lib/studio/copy';
import { canSuggestSection, type LayoutPlan } from '@/lib/studio/plan';
import type { Block, BlockType, Page } from '@/lib/studio/schema';
import { useDesignStore } from '@/lib/studio/store';
import type { Understanding } from '@/lib/studio/understand';
import { BlockRenderer } from './blocks/BlockRenderer';

interface SectionPickerProps {
  open: boolean;
  page: Page;
  storageTooLarge: boolean;
  onSelect: (type: BlockType) => void;
  onClose: () => void;
}

const THUMB_CONTEXT = {
  pageNames: ['Home', 'Menu', 'About', 'Contact'],
  activePageName: 'Home',
  preview: false,
};

const THUMB_BLOCK_CACHE = new Map<BlockType, Block>();

function getThumbBlock(type: BlockType): Block {
  let cached = THUMB_BLOCK_CACHE.get(type);
  if (!cached) {
    cached = createDefaultBlock(type, { siteName: 'Rhea' });
    THUMB_BLOCK_CACHE.set(type, cached);
  }
  return cached;
}

const LiveSectionThumb = memo(function LiveSectionThumb({
  type,
}: {
  type: BlockType;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(
    () => typeof IntersectionObserver === 'undefined',
  );

  useEffect(() => {
    if (visible || typeof IntersectionObserver === 'undefined') return;
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { rootMargin: '120px' },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [visible]);

  const block = useMemo(() => getThumbBlock(type), [type]);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="relative h-24 w-full overflow-hidden rounded-lg border border-forest/15 bg-creamSoft/60"
    >
      {visible ? (
        <div
          className="studio-canvas pointer-events-none origin-top-left"
          style={{
            width: 800,
            transform: 'scale(0.28)',
          }}
        >
          <BlockRenderer block={block} context={THUMB_CONTEXT} />
        </div>
      ) : (
        <div className="h-full w-full bg-creamSoft/40" />
      )}
    </div>
  );
});

export function SectionPicker({
  open,
  page,
  storageTooLarge,
  onSelect,
  onClose,
}: SectionPickerProps) {
  const doc = useDesignStore((s) => s.doc);
  const addPage = useDesignStore((s) => s.addPage);
  const addBlock = useDesignStore((s) => s.addBlock);

  const searchRef = useRef<HTMLInputElement | null>(null);
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [linkedPrompt, setLinkedPrompt] = useState<'checkout' | 'login' | null>(
    null,
  );

  useEffect(() => {
    if (!open) return;
    searchRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        if (linkedPrompt) {
          setLinkedPrompt(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose, linkedPrompt]);

  const suggestedTypes = useMemo(() => {
    const stored = doc?.plan as
      | { understanding?: Understanding; plan?: LayoutPlan }
      | null
      | undefined;
    if (!stored?.plan || !stored?.understanding) return [];
    const pagePlan = stored.plan.pages.find((p) => p.name === page.name);
    if (!pagePlan) return [];
    const excluded = new Set(
      stored.understanding.excluded.map((e) => e.sectionKey),
    );
    const out: BlockType[] = [];
    for (const blk of pagePlan.blocks) {
      const key = blk.sectionKey as BlockType;
      if (
        BLOCK_CATALOG_MAP[key] &&
        canSuggestSection(key, stored.plan.type, excluded) &&
        !page.blocks.some((b) => b.type === key) &&
        !out.includes(key)
      ) {
        out.push(key);
      }
    }
    return out;
  }, [doc?.plan, page.name, page.blocks]);

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PICKER_GROUPS.filter(
      (g) => activeCategory === 'All' || g.label === activeCategory,
    )
      .map((group) => {
        const types = group.types.filter((type) => {
          if (!q) return true;
          const friendly = FRIENDLY_BLOCKS[type];
          const entry = BLOCK_CATALOG_MAP[type];
          const haystack = [
            friendly?.name ?? '',
            friendly?.description ?? '',
            group.label,
            entry?.label ?? '',
            entry?.purpose ?? '',
            ...(entry?.aliases ?? []),
          ]
            .join(' ')
            .toLowerCase();
          return haystack.includes(q);
        });
        return { ...group, types };
      })
      .filter((g) => g.types.length > 0);
  }, [query, activeCategory]);

  if (!open) return null;

  const atPageLimit = page.blocks.length >= 20;

  const handleCardSelect = (type: BlockType) => {
    if (type === 'checkoutForm') {
      const hasCart = doc?.pages.some((p) =>
        p.blocks.some((b) => b.type === 'cart'),
      );
      const hasConfirm = doc?.pages.some((p) =>
        p.blocks.some((b) => b.type === 'orderConfirmation'),
      );
      if (!hasCart || !hasConfirm) {
        setLinkedPrompt('checkout');
        return;
      }
    }
    if (type === 'loginForm') {
      const hasReg = doc?.pages.some((p) =>
        p.blocks.some((b) => b.type === 'registerForm'),
      );
      if (!hasReg) {
        setLinkedPrompt('login');
        return;
      }
    }
    onSelect(type);
  };

  const handleAddCheckoutFlow = () => {
    onSelect('checkoutForm');
    if (doc && !doc.pages.some((p) => p.blocks.some((b) => b.type === 'cart'))) {
      const res = addPage('Cart');
      if (res.ok && res.data) {
        addBlock(res.data.id, 'cart');
      }
    }
    if (
      doc &&
      !doc.pages.some((p) =>
        p.blocks.some((b) => b.type === 'orderConfirmation'),
      )
    ) {
      const res = addPage('Order confirmed');
      if (res.ok && res.data) {
        addBlock(res.data.id, 'orderConfirmation');
      }
    }
    setLinkedPrompt(null);
  };

  const handleAddLoginFlow = () => {
    onSelect('loginForm');
    if (
      doc &&
      !doc.pages.some((p) => p.blocks.some((b) => b.type === 'registerForm'))
    ) {
      const res = addPage('Sign up');
      if (res.ok && res.data) {
        addBlock(res.data.id, 'registerForm');
      }
    }
    setLinkedPrompt(null);
  };

  const renderCard = (type: BlockType) => {
    const friendly = FRIENDLY_BLOCKS[type];
    const entry = BLOCK_CATALOG_MAP[type];
    const count = page.blocks.filter((b) => b.type === type).length;
    const atMax = count >= entry.maxPerPage;
    const disabled = atMax || atPageLimit || storageTooLarge;
    const reason = storageTooLarge
      ? 'Design is too large to save.'
      : atPageLimit
        ? 'Page limit reached.'
        : atMax
          ? entry.maxPerPage === 1
            ? 'Already on this page'
            : `Maximum of ${entry.maxPerPage} per page`
          : null;

    return (
      <div
        key={type}
        className={`flex flex-col justify-between gap-2 rounded-xl border p-3 ${
          disabled
            ? 'border-forest/10 bg-creamSoft/40 opacity-75'
            : 'border-forest/15 bg-white hover:border-forest/40'
        }`}
      >
        <div className="space-y-2">
          <LiveSectionThumb type={type} />
          <div>
            <p className="text-sm font-semibold text-forestDeep">
              {friendly.name}
            </p>
            <p className="text-xs text-forestDeep/75">{friendly.description}</p>
            {reason ? (
              <p className="mt-1 text-[11px] font-medium text-[#B8432F]">
                {reason}
              </p>
            ) : null}
          </div>
        </div>
        <Button
          variant="secondary"
          disabled={disabled}
          aria-label={`Add ${friendly.name}`}
          className="min-h-9! w-full px-3! py-1! text-xs!"
          onClick={() => handleCardSelect(type)}
        >
          Add
        </Button>
      </div>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Add a section"
      className="fixed inset-0 z-50 flex items-center justify-center bg-forestDeep/45 p-4"
    >
      <div className="flex max-h-[85vh] w-full max-w-4xl flex-col rounded-2xl border border-forest/20 bg-cream text-forestDeep shadow-2xl">
        <div className="flex items-center justify-between border-b border-forest/15 px-5 py-4">
          <h2 className="font-display text-xl font-semibold">Add a section</h2>
          <Button
            variant="ghost"
            aria-label="Close section picker"
            className="min-h-11! px-2.5! py-1.5! text-xs!"
            onClick={onClose}
          >
            <X className="h-4 w-4" aria-hidden="true" />
            Close
          </Button>
        </div>

        {/* Search & category chips */}
        <div data-tour="picker-search" className="space-y-3 border-b border-forest/10 px-5 py-3">
          <label className="relative block">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-forestDeep/60"
              aria-hidden="true"
            />
            <input
              ref={searchRef}
              type="search"
              aria-label="Search sections"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search, for example menu, pay or team"
              className="min-h-10 w-full rounded-xl border border-forest/20 bg-white pl-9 pr-3 text-sm text-forestDeep placeholder:text-forestDeep/50"
            />
          </label>

          <div
            className="flex flex-wrap gap-1.5"
            role="tablist"
            aria-label="Section categories"
          >
            {['All', ...PICKER_GROUPS.map((g) => g.label)].map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={activeCategory === cat}
                onClick={() => setActiveCategory(cat)}
                className={`min-h-8 rounded-lg px-2.5 text-xs font-medium cursor-pointer transition-colors ${
                  activeCategory === cat
                    ? 'bg-forest text-cream'
                    : 'bg-white text-forestDeep border border-forest/15 hover:bg-creamSoft'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Linked page prompt (E.6) */}
        {linkedPrompt ? (
          <div className="mx-5 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-forest/25 bg-white p-4 text-xs">
            <p className="font-medium text-forestDeep">
              {linkedPrompt === 'checkout'
                ? 'A checkout needs a cart and a confirmation page. Add them too?'
                : 'Add a sign-up page to go with sign-in?'}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="primary"
                className="min-h-9! px-3! py-1! text-xs!"
                onClick={
                  linkedPrompt === 'checkout'
                    ? handleAddCheckoutFlow
                    : handleAddLoginFlow
                }
              >
                {linkedPrompt === 'checkout' ? 'Add all' : 'Add both'}
              </Button>
              <Button
                variant="secondary"
                className="min-h-9! px-3! py-1! text-xs!"
                onClick={() => {
                  const t =
                    linkedPrompt === 'checkout' ? 'checkoutForm' : 'loginForm';
                  setLinkedPrompt(null);
                  onSelect(t);
                }}
              >
                Just this
              </Button>
            </div>
          </div>
        ) : null}

        <div className="min-h-0 flex-1 overflow-y-auto p-5 space-y-6">
          {query === '' &&
          activeCategory === 'All' &&
          suggestedTypes.length > 0 ? (
            <section>
              <h3 className="mb-2.5 font-mono text-[11px] uppercase tracking-wider text-forest">
                Suggested for this page
              </h3>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {suggestedTypes.map((type) => renderCard(type))}
              </div>
            </section>
          ) : null}

          {filteredGroups.length === 0 ? (
            <p className="py-8 text-center text-sm text-forestDeep/70">
              No sections match “{query}”. Try another word like menu, pay, or
              team.
            </p>
          ) : (
            filteredGroups.map((group) => (
              <section key={group.label}>
                <h3 className="mb-2.5 font-mono text-[11px] uppercase tracking-wider text-forestDeep/70">
                  {group.label}
                </h3>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {group.types.map((type) => renderCard(type))}
                </div>
              </section>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
