'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { gsap } from 'gsap';
import { ArrowLeft, FileText } from 'lucide-react';
import { RightArrowIcon } from '@/components/RightArrowIcon';
import { BackgroundMedia } from '@/components/background/BackgroundMedia';
import { CountUp } from '@/components/anim/CountUp';
import { CursorTooltip } from '@/components/anim/CursorTooltip';
import { HighlightSweep } from '@/components/anim/HighlightSweep';
import { SplitText } from '@/components/anim/SplitText';
import { Typewriter } from '@/components/anim/Typewriter';
import { StatusBadge } from '@/components/StatusBadge';
import { STEP_INTROS, pickCopy } from '@/lib/copy';
import type { Item, Label } from '@/lib/schemas';
import { useRheaStore } from '@/lib/store';

interface TextSegment {
  type: 'plain' | 'quote';
  text: string;
  item?: Item;
}

function buildHighlightedSegments(originalText: string, items: Item[]): TextSegment[] {
  const quotedItems = items
    .filter((item): item is Item & { quote: NonNullable<Item['quote']> } => Boolean(item.quote))
    .sort((a, b) => a.quote.start - b.quote.start);

  const segments: TextSegment[] = [];
  let cursor = 0;

  for (const item of quotedItems) {
    const { start, end } = item.quote;
    // Skip invalid or overlapping quotes to preserve original text integrity
    if (start < cursor || end > originalText.length || start >= end) {
      continue;
    }
    if (start > cursor) {
      segments.push({ type: 'plain', text: originalText.slice(cursor, start) });
    }
    segments.push({
      type: 'quote',
      text: originalText.slice(start, end),
      item,
    });
    cursor = end;
  }

  if (cursor < originalText.length) {
    segments.push({ type: 'plain', text: originalText.slice(cursor) });
  }

  return segments;
}

const GROUP_ORDER: { label: Label; heading: string }[] = [
  { label: 'confirmed', heading: 'Confirmed from your words' },
  { label: 'unclear', heading: 'Unclear wording flagged' },
  { label: 'missing', heading: 'Missing (not mentioned)' },
];

