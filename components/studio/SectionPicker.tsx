'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Check, Search, X } from 'lucide-react';
import type { MouseEvent } from 'react';
import { AnimatedButtonLabel } from '@/components/AnimatedButtonLabel';
import { Button } from '@/components/ui/AuthPrimitives';
import { BLOCK_CATALOG_MAP } from '@/lib/studio/blocks';
import { FRIENDLY_BLOCKS, PICKER_GROUPS } from '@/lib/studio/copy';
import { canSuggestSection, type LayoutPlan } from '@/lib/studio/plan';
import type { BlockType, Page } from '@/lib/studio/schema';
import { useDesignStore } from '@/lib/studio/store';
import type { Understanding } from '@/lib/studio/understand';
import { SectionThumbSvg } from './SectionThumbSvg';

interface SectionPickerProps {
  open: boolean;
  page: Page;
  storageTooLarge: boolean;
  onSelect: (type: BlockType) => boolean | void;
  onClose: () => void;
}

interface FlyingSection {
  id: number;
  left: number;
  top: number;
  deltaX: number;
  deltaY: number;
  accent: string;
}

interface SectionPickerCardProps {
  type: BlockType;
  disabled: boolean;
  reason: string | null;
  onAdd: (type: BlockType, source: DOMRect) => boolean;
  prefersReducedMotion: boolean;
}

