'use client';

import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { Button } from '@/components/ui/AuthPrimitives';
import { BLOCK_CATALOG_MAP } from '@/lib/studio/blocks';
import { COACH_MESSAGES, FRIENDLY_BLOCKS } from '@/lib/studio/copy';
import type {
  Block,
  BlockBackground,
  BlockSpacing,
  Page,
} from '@/lib/studio/schema';
import { useDesignStore } from '@/lib/studio/store';
import { KineticActionButton } from './KineticAction';

interface SectionCardProps {
  page: Page;
  block: Block;
  gradientEnabled: boolean;
  docked?: boolean;
  fullscreen?: boolean;
  onToggleFullscreen?: () => void;
  onClose: () => void;
  onDeleteWithToast: (pageId: string, blockId: string, friendlyName: string) => void;
}

const TEXT_PROPS_BY_TYPE: Partial<
  Record<
    Block['type'],
    Array<{ key: string; label: string; max: number; multiline?: boolean }>
  >
> = {
  header: [
    { key: 'siteName', label: 'Site name', max: 30 },
    { key: 'ctaLabel', label: 'Button text', max: 20 },
  ],
  hero: [
    { key: 'headline', label: 'Headline', max: 80 },
    { key: 'subtext', label: 'Subtext', max: 200, multiline: true },
    { key: 'primaryLabel', label: 'Main button', max: 24 },
    { key: 'secondaryLabel', label: 'Second button', max: 24 },
  ],
  text: [
    { key: 'heading', label: 'Heading', max: 60 },
    { key: 'body', label: 'Body text', max: 600, multiline: true },
  ],
  features: [{ key: 'heading', label: 'Heading', max: 60 }],
  contactForm: [
    { key: 'heading', label: 'Heading', max: 60 },
    { key: 'submitLabel', label: 'Button text', max: 20 },
  ],
  loginForm: [
    { key: 'heading', label: 'Heading', max: 40 },
    { key: 'submitLabel', label: 'Button text', max: 20 },
    { key: 'altLabel', label: 'Second link', max: 30 },
  ],
  registerForm: [
    { key: 'heading', label: 'Heading', max: 40 },
    { key: 'submitLabel', label: 'Button text', max: 20 },
  ],
  newsletter: [
    { key: 'heading', label: 'Heading', max: 60 },
    { key: 'buttonLabel', label: 'Button text', max: 20 },
  ],
  ctaBanner: [
    { key: 'heading', label: 'Heading', max: 80 },
    { key: 'subtext', label: 'Subtext', max: 160, multiline: true },
    { key: 'buttonLabel', label: 'Button text', max: 24 },
  ],
  gallery: [{ key: 'heading', label: 'Heading', max: 60 }],
  blogList: [{ key: 'heading', label: 'Heading', max: 60 }],
  shopGrid: [
    { key: 'heading', label: 'Heading', max: 60 },
    { key: 'buttonLabel', label: 'Button text', max: 24 },
  ],
  footer: [
    { key: 'siteName', label: 'Site name', max: 30 },
    { key: 'copyright', label: 'Copyright line', max: 60 },
  ],
};