export function StepReview() {
  const prefersReduced = useReducedMotion();
  const analysis = useRheaStore((s) => s.analysis);
  const hoveredItemId = useRheaStore((s) => s.hoveredItemId);
  const setHoveredItemId = useRheaStore((s) => s.setHoveredItemId);
  const setCurrentStep = useRheaStore((s) => s.setCurrentStep);

  const sectionRef = useRef<HTMLElement>(null);
  const [cursorPos, setCursorPos] = useState({ x: 0, y: 0 });
  const [tooltipItem, setTooltipItem] = useState<Item | null>(null);

  const segments = useMemo(
    () => (analysis ? buildHighlightedSegments(analysis.text, analysis.items) : []),
    [analysis]
  );

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || prefersReduced) return;

    const context = gsap.context(() => {
      gsap.fromTo(
        section,
        { opacity: 0, y: 12 },
        { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out' },
      );
      const entrances = [
        {
          selector: '[data-review-status="confirmed"]',
          from: { opacity: 0, y: 18, scale: 0.96 },
          ease: 'power2.out',
          delay: 0.08,
        },
        {
          selector: '[data-review-status="unclear"]',
          from: { opacity: 0, x: -12, rotation: -1 },
          ease: 'power2.out',
          delay: 0.16,
        },
        {
          selector: '[data-review-status="missing"]',
          from: { opacity: 0, y: 12, scale: 0.93 },
          ease: 'back.out(1.4)',
          delay: 0.24,
        },
      ] as const;
      entrances.forEach(({ selector, from, ease, delay }) => {
        gsap.fromTo(
          section.querySelectorAll<HTMLElement>(selector),
          from,
          {
            opacity: 1,
            x: 0,
            y: 0,
            rotation: 0,
            scale: 1,
            duration: 0.42,
            stagger: 0.055,
            delay,
            ease,
            clearProps: 'transform',
          },
        );
      });
      gsap.fromTo(
        section.querySelectorAll<HTMLElement>('[data-review-status-card]'),
        { clipPath: 'inset(100% 0 0 0)', opacity: 0 },
        {
          clipPath: 'inset(0% 0 0 0)',
          opacity: 1,
          duration: 0.9,
          stagger: { each: 0.08, from: 'center' },
          ease: 'expo.out',
        },
      );
      gsap.fromTo(
        section.querySelectorAll<HTMLElement>('[data-missing-outline]'),
        { clipPath: 'inset(0 100% 0 0)' },
        { clipPath: 'inset(0 0 0 0)', duration: 0.6, stagger: 0.08, ease: 'power2.out' },
      );
    }, section);

    return () => context.revert();
  }, [analysis, prefersReduced]);

  if (!analysis) return null;

  const counts = {
    confirmed: analysis.items.filter((i) => i.label === 'confirmed').length,
    unclear: analysis.items.filter((i) => i.label === 'unclear').length,
    missing: analysis.items.filter((i) => i.label === 'missing').length,
  };
  const openCount = counts.unclear + counts.missing;

  return (
    <section
      ref={sectionRef}
      className="mx-auto w-full max-w-6xl px-4 py-8"
    >
      <CursorTooltip item={tooltipItem} x={cursorPos.x} y={cursorPos.y} />

      <div className="background-media-scope mb-6 rounded-2xl p-4">
        <BackgroundMedia />
        <div className="relative z-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-hand text-2xl text-coralText mb-0.5">Step 2 — Review with receipts</p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-forestDeep">
              <SplitText text="What your request proves." />
            </h1>
            <p className="text-sm text-forestDeep/80 mt-1">{pickCopy(STEP_INTROS.review, 0)}</p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setCurrentStep(1)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-forest/20 bg-cream px-3.5 py-2.5 text-xs font-medium text-forestDeep hover:bg-creamSoft transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Edit request</span>
            </button>

            <button
              type="button"
              onClick={() => setCurrentStep(openCount > 0 ? 3 : 4)}
              data-magnetic
              data-focus-style="ink"
              className="rhea-right-arrow-target inline-flex items-center justify-center gap-2 rounded-xl bg-coral px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-coral/90 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer"
            >
              <span>
                {openCount > 0 ? 'Ask me the right questions' : 'Build confirmed brief'}
              </span>
              <RightArrowIcon />
            </button>
          </div>
        </div>
      </div>

      {/* Count-up Summary Strip */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className="paper-card rounded-2xl border border-forest/20 p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-forest">Confirmed</p>
            <p className="font-display text-2xl sm:text-3xl font-semibold text-forestDeep">
              <CountUp value={counts.confirmed} durationMs={1200} />
            </p>
          </div>
          <StatusBadge label="confirmed" compact />
        </div>

        <div className="paper-card rounded-2xl border border-gold/40 p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-forestDeep/80">Unclear</p>
            <p className="font-display text-2xl sm:text-3xl font-semibold text-forestDeep">
              <CountUp value={counts.unclear} durationMs={1200} />
            </p>
          </div>
          <StatusBadge label="unclear" compact />
        </div>

        <div className="paper-card rounded-2xl border border-coral/40 p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-forestDeep/80">Missing</p>
            <p className="font-display text-2xl sm:text-3xl font-semibold text-forestDeep">
              <CountUp value={counts.missing} durationMs={1200} />
            </p>
          </div>
          <StatusBadge label="missing" compact />
        </div>
      </div>

      {/* Split View (stacks on mobile) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Original Wording */}
        <div className="lg:col-span-5 lg:sticky lg:top-20 paper-card rounded-3xl border border-forest/15 p-6">
          <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-forest/15">
            <div className="inline-flex items-center gap-2 text-sm font-display font-semibold text-forestDeep">
              <FileText className="w-4 h-4 text-forest" aria-hidden="true" />
              <span>Original wording</span>
            </div>
            <span className="font-mono text-[11px] text-forestDeep/65">
              Hover highlight for receipt
            </span>
          </div>

          <p className="text-base leading-8 text-forestDeep whitespace-pre-wrap">
            {segments.map((seg, i) => {
              if (seg.type === 'plain' || !seg.item) {
                return <span key={`plain-${i}`}>{seg.text}</span>;
              }
              const item = seg.item;
              return (
                <HighlightSweep
                  key={item.id}
                  id={`highlight-${item.id}`}
                  controls={`review-card-${item.id}`}
                  sweepDelay={Math.min(i * 0.045, 0.45)}
                  onActivate={() => setHoveredItemId(item.id)}
                  text={seg.text}
                  label={item.label}
                  isActive={hoveredItemId === item.id}
                  onMouseEnter={() => {
                    setHoveredItemId(item.id);
                    setTooltipItem(item);
                  }}
                  onMouseMove={(e) => {
                    setCursorPos({ x: e.clientX, y: e.clientY });
                  }}
                  onMouseLeave={() => {
                    setHoveredItemId(null);
                    setTooltipItem(null);
                  }}
                  onFocus={() => setHoveredItemId(item.id)}
                  onBlur={() => setHoveredItemId(null)}
                />
              );
            })}
          </p>
        </div>

        {/* Right: Grouped Analysis Cards */}
        <div className="lg:col-span-7 space-y-6">
          {GROUP_ORDER.map(({ label, heading }) => {
            const groupItems = analysis.items.filter((i) => i.label === label);

            return (
              <div key={label} className="space-y-3">
                <h2 className="font-display text-lg font-semibold text-forestDeep flex items-center gap-2">
                  <span>{heading}</span>
                  <span className="font-mono text-xs text-forestDeep/60">
                    ({groupItems.length})
                  </span>
                </h2>

                {groupItems.length === 0 && label === 'unclear' ? (
                  <p className="rounded-2xl border border-dashed border-gold/60 bg-gold/10 px-4 py-3 text-sm text-forestDeep/75">
                    No unclear wording was found in this request.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {groupItems.map((item) => {
                    const isHovered = hoveredItemId === item.id;
                    return (
                      <article
                        key={item.id}
                        tabIndex={0}
                        data-review-status-card
                        data-review-status={item.label}
                        data-receipt-card
                        data-missing-card={item.label === 'missing' ? '' : undefined}
                        data-focus-style="card"
                        onMouseEnter={() => setHoveredItemId(item.id)}
                        onMouseLeave={() => setHoveredItemId(null)}
                        onFocus={() => setHoveredItemId(item.id)}
                        onBlur={() => setHoveredItemId(null)}
                        onMouseMove={(event) => {
                          if (prefersReduced) return;
                          const bounds = event.currentTarget.getBoundingClientRect();
                          event.currentTarget.style.setProperty('--mx', `${event.clientX - bounds.left}px`);
                          event.currentTarget.style.setProperty('--my', `${event.clientY - bounds.top}px`);
                        }}
                        className={`relative rounded-2xl border p-4 transition-all focus-visible:outline-2 focus-visible:outline-forest ${
                          isHovered
                            ? 'bg-cream border-forest shadow-md -translate-y-0.5'
                            : 'bg-cream/85 border-forest/15'
                        }`}
                      >
                        {item.label === 'missing' && (
                          <span
                            aria-hidden="true"
                            data-missing-outline
                            style={{ clipPath: 'inset(0 100% 0 0)' }}
                            className="pointer-events-none absolute inset-0 rounded-2xl border border-dashed border-coral"
                          />
                        )}
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <h3 className="font-display text-base font-semibold text-forestDeep leading-snug">
                            {item.topic}
                          </h3>
                          <StatusBadge label={item.label} compact />
                        </div>

                        {item.quote ? (
                          <div className="rounded-xl bg-creamSoft px-2.5 py-1.5 mb-2 font-mono text-xs text-forestDeep">
                            &ldquo;<Typewriter text={item.quote.text} />&rdquo;
                          </div>
                        ) : (
                          <p className="font-mono text-xs text-coral mb-2">Not mentioned</p>
                        )}

                        <p className="text-xs text-forestDeep/80 leading-relaxed">{item.reason}</p>
                      </article>
                    );
                  })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