function SectionPickerCard({
  type,
  disabled,
  reason,
  onAdd,
  prefersReducedMotion,
}: SectionPickerCardProps) {
  const friendly = FRIENDLY_BLOCKS[type];
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const resetTimerRef = useRef<number | null>(null);
  const isActive = isHovered || isFocused;

  useEffect(() => () => {
    if (resetTimerRef.current !== null) window.clearTimeout(resetTimerRef.current);
  }, []);

  const handleAdd = (event: MouseEvent<HTMLButtonElement>) => {
    if (disabled || justAdded) return;
    if (!onAdd(type, event.currentTarget.getBoundingClientRect())) return;
    setJustAdded(true);
    if (resetTimerRef.current !== null) window.clearTimeout(resetTimerRef.current);
    resetTimerRef.current = window.setTimeout(() => {
      setJustAdded(false);
      resetTimerRef.current = null;
    }, 780);
  };

  const isDisabled = disabled || justAdded;
  const iconTransition = prefersReducedMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 360, damping: 22 };

  return (
    <motion.div
      onMouseEnter={() => !disabled && setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocusCapture={() => !disabled && setIsFocused(true)}
      onBlurCapture={() => setIsFocused(false)}
      whileHover={disabled || prefersReducedMotion ? undefined : { y: -1, boxShadow: '0 10px 24px -16px rgba(20,53,42,0.28)' }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
      className={`flex flex-col justify-between gap-2 rounded-xl border p-3 ${
        isDisabled
          ? 'cursor-not-allowed border-forest/10 bg-creamSoft/40 opacity-75'
          : 'border-forest/15 bg-white hover:border-forest/40'
      }`}
    >
      <div className="space-y-2">
        <motion.div
          whileHover={disabled || prefersReducedMotion ? undefined : { y: -2, scale: 1.02 }}
          animate={isActive && !disabled && !prefersReducedMotion ? { y: -2, scale: 1.02 } : { y: 0, scale: 1 }}
          transition={iconTransition}
          className="origin-bottom"
        >
          <SectionThumbSvg type={type} />
        </motion.div>
        <div>
          <p className="text-sm font-semibold text-forestDeep">{friendly.name}</p>
          <p className="text-xs text-forestDeep/75">{friendly.description}</p>
          {reason && !justAdded ? (
            <p className="mt-1 text-[11px] font-medium text-[#B8432F]">{reason}</p>
          ) : null}
        </div>
      </div>

      <motion.button
        type="button"
        disabled={isDisabled}
        aria-label={justAdded ? `Added ${friendly.name} to page` : `Add ${friendly.name}`}
        className={`relative mt-2 flex min-h-9 w-full items-center justify-center gap-2 overflow-hidden rounded-xl border px-3 py-1 text-xs font-semibold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest ${
          justAdded
            ? 'border-[#1A4733] bg-[#1A4733] text-white cursor-default'
            : isDisabled
              ? 'border-forest/10 bg-creamSoft/60 text-forestDeep/50 cursor-not-allowed'
              : 'border-[#CFC9B6] bg-[#F5F1E4] text-[#0B3B2E] hover:border-[#1A4733] hover:bg-[#EFEADB] cursor-pointer'
        }`}
        onClick={handleAdd}
        whileTap={isDisabled || prefersReducedMotion ? undefined : { scale: 0.97 }}
      >
        {justAdded && !prefersReducedMotion && (
          <motion.span
            aria-hidden="true"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
            style={{ transformOrigin: 'left center' }}
            className="absolute inset-0 bg-[#1A4733]"
          />
        )}
        <span className="relative z-10 inline-flex min-w-0 items-center justify-center gap-2">
          <span className="relative inline-flex h-4 w-4 shrink-0 items-center justify-center overflow-hidden" aria-hidden="true">
            {justAdded ? (
              <motion.span
                initial={prefersReducedMotion ? false : { scale: 0.5, rotate: -20 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={prefersReducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 450, damping: 20 }}
              >
                <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
              </motion.span>
            ) : !isDisabled ? (
              <svg viewBox="0 0 20 20" className="h-4 w-4 overflow-visible" fill="none">
                <motion.rect
                  x="3"
                  y="3"
                  width="14"
                  height="4.5"
                  rx="1.5"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  animate={isActive ? { y: -1.5 } : { y: 0 }}
                  transition={iconTransition}
                />
                <motion.rect
                  x="3"
                  y="10"
                  width="14"
                  height="7"
                  rx="1.5"
                  fill="#F5F1E4"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  animate={isActive ? { y: 1.5 } : { y: 0 }}
                  transition={iconTransition}
                />
                <path d="M10 11.7V15.3M8.2 13.5H11.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            ) : null}
          </span>
          <span className="min-w-0 overflow-hidden whitespace-nowrap">
            <AnimatedButtonLabel
              idleText={isDisabled && !justAdded ? reason ?? 'Unavailable' : 'Add'}
              activeText="Added to page"
              isActive={justAdded}
            />
          </span>
        </span>
      </motion.button>
    </motion.div>
  );
}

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
  const countBadgeRef = useRef<HTMLDivElement | null>(null);
  const flightIdRef = useRef(0);
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [linkedPrompt, setLinkedPrompt] = useState<'checkout' | 'login' | null>(
    null,
  );
  const [flyingSections, setFlyingSections] = useState<FlyingSection[]>([]);
  const [countPulseKey, setCountPulseKey] = useState(0);
  const prefersReducedMotion = useReducedMotion() ?? false;
  const livePage = doc?.pages.find((entry) => entry.id === page.id) ?? page;

  useEffect(() => {
    if (!open) return;
    searchRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (useDesignStore.getState().ui.tourOpen) return;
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
    const pagePlan = stored.plan.pages.find((p) => p.name === livePage.name);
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
        !livePage.blocks.some((b) => b.type === key) &&
        !out.includes(key)
      ) {
        out.push(key);
      }
    }
    return out;
  }, [doc?.plan, livePage.name, livePage.blocks]);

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

  const atPageLimit = livePage.blocks.length >= 24;

  const handleCardSelect = (type: BlockType, source: DOMRect): boolean => {
    if (type === 'checkoutForm') {
      const hasCart = doc?.pages.some((p) =>
        p.blocks.some((b) => b.type === 'cart'),
      );
      const hasConfirm = doc?.pages.some((p) =>
        p.blocks.some((b) => b.type === 'orderConfirmation'),
      );
      if (!hasCart || !hasConfirm) {
        setLinkedPrompt('checkout');
        return false;
      }
    }
    if (type === 'loginForm') {
      const hasReg = doc?.pages.some((p) =>
        p.blocks.some((b) => b.type === 'registerForm'),
      );
      if (!hasReg) {
        setLinkedPrompt('login');
        return false;
      }
    }
    if (onSelect(type) === false) return false;

    setCountPulseKey((key) => key + 1);
    if (!prefersReducedMotion) {
      const sourceX = source.left + source.width / 2;
      const sourceY = source.top + source.height / 2;
      const target = countBadgeRef.current?.getBoundingClientRect();
      if (target) {
        const targetX = target.left + target.width / 2;
        const targetY = target.top + target.height / 2;
        setFlyingSections((sections) => [
          ...sections,
          {
            id: flightIdRef.current++,
            left: sourceX,
            top: sourceY,
            deltaX: targetX - sourceX,
            deltaY: targetY - sourceY,
            accent: type === 'announcementBar' ? '#B93822' : '#1A4733',
          },
        ]);
      }
    }
    return true;
  };

  const handleFlightComplete = (id: number) => {
    setFlyingSections((sections) => sections.filter((section) => section.id !== id));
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
    const entry = BLOCK_CATALOG_MAP[type];
    const count = livePage.blocks.filter((b) => b.type === type).length;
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
      <SectionPickerCard
        key={type}
        type={type}
        disabled={disabled}
        reason={reason}
        prefersReducedMotion={prefersReducedMotion}
        onAdd={handleCardSelect}
      />
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Add a section"
      onClick={(e) => {
        if ((e.target as Element | null)?.closest?.('[data-tour-root], [data-tour-ui="true"]')) return;
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-start justify-center bg-forestDeep/45 px-4 pt-[8vh]"
    >
      {flyingSections.map((section) => (
        <motion.div
          key={section.id}
          aria-hidden="true"
          initial={{ x: 0, y: 0, opacity: 0.95, scale: 0.9, rotate: -3 }}
          animate={{
            x: [0, section.deltaX * 0.48, section.deltaX],
            y: [0, section.deltaY * 0.42 - 34, section.deltaY],
            opacity: [0.95, 1, 0],
            scale: [0.9, 1.04, 0.42],
            rotate: [-3, 5, -8],
          }}
          transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
          onAnimationComplete={() => handleFlightComplete(section.id)}
          className="pointer-events-none fixed z-[80] w-20 rounded-lg border border-[#1A4733]/35 bg-[#FAF7EE] p-1.5 shadow-lg"
          style={{ left: section.left - 32, top: section.top - 22 }}
        >
          <div className="h-2.5 w-full rounded-xs" style={{ backgroundColor: section.accent }} />
          <div className="mt-1 h-1 w-10 rounded-full bg-[#C9C3B0]" />
        </motion.div>
      ))}

      <div className="flex h-[min(78vh,720px)] w-full max-w-4xl flex-col rounded-2xl border border-forest/20 bg-cream text-forestDeep shadow-2xl">
        <div className="flex items-center justify-between border-b border-forest/15 px-5 py-4">
          <div className="flex items-center gap-3">
            <h2 className="font-display text-xl font-semibold">Add a section</h2>
            <motion.div
              ref={countBadgeRef}
              key={countPulseKey}
              role="status"
              aria-label={`${livePage.blocks.length} sections on page`}
              initial={countPulseKey > 0 && !prefersReducedMotion ? { scale: 0.9 } : false}
              animate={
                prefersReducedMotion
                  ? { scale: 1 }
                  : countPulseKey > 0
                    ? { scale: [1, 1.12, 1] }
                    : { scale: 1 }
              }
              transition={{ duration: prefersReducedMotion ? 0 : 0.42, ease: [0.16, 1, 0.3, 1] }}
              className="rounded-full border border-[#1A4733]/20 bg-white px-3 py-1.5 font-mono text-[11px] font-medium text-[#1A4733] shadow-sm"
            >
              {livePage.blocks.length} sections on page
            </motion.div>
          </div>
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

        <div
          data-tour="picker-results"
          className="min-h-0 flex-1 overflow-y-auto p-5 space-y-6"
        >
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