export function SectionCard({
  page,
  block,
  gradientEnabled,
  docked = false,
  fullscreen = false,
  onToggleFullscreen,
  onClose,
  onDeleteWithToast,
}: SectionCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const updateBlockProps = useDesignStore((s) => s.updateBlockProps);
  const setVariant = useDesignStore((s) => s.setVariant);
  const moveBlock = useDesignStore((s) => s.moveBlock);
  const duplicateBlock = useDesignStore((s) => s.duplicateBlock);
  const applyToAllPages = useDesignStore((s) => s.applyToAllPages);
  const setCoachMessage = useDesignStore((s) => s.setCoachMessage);

  const [moreOpen, setMoreOpen] = useState(false);
  const [applyAll, setApplyAll] = useState(true);

  useEffect(() => {
    headingRef.current?.focus();
  }, [block.id]);

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (cardRef.current?.contains(target)) return;
      if (target.closest?.('.sc-block-wrap')) return;
      if (target.closest?.('[data-tour-ui="true"]')) return;
      if (useDesignStore.getState().ui.tourOpen) return;
      onClose();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (useDesignStore.getState().ui.tourOpen) return;
        e.stopImmediatePropagation();
        e.stopPropagation();
        onClose();
      }
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  const friendly = FRIENDLY_BLOCKS[block.type];
  const entry = BLOCK_CATALOG_MAP[block.type];
  const textFields = (TEXT_PROPS_BY_TYPE[block.type] ?? []).slice(0, 4);
  const isHeaderOrFooter = block.type === 'header' || block.type === 'footer';
  const blockIdx = page.blocks.findIndex((b) => b.id === block.id);
  const typeCount = page.blocks.filter((b) => b.type === block.type).length;
  const canDuplicate = page.blocks.length < 24 && typeCount < entry.maxPerPage;

  const handlePropEdit = (key: string, val: string) => {
    if (isHeaderOrFooter && applyAll) {
      applyToAllPages(block.type as 'header' | 'footer', {
        props: { [key]: val },
      });
      return;
    }
    const res = updateBlockProps(page.id, block.id, { [key]: val }, `sc-${key}`);
    if (res.ok) {
      setCoachMessage(COACH_MESSAGES.sectionUpdated(friendly.name));
    }
  };

  const handleLayoutChange = (layoutKey: string) => {
    if (isHeaderOrFooter && applyAll) {
      applyToAllPages(block.type as 'header' | 'footer', {
        variant: layoutKey,
      });
      return;
    }
    setVariant(page.id, block.id, layoutKey);
  };

  return (
    <div
      ref={cardRef}
      role="dialog"
      aria-modal="false"
      aria-label={friendly.name}
      className={
        docked
          ? 'fixed inset-x-0 bottom-0 z-40 max-h-[75vh] overflow-y-auto rounded-t-2xl border border-forest/20 bg-cream p-4 text-xs text-forestDeep shadow-2xl md:static md:z-auto md:max-h-full md:w-[320px] md:shrink-0 md:rounded-none md:border-y-0 md:border-r-0 md:shadow-none'
          : 'fixed inset-x-0 bottom-0 z-40 max-h-[75vh] overflow-y-auto rounded-t-2xl border border-forest/20 bg-cream p-4 text-xs text-forestDeep shadow-2xl md:inset-x-auto md:right-6 md:top-28 md:bottom-auto md:w-[340px] md:rounded-2xl'
      }
    >
      <div className="flex items-start justify-between gap-2 border-b border-forest/15 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <h3
              ref={headingRef}
              tabIndex={-1}
              className="font-display text-base font-semibold outline-none"
            >
              {friendly.name}
            </h3>
            {block.planLevel === 'suggested' ? (
              <span className="rounded-md bg-forest/10 px-1.5 py-0.5 text-[10px] font-medium text-forest">
                Suggested
              </span>
            ) : null}
          </div>
          <p className="mt-0.5 text-[11px] text-forestDeep/75">
            {friendly.description}
          </p>
        </div>
        <div className="flex items-center gap-1">
          {onToggleFullscreen ? (
            <Button
              variant="ghost"
              className="min-h-9! px-2! py-1! text-xs!"
              onClick={onToggleFullscreen}
            >
              {fullscreen ? (
                <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{fullscreen ? 'Exit full screen' : 'Full screen'}</span>
            </Button>
          ) : null}
          <Button
            variant="primary"
            className="min-h-9! px-3! py-1! text-xs!"
            onClick={onClose}
          >
            Done
          </Button>
        </div>
      </div>

      <div className="mt-3 space-y-4">
        {/* Edit text */}
        {textFields.length > 0 ? (
          <div data-tour="edit-text" className="space-y-2.5">
            <p className="font-semibold">Edit text</p>
            {textFields.map((field) => {
              if (
                block.type === 'header' &&
                field.key === 'ctaLabel' &&
                block.variant !== 'withButton'
              ) {
                return null;
              }
              const rawVal = String(
                (block.props as Record<string, unknown>)[field.key] ?? '',
              );
              const inputId = `section-card-${block.id}-${field.key}`;
              return (
                <div key={field.key}>
                  <div className="mb-1 flex items-center justify-between">
                    <label htmlFor={inputId} className="font-medium">
                      {field.label}
                    </label>
                    <span className="font-mono text-[11px] text-forestDeep/70">
                      {rawVal.length}/{field.max}
                    </span>
                  </div>
                  {field.multiline ? (
                    <textarea
                      id={inputId}
                      rows={2}
                      maxLength={field.max}
                      value={rawVal}
                      onChange={(e) => handlePropEdit(field.key, e.target.value)}
                      className="w-full rounded-lg border border-forest/25 bg-white px-2.5 py-1.5 text-xs"
                    />
                  ) : (
                    <input
                      id={inputId}
                      type="text"
                      maxLength={field.max}
                      value={rawVal}
                      onChange={(e) => handlePropEdit(field.key, e.target.value)}
                      className="h-9 w-full rounded-lg border border-forest/25 bg-white px-2.5 text-xs"
                    />
                  )}
                </div>
              );
            })}
          </div>
        ) : null}

        {/* Layout */}
        {entry.variants.length > 1 ? (
          <div className="space-y-1.5">
            <p className="font-semibold">Layout</p>
            <div className="grid grid-cols-2 gap-1.5">
              {entry.variants.map((v) => {
                const label = friendly.layouts[v] ?? v;
                const isSelected = block.variant === v;
                return (
                  <button
                    key={v}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleLayoutChange(v)}
                    className={`flex min-h-11 flex-col items-start gap-1 rounded-xl border p-2 text-left cursor-pointer ${
                      isSelected
                        ? 'border-forest bg-forest text-cream'
                        : 'border-forest/20 bg-white text-forestDeep'
                    }`}
                  >
                    <span className="flex w-full gap-1" aria-hidden="true">
                      <span className="h-2 flex-1 rounded-sm bg-current opacity-30" />
                      <span className="h-2 w-4 rounded-sm bg-current opacity-50" />
                    </span>
                    <span className="text-[11px] font-medium">{label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* Apply to all pages for header/footer */}
        {isHeaderOrFooter ? (
          <label className="flex min-h-10 items-center gap-2 rounded-xl border border-forest/15 bg-white px-3 py-2 cursor-pointer">
            <input
              type="checkbox"
              checked={applyAll}
              onChange={(e) => setApplyAll(e.target.checked)}
            />
            <span className="font-medium">Apply to all pages</span>
          </label>
        ) : null}

        {/* Move / Remove */}
        <div data-tour="section-toolbar" className="grid grid-cols-3 gap-1.5">
          <Button
            variant="secondary"
            disabled={isHeaderOrFooter || blockIdx <= 1}
            className="min-h-10! px-2! py-1.5! text-xs!"
            onClick={() => {
              const res = moveBlock(page.id, block.id, 'up');
              if (res.ok) {
                setCoachMessage(
                  COACH_MESSAGES.sectionMoved(
                    friendly.name,
                    'up',
                    blockIdx,
                    page.blocks.length,
                  ),
                );
              }
            }}
          >
            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
            Move up
          </Button>
          <Button
            variant="secondary"
            disabled={isHeaderOrFooter || blockIdx >= page.blocks.length - 2}
            className="min-h-10! px-2! py-1.5! text-xs!"
            onClick={() => {
              const res = moveBlock(page.id, block.id, 'down');
              if (res.ok) {
                setCoachMessage(
                  COACH_MESSAGES.sectionMoved(
                    friendly.name,
                    'down',
                    blockIdx + 2,
                    page.blocks.length,
                  ),
                );
              }
            }}
          >
            <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
            Move down
          </Button>
          <KineticActionButton
            kind="delete"
            label="Remove"
            variant="danger"
            actionDelayMs={280}
            className="min-h-10! px-2! py-1.5! text-xs!"
            onClick={() => onDeleteWithToast(page.id, block.id, friendly.name)}
          />
        </div>

        {/* More options expander */}
        <div className="border-t border-forest/15 pt-2">
          <button
            type="button"
            aria-expanded={moreOpen}
            onClick={() => setMoreOpen((v) => !v)}
            className="flex w-full min-h-10 items-center justify-between font-medium cursor-pointer"
          >
            <span>More options</span>
            <ChevronDown
              className={`h-4 w-4 transition-transform ${moreOpen ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>

          {moreOpen ? (
            <div className="mt-2 space-y-3">
              <div>
                <label
                  htmlFor={`sc-bg-${block.id}`}
                  className="mb-1 block font-medium"
                >
                  Background
                </label>
                <select
                  id={`sc-bg-${block.id}`}
                  value={block.props.background}
                  onChange={(e) =>
                    updateBlockProps(page.id, block.id, {
                      background: e.target.value as BlockBackground,
                    })
                  }
                  className="h-9 w-full rounded-lg border border-forest/25 bg-white px-2 text-xs"
                >
                  <option value="default">Default</option>
                  <option value="surface">Soft card</option>
                  <option value="primary">Main colour</option>
                  {gradientEnabled ? (
                    <option value="gradient">Colour blend</option>
                  ) : null}
                </select>
              </div>

              <div>
                <span className="mb-1 block font-medium">Spacing</span>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: 'inherit', label: 'Comfortable' },
                      { id: 'tight', label: 'Compact' },
                      { id: 'airy', label: 'Roomy' },
                    ] as const
                  ).map((sp) => (
                    <button
                      key={sp.id}
                      type="button"
                      aria-pressed={block.props.spacing === sp.id}
                      onClick={() =>
                        updateBlockProps(page.id, block.id, {
                          spacing: sp.id as BlockSpacing,
                        })
                      }
                      className={`min-h-9 rounded-lg border text-[11px] cursor-pointer ${
                        block.props.spacing === sp.id
                          ? 'border-forest bg-forest text-cream'
                          : 'border-forest/20 bg-white'
                      }`}
                    >
                      {sp.label}
                    </button>
                  ))}
                </div>
              </div>

              <KineticActionButton
                kind="copy"
                label="Duplicate"
                feedbackLabel="Duplicated!"
                variant="secondary"
                disabled={!canDuplicate}
                className="min-h-10! w-full px-3! py-1.5! text-xs!"
                onClick={() => {
                  const res = duplicateBlock(page.id, block.id);
                  if (res.ok) {
                    setCoachMessage(COACH_MESSAGES.sectionDuplicated(friendly.name));
                  }
                }}
              />
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
