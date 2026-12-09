'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowLeft, FileText } from 'lucide-react';
import { RightArrowIcon } from '@/components/RightArrowIcon';
import { BackgroundMedia } from '@/components/background/BackgroundMedia';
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

function rollOdometer(el: HTMLElement, value: number) {
  el.setAttribute('aria-label', String(value));
  el.textContent = '';
  el.style.display = 'inline-flex';
  el.style.overflow = 'hidden';
  el.style.height = '1em';
  el.style.lineHeight = '1';

  String(value).split('').forEach((digit, index) => {
    const column = document.createElement('span');
    column.style.display = 'inline-block';
    column.style.height = '1em';
    column.style.overflow = 'hidden';
    const strip = document.createElement('span');
    strip.style.display = 'flex';
    strip.style.flexDirection = 'column';
    for (let number = 0; number <= 9; number += 1) {
      const item = document.createElement('span');
      item.style.height = '1em';
      item.textContent = String(number);
      strip.appendChild(item);
    }
    column.appendChild(strip);
    el.appendChild(column);
    gsap.fromTo(
      strip,
      { yPercent: 0 },
      { yPercent: -Number(digit) * 10, duration: 1.1 + index * 0.2, ease: 'power4.out' },
    );
  });
}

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
    const statCleanups: Array<() => void> = [];
    gsap.registerPlugin(ScrollTrigger);

    const context = gsap.context(() => {
      const statCards = Array.from(section.querySelectorAll<HTMLElement>('[data-anim="stat-card"]'));
      gsap.fromTo(
        statCards,
        { clipPath: 'inset(0 100% 0 0)', opacity: 0.6 },
        { clipPath: 'inset(0 0 0 0)', opacity: 1, duration: 0.8, stagger: 0.12, ease: 'expo.out' },
      );
      statCards.forEach((card, index) => {
        const number = card.querySelector<HTMLElement>('[data-anim="stat-number"]');
        if (!number) return;
        const value = Number(number.dataset.value ?? number.textContent ?? 0);
        gsap.delayedCall(0.3 + index * 0.12, () => rollOdometer(number, value));
      });
      const largestCard = statCards.reduce<HTMLElement | null>((largest, card) => {
        if (!largest) return card;
        const largestValue = Number(largest.querySelector<HTMLElement>('[data-anim="stat-number"]')?.dataset.value ?? 0);
        const cardValue = Number(card.querySelector<HTMLElement>('[data-anim="stat-number"]')?.dataset.value ?? 0);
        return cardValue > largestValue ? card : largest;
      }, null);
      if (largestCard) {
        gsap.delayedCall(1.05, () => {
          gsap.timeline()
            .to(largestCard, { boxShadow: '0 0 0 7px rgba(233,185,87,0.22)', duration: 0.35, ease: 'power2.out' })
            .to(largestCard, { boxShadow: '0 0 0 0 rgba(233,185,87,0)', duration: 0.45, ease: 'power2.out' });
        });
      }

      gsap.fromTo(
        section.querySelectorAll<HTMLElement>('[data-anim="original-wording"]'),
        { backgroundSize: '0% 100%' },
        { backgroundSize: '100% 100%', duration: 0.5, stagger: 0.25, ease: 'power2.out', delay: 0.6 },
      );
      section.querySelectorAll<HTMLElement>('[data-anim="receipt-card"]').forEach((card) => {
        const column = card.dataset.receiptColumn === 'right' ? 1 : -1;
        gsap.set(card, { opacity: 1 });
        const timeline = gsap.timeline({
          scrollTrigger: { trigger: card, start: 'top 90%', once: true },
        });
        timeline.from(card, {
          x: 80 * column,
          skewX: -6 * column,
          duration: 0.9,
          ease: 'power4.out',
        });
        const pill = card.querySelector<HTMLElement>('[data-anim="status-pill"]');
        if (pill) {
          timeline
            .from(pill, { scale: 2.2, rotate: -10 * column, opacity: 0, duration: 0.45, ease: 'power4.in' }, '-=0.35')
            .fromTo(card, { y: 0 }, { y: 3, duration: 0.06, yoyo: true, repeat: 1, ease: 'none' });
        }
        const scan = card.querySelector<HTMLElement>('[data-anim="scanline"]');
        if (scan) {
          card.addEventListener('mouseenter', () => {
            gsap.fromTo(
              scan,
              { y: 0, opacity: 1 },
              { y: card.offsetHeight, opacity: 0, duration: 0.7, ease: 'power1.inOut' },
            );
          });
        }
        const quote = card.querySelector<HTMLElement>('[data-anim="quote-evidence"]');
        if (quote) {
          card.addEventListener('mouseenter', () => {
            gsap.fromTo(quote, { scale: 1 }, { scale: 1.03, duration: 0.18, yoyo: true, repeat: 1, ease: 'power1.out' });
          });
        }
      });
      section.querySelectorAll<HTMLElement>('[data-anim="group-heading"]').forEach((heading) => {
        const underline = heading.querySelector<HTMLElement>('[data-anim="group-heading-underline"]');
        if (!underline) return;
        gsap.set(underline, { clipPath: 'inset(0 100% 0 0)' });
        gsap.to(underline, {
          clipPath: 'inset(0 0 0 0)',
          duration: 0.8,
          ease: 'power3.out',
          scrollTrigger: { trigger: heading, start: 'top 90%', once: true },
        });
      });
      section.querySelectorAll<HTMLElement>('[data-review-stat-card]').forEach((card) => {
        gsap.set(card, { transformPerspective: 800 });
        const onMouseEnter = () => gsap.to(card, { rotateX: -2, rotateY: 3, duration: 0.35, ease: 'power2.out' });
        const onMouseLeave = () => gsap.to(card, { rotateX: 0, rotateY: 0, duration: 0.45, ease: 'power2.out' });
        card.addEventListener('mouseenter', onMouseEnter);
        card.addEventListener('mouseleave', onMouseLeave);
        card.dataset.motionCleanup = 'true';
        statCleanups.push(() => {
          card.removeEventListener('mouseenter', onMouseEnter);
          card.removeEventListener('mouseleave', onMouseLeave);
        });
      });
      gsap.fromTo(
        section.querySelectorAll<HTMLElement>('[data-not-mentioned]'),
        { opacity: 0.25 },
        { opacity: 1, duration: 0.08, repeat: 3, yoyo: true, ease: 'steps(1)' },
      );
    }, section);

    return () => {
      statCleanups.forEach((cleanup) => cleanup());
      context.revert();
    };
  }, [analysis, prefersReduced]);

  useEffect(() => {
    if (!hoveredItemId) return;
    const highlight = document.querySelector<HTMLElement>(`#highlight-${hoveredItemId}`);
    if (!highlight) return;
    gsap.fromTo(
      highlight,
      { backgroundSize: '100% 100%' },
      { backgroundSize: '0% 100%', duration: 0.18, yoyo: true, repeat: 1, ease: 'power1.out' },
    );
  }, [hoveredItemId]);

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
              <span
                data-anim="ask-chevron"
                aria-hidden="true"
                className="transition-transform motion-reduce:transition-none"
              >
                ›
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Count-up Summary Strip */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <div
          data-anim="stat-card"
          data-review-stat-card
          data-review-stat-count={counts.confirmed}
          className="paper-card rounded-2xl border border-forest/20 p-4 flex items-center justify-between"
        >
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-forest">Confirmed</p>
            <p className="font-display text-2xl sm:text-3xl font-semibold text-forestDeep">
              <span data-anim="stat-number" data-value={counts.confirmed}>{counts.confirmed}</span>
            </p>
          </div>
          <StatusBadge label="confirmed" compact stampIn />
        </div>

        <div
          data-anim="stat-card"
          data-review-stat-card
          data-review-stat-count={counts.unclear}
          className="paper-card rounded-2xl border border-gold/40 p-4 flex items-center justify-between"
        >
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-forestDeep/80">Unclear</p>
            <p className="font-display text-2xl sm:text-3xl font-semibold text-forestDeep">
              <span data-anim="stat-number" data-value={counts.unclear}>{counts.unclear}</span>
            </p>
          </div>
          <StatusBadge label="unclear" compact stampIn />
        </div>

        <div
          data-anim="stat-card"
          data-review-stat-card
          data-review-stat-count={counts.missing}
          className="paper-card rounded-2xl border border-coral/40 p-4 flex items-center justify-between"
        >
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-forestDeep/80">Missing</p>
            <p className="font-display text-2xl sm:text-3xl font-semibold text-forestDeep">
              <span data-anim="stat-number" data-value={counts.missing}>{counts.missing}</span>
            </p>
          </div>
          <StatusBadge label="missing" compact stampIn />
        </div>
      </div>

      {/* Split View (stacks on mobile) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Original Wording */}
        <div
          data-anim="original-wording-card"
          className="lg:col-span-5 lg:sticky lg:top-20 paper-card rounded-3xl border border-forest/15 p-6"
        >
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
                <h2
                  data-anim="group-heading"
                  className="relative font-display text-lg font-semibold text-forestDeep flex items-center gap-2"
                >
                  <span>{heading}</span>
                  <span
                    aria-hidden="true"
                    data-anim="group-heading-underline"
                    className="pointer-events-none absolute bottom-[-4px] left-0 h-px w-28 origin-left bg-coral"
                  />
                  <span className="font-mono text-xs text-forestDeep/60">
                    ({groupItems.length})
                  </span>
                </h2>

                {groupItems.length === 0 && label === 'unclear' ? (
                  <p
                    data-anim="unclear-empty-state"
                    className="rounded-2xl border border-dashed border-gold/60 bg-gold/10 px-4 py-3 text-sm text-forestDeep/75"
                  >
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
                        data-anim="receipt-card"
                        data-receipt-column={groupItems.findIndex((candidate) => candidate.id === item.id) % 2 === 0 ? 'left' : 'right'}
                        data-review-status-card
                        data-review-status={item.label}
                        data-receipt-card
                        data-missing-card={item.label === 'missing' ? '' : undefined}
                        data-focus-style="card"
                        onMouseEnter={() => setHoveredItemId(item.id)}
                        onMouseLeave={() => setHoveredItemId(null)}
                        onFocus={() => setHoveredItemId(item.id)}
                        onBlur={() => setHoveredItemId(null)}
                        className={`relative rounded-2xl border p-4 transition-all focus-visible:outline-2 focus-visible:outline-forest ${
                          isHovered
                            ? 'bg-cream border-forest shadow-md'
                            : 'bg-cream/85 border-forest/15'
                        }`}
                      >
                        <span
                          data-anim="scanline"
                          aria-hidden="true"
                          className="pointer-events-none absolute left-0 right-0 top-0 z-20 h-px bg-coral opacity-0"
                        />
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
                          <StatusBadge label={item.label} compact stampIn />
                        </div>

                        {item.quote ? (
                          <div data-anim="quote-evidence" className="rounded-xl bg-creamSoft px-2.5 py-1.5 mb-2 font-mono text-xs text-forestDeep">
                            &ldquo;<Typewriter text={item.quote.text} />&rdquo;
                          </div>
                        ) : (
                          <p data-not-mentioned className="font-mono text-xs text-coral mb-2">Not mentioned</p>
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
