'use client';

import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { AnimatedButtonLabel } from '@/components/AnimatedButtonLabel';
import { Check, Search, X } from 'lucide-react';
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

interface FlyingSheet {
  id: number;
  left: number;
  top: number;
  deltaX: number;
  deltaY: number;
}

interface ArtisticAddPageCardProps {
  template: PageTemplate;
  onAdd: (template: PageTemplate, source: DOMRect) => boolean;
  prefersReducedMotion: boolean;
  disabled: boolean;
}

export function ArtisticAddPageCard({
  template,
  onAdd,
  prefersReducedMotion,
  disabled,
}: ArtisticAddPageCardProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [flyingKey, setFlyingKey] = useState(0);
  const [justAdded, setJustAdded] = useState(false);
  const resetTimerRef = useRef<number | null>(null);
  const isActive = isHovered || isFocused;

  useEffect(
    () => () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    },
    [],
  );

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (!onAdd(template, event.currentTarget.getBoundingClientRect())) return;

    setFlyingKey((key) => key + 1);
    setJustAdded(true);
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
    }
    resetTimerRef.current = window.setTimeout(() => {
      setJustAdded(false);
      resetTimerRef.current = null;
    }, 1200);
  };

  const iconTransition = prefersReducedMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 360, damping: 22 };

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocusCapture={() => setIsFocused(true)}
      onBlurCapture={() => setIsFocused(false)}
      className="flex flex-col justify-between gap-2 rounded-xl border border-forest/15 bg-white p-3.5"
    >
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-semibold text-forestDeep">
            {template.name}
          </span>
          <span className="rounded bg-creamSoft px-1.5 py-0.5 text-[10px] font-medium text-forestDeep/75">
            {template.category}
          </span>
        </div>
        <p className="text-xs text-forestDeep/75">{template.description}</p>
      </div>
      <motion.button
        type="button"
          disabled={disabled}
          aria-label={
            disabled
              ? '12 page limit reached'
              : justAdded
                ? `Added ${template.name} to Pages`
                : `Add ${template.name}`
          }
        onClick={handleClick}
        whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
        className={`relative mt-2 flex min-h-9 w-full cursor-pointer items-center justify-center gap-2.5 overflow-hidden rounded-xl border px-3 py-1 text-xs font-semibold transition-colors duration-200 disabled:cursor-not-allowed ${
          disabled
            ? 'cursor-not-allowed border-forest/15 bg-creamSoft text-forestDeep/50'
            : justAdded
            ? 'border-[#1A4733]'
            : 'border-[#CFC9B6] bg-[#F5F1E4] text-[#0B3B2E] hover:border-[#1A4733] hover:bg-[#EFEADB]'
        }`}
      >
        {justAdded && (
          <motion.span
            key={`ink-${flyingKey}`}
            aria-hidden="true"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{
              duration: prefersReducedMotion ? 0 : 0.38,
              ease: [0.16, 1, 0.3, 1],
            }}
            style={{ transformOrigin: 'left center' }}
            className="absolute inset-0 bg-[#1A4733]"
          />
        )}

        <motion.span
          animate={{
            color: disabled
              ? '#76837B'
              : justAdded
                ? '#FFFFFF'
                : '#0B3B2E',
          }}
          transition={{
            duration: prefersReducedMotion ? 0 : 0.2,
            delay: justAdded && !disabled && !prefersReducedMotion ? 0.18 : 0,
          }}
          className="relative z-10 inline-flex items-center justify-center gap-2.5 whitespace-nowrap"
        >
          <span className="relative inline-flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden" aria-hidden="true">
            <AnimatePresence initial={false} mode="wait">
              {justAdded ? (
                <motion.span
                  key={`check-${flyingKey}`}
                  initial={{ scale: 0.5, rotate: -20, opacity: 0 }}
                  animate={{ scale: 1, rotate: 0, opacity: 1 }}
                  exit={{ scale: 0.5, rotate: 20, opacity: 0 }}
                  transition={
                    prefersReducedMotion
                      ? { duration: 0 }
                      : { type: 'spring', stiffness: 450, damping: 20 }
                  }
                >
                  <Check className="h-4 w-4" strokeWidth={2.5} />
                </motion.span>
              ) : (
                <motion.span
                  key="page-plus"
                  initial={false}
                  exit={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, scale: 0.8 }
                  }
                  transition={{ duration: prefersReducedMotion ? 0 : 0.16 }}
                  className="inline-flex h-5 w-5 items-center justify-center"
                >
                  <svg viewBox="0 0 24 24" className="h-4 w-4 overflow-visible" fill="none">
                    <motion.rect
                      x="5"
                      y="3"
                      width="12"
                      height="16"
                      rx="2"
                      stroke="currentColor"
                      strokeWidth="1.4"
                      strokeOpacity="0.45"
                      animate={
                        isActive
                          ? { rotate: -10, x: -2.5, y: -1 }
                          : { rotate: 0, x: 0, y: 0 }
                      }
                      transition={iconTransition}
                      style={{ transformOrigin: '11px 17px' }}
                    />
                    <motion.g
                      animate={
                        isActive
                          ? { y: -1.8, x: 1.5, rotate: 4 }
                          : { y: 0, x: 0, rotate: 0 }
                      }
                      transition={iconTransition}
                      style={{ transformOrigin: '12px 12px' }}
                    >
                      <rect
                        x="6"
                        y="4"
                        width="12"
                        height="16"
                        rx="2"
                        fill="#F5F1E4"
                        stroke="currentColor"
                        strokeWidth="1.7"
                      />
                      <path
                        d="M12 9.2V14.8M9.2 12H14.8"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                      />
                    </motion.g>
                  </svg>
                </motion.span>
              )}
            </AnimatePresence>
          </span>
          <span className="min-w-0 overflow-hidden whitespace-nowrap">
            <AnimatedButtonLabel
              idleText={disabled ? '12 page limit reached' : `Add ${template.name}`}
              activeText={`Added ${template.name} to Pages`}
              isActive={justAdded && !disabled}
            />
          </span>
        </motion.span>
      </motion.button>
    </div>
  );
}

export function AddPagePicker({
  open,
  pages,
  onClose,
  onAdded,
}: AddPagePickerProps) {
  const addPageFromTemplate = useDesignStore((s) => s.addPageFromTemplate);
  const pageCount = useDesignStore((s) => s.doc?.pages.length ?? pages.length);
  const prefersReducedMotion = useReducedMotion() ?? false;
  const searchRef = useRef<HTMLInputElement | null>(null);
  const modalRef = useRef<HTMLDivElement | null>(null);
  const deckRef = useRef<HTMLDivElement | null>(null);
  const nextFlightIdRef = useRef(0);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>('All');
  const [checkoutPrompt, setCheckoutPrompt] = useState(false);
  const [flyingSheets, setFlyingSheets] = useState<FlyingSheet[]>([]);
  const [deckPulseKey, setDeckPulseKey] = useState(0);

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

  const atLimit = pageCount >= 12;

  const applyTemplate = (tpl: PageTemplate, alsoAddShopFlow = false): boolean => {
    if (atLimit) return false;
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
      return true;
    }
    return false;
  };

  const handleSelect = (tpl: PageTemplate): boolean => {
    if (atLimit) return false;
    if (tpl.id === 'checkout') {
      const names = new Set(pages.map((p) => p.name.toLowerCase()));
      if (!names.has('cart') || !names.has('order confirmed')) {
        setCheckoutPrompt(true);
        return false;
      }
    }
    return applyTemplate(tpl, false);
  };

  const handleCardAdd = (template: PageTemplate, source: DOMRect): boolean => {
    if (!handleSelect(template)) return false;
    if (prefersReducedMotion) return true;

    const modalRect = modalRef.current?.getBoundingClientRect();
    const deckRect = deckRef.current?.getBoundingClientRect();
    if (!modalRect || !deckRect) return true;

    const left = source.left + source.width / 2 - 24 - modalRect.left;
    const top = source.top + source.height / 2 - 28 - modalRect.top;
    const targetLeft = deckRect.left + deckRect.width / 2 - 24 - modalRect.left;
    const targetTop = deckRect.top + deckRect.height / 2 - 28 - modalRect.top;

    setFlyingSheets((sheets) => [
      ...sheets,
      {
        id: nextFlightIdRef.current++,
        left,
        top,
        deltaX: targetLeft - left,
        deltaY: targetTop - top,
      },
    ]);
    return true;
  };

  const handleFlightComplete = (id: number) => {
    setFlyingSheets((sheets) => sheets.filter((sheet) => sheet.id !== id));
    setDeckPulseKey((key) => key + 1);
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
      <div
        ref={modalRef}
        className="relative flex max-h-[85vh] w-full max-w-3xl flex-col rounded-2xl border border-forest/20 bg-cream text-forestDeep shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-forest/15 px-5 py-4">
          <h2 className="font-display text-xl font-semibold">Add a page</h2>
          <motion.div
            ref={deckRef}
            key={deckPulseKey}
            role="status"
            aria-label={`Pages Deck, ${pageCount} ${pageCount === 1 ? 'page' : 'pages'} in deck`}
            initial={
              deckPulseKey > 0 && !prefersReducedMotion
                ? { scale: 0.92, rotate: -2 }
                : false
            }
            animate={
              prefersReducedMotion
                ? { scale: 1, rotate: 0 }
                : { scale: [1, 1.08, 1], rotate: [0, -2, 0] }
            }
            transition={{
              duration: prefersReducedMotion ? 0 : 0.42,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="flex items-center gap-2 rounded-xl border border-forest/15 bg-white px-3 py-2 shadow-sm"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5 shrink-0 text-[#1A4733]"
              fill="none"
              aria-hidden="true"
            >
              <rect
                x="5"
                y="5"
                width="13"
                height="16"
                rx="2"
                stroke="currentColor"
                strokeWidth="1.4"
                transform="rotate(-9 11.5 13)"
              />
              <rect
                x="7"
                y="4"
                width="13"
                height="16"
                rx="2"
                stroke="currentColor"
                strokeWidth="1.4"
                transform="rotate(5 13.5 12)"
              />
              <rect
                x="7"
                y="3"
                width="13"
                height="16"
                rx="2"
                fill="#F6F3EA"
                stroke="currentColor"
                strokeWidth="1.6"
              />
            </svg>
            <span className="text-left leading-tight">
              <span className="block text-[10px] font-bold uppercase tracking-wide text-[#0B3B2E]">
                Pages Deck
              </span>
              <span className="block text-[11px] text-forestDeep/75">
                {pageCount} {pageCount === 1 ? 'page' : 'pages'} in deck
              </span>
            </span>
          </motion.div>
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
            <ArtisticAddPageCard
              key={tpl.id}
              template={tpl}
              onAdd={handleCardAdd}
              prefersReducedMotion={prefersReducedMotion}
              disabled={atLimit}
            />
          ))}
        </div>
        <div className="pointer-events-none absolute inset-0 z-30 overflow-visible" aria-hidden="true">
          <AnimatePresence>
            {flyingSheets.map((sheet) => (
              <motion.div
                key={sheet.id}
                initial={{ opacity: 0.95, x: 0, y: 0, scale: 0.85, rotate: -4 }}
                animate={{
                  opacity: [0.95, 1, 0],
                  x: [0, sheet.deltaX * 0.55 + 12, sheet.deltaX],
                  y: [0, sheet.deltaY * 0.55 - 14, sheet.deltaY],
                  scale: [0.9, 1.04, 0.45],
                  rotate: [-4, 7, -10],
                }}
                transition={{ duration: 0.76, ease: [0.16, 1, 0.3, 1] }}
                onAnimationComplete={() => handleFlightComplete(sheet.id)}
                style={{ left: sheet.left, top: sheet.top }}
                className="pointer-events-none absolute z-30 w-12 rounded-lg border border-[#1A4733] bg-[#F6F3EA] p-1.5 shadow-lg"
              >
                <div className="h-1 w-6 rounded-full bg-[#1A4733]" />
                <div className="mt-1 h-1 w-8 rounded-full bg-[#C54B2F]/60" />
                <div className="mt-1 h-4 w-full rounded-xs bg-[#E6E0CE]" />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
