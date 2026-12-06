'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, FileText, Link2 } from 'lucide-react';
import { ArrowLeft, ArrowRight, FileText } from 'lucide-react';
import { BackgroundMedia } from '@/components/background/BackgroundMedia';
import { CountUp } from '@/components/anim/CountUp';
import { CursorTooltip } from '@/components/anim/CursorTooltip';
import { HighlightSweep } from '@/components/anim/HighlightSweep';
import { SplitText } from '@/components/anim/SplitText';
import { StatusBadge } from '@/components/StatusBadge';
import { STEP_INTROS, pickCopy } from '@/lib/copy';
import type { Item, Label } from '@/lib/schemas';
import { useRheaStore } from '@/lib/store';
import { buildEvidenceSegments, questionIndexForItem, verifiedQuote } from './reviewEvidence';

const GROUP_ORDER: { label: Label; heading: string }[] = [
  { label: 'confirmed', heading: 'Confirmed from your words' },
  { label: 'unclear', heading: 'Unclear wording flagged' },
  { label: 'missing', heading: 'Missing (not mentioned)' },
];

export function StepReview() {
  const prefersReduced = useReducedMotion();
  const analysis = useRheaStore((s) => s.analysis);
  const answers = useRheaStore((s) => s.answers);
  const setQuestionIndex = useRheaStore((s) => s.setQuestionIndex);
  const [hoveredIds, setHoveredIds] = useState<string[] | null>(null);
  const [focusedIds, setFocusedIds] = useState<string[] | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const activeIds = hoveredIds ?? focusedIds ?? selectedIds;
  const setCurrentStep = useRheaStore((s) => s.setCurrentStep);

  const [cursorPos, setCursorPos] = useState({ x: 0, y: 0 });
  const [tooltipItem, setTooltipItem] = useState<Item | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setTooltipItem(null);
        setHoveredIds(null);
        setFocusedIds(null);
        setSelectedIds([]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const segments = useMemo(
    () => (analysis ? buildEvidenceSegments(analysis.text, analysis.items) : []),
    [analysis]
  );

  if (!analysis) return null;

  const selectedItems = analysis.items.filter((item) => selectedIds.includes(item.id));
  const unverifiedItems = analysis.items.filter((item) => item.label !== 'missing' && !verifiedQuote(analysis.text, item));
  const counts = {
    confirmed: analysis.items.filter((i) => i.label === 'confirmed' && verifiedQuote(analysis.text, i)).length,
    unclear: analysis.items.filter((i) => i.label === 'unclear' && verifiedQuote(analysis.text, i)).length,
    missing: analysis.items.filter((i) => i.label === 'missing').length,
  };
  const openCount = analysis.items.filter((item) => item.label !== 'confirmed').length;

  function scrollTo(id: string, focus = false) {
    const target = document.getElementById(id);
    if (focus) target?.focus({ preventScroll: true });
    target?.scrollIntoView({
      block: 'nearest',
      behavior: prefersReduced ? 'instant' : 'smooth',
    });
  }

  function activateSource(itemIds: string[]) {
    setHoveredIds(null);
    setSelectedIds(itemIds);
    setTooltipItem(null);
    if (itemIds.length === 1) scrollTo(`review-card-${itemIds[0]}`, true);
  }

  function showSource(item: Item) {
    const segment = segments.find((part) => part.items.some((candidate) => candidate.id === item.id));
    if (!segment) return;
    setHoveredIds(null);
    setSelectedIds([item.id]);
    setTooltipItem(null);
    scrollTo(`receipt-${segment.start}`);
  }

  function clarifyItem(item: Item) {
    if (!analysis) return;
    const index = questionIndexForItem(analysis.items, item.id);
    if (index < 0) return;
    setQuestionIndex(index);
    setCurrentStep(3);
  }

  return (
    <motion.section
      initial={prefersReduced ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="mx-auto w-full max-w-6xl px-4 py-8"
    >
      <CursorTooltip id="receipt-tooltip" item={tooltipItem} x={cursorPos.x} y={cursorPos.y} />

      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-hand text-2xl text-coralInk mb-0.5">Step 2 — Review with receipts</p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-forestDeep">
            <SplitText text="What your request proves." />
          </h1>
          <p className="text-sm text-forestDeep/85 mt-1">{pickCopy(STEP_INTROS.review, 0)}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setCurrentStep(1)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-forest/20 bg-cream px-3.5 py-2.5 text-xs font-medium text-forestDeep hover:bg-creamSoft transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Edit request</span>
          </button>

          <button
            type="button"
            onClick={() => setCurrentStep(openCount > 0 ? 3 : 4)}
            className="inline-flex items-center gap-2 rounded-xl bg-forest px-5 py-2.5 text-sm font-medium text-cream shadow-sm hover:bg-forestDeep transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer"
          >
            <span>
              {openCount > 0 ? 'Ask me the right questions' : 'Build confirmed brief'}
            </span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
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
              className="inline-flex items-center gap-2 rounded-xl bg-coral px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-coral/90 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer"
            >
              <span>
                {openCount > 0 ? 'Ask me the right questions' : 'Build confirmed brief'}
              </span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Count-up Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
        <div className="paper-card rounded-2xl border border-forest/20 p-3.5 sm:p-4 flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-forest">Confirmed</p>
            <p className="font-display text-2xl sm:text-3xl font-semibold text-forestDeep">
              <CountUp value={counts.confirmed} />
            </p>
          </div>
          <StatusBadge label="confirmed" compact />
        </div>

        <div className="paper-card rounded-2xl border border-gold/40 p-3.5 sm:p-4 flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-forestDeep/85">Unclear</p>
            <p className="font-display text-2xl sm:text-3xl font-semibold text-forestDeep">
              <CountUp value={counts.unclear} />
            </p>
          </div>
          <StatusBadge label="unclear" compact />
        </div>

        <div className="paper-card rounded-2xl border border-coral/40 p-3.5 sm:p-4 flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-forestDeep/85">Missing</p>
            <p className="font-display text-2xl sm:text-3xl font-semibold text-forestDeep">
              <CountUp value={counts.missing} />
            </p>
          </div>
          <StatusBadge label="missing" compact />
        </div>
      </div>

      {/* Split View (stacks on mobile) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Original Wording */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 paper-card rounded-3xl border border-forest/15 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-3 border-b border-forest/15">
            <div className="inline-flex items-center gap-2 text-sm font-display font-semibold text-forestDeep">
              <FileText className="w-4 h-4 text-forest" aria-hidden="true" />
              <span>Original wording</span>
            </div>
            <span className="font-mono text-[11px] text-forestDeep/75">
              Hover, focus or tap evidence. Double underline = shared evidence.
            </span>
          </div>

          <p className="text-base leading-8 text-forestDeep whitespace-pre-wrap break-words">
            {segments.map((seg) => {
              if (seg.items.length === 0) {
                return <span key={seg.start}>{seg.text}</span>;
              }
              const itemIds = seg.items.map((item) => item.id);
              const activeMatches = seg.items.filter((item) => activeIds.includes(item.id));
              // If an overlap contains unclear evidence, never hide its ambiguity.
              const label = seg.items.some((item) => item.label === 'unclear') ? 'unclear' : 'confirmed';
              const singleItem = seg.items.length === 1 ? seg.items[0] : null;
              return (
                <HighlightSweep
                  key={seg.start}
                  id={`receipt-${seg.start}`}
                  controls={itemIds.map((id) => `review-card-${id}`).join(' ')}
                  text={seg.text}
                  label={label}
                  overlapping={seg.items.length > 1}
                  ariaLabel={`${seg.text} — ${seg.items.map((item) => `${item.topic}: ${item.label}`).join('; ')}`}
                  ariaDescribedBy={singleItem && tooltipItem?.id === singleItem.id ? 'receipt-tooltip' : undefined}
                  isActive={activeMatches.length > 0}
                  onActivate={() => activateSource(itemIds)}
                  onMouseEnter={() => {
                    setHoveredIds(itemIds);
                    setTooltipItem(singleItem);
                  }}
                  onMouseMove={(e) => setCursorPos({ x: e.clientX, y: e.clientY })}
                  onMouseLeave={() => {
                    setHoveredIds(null);
                    setTooltipItem(null);
                  }}
                  onFocus={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    setFocusedIds(itemIds);
                    setCursorPos({ x: rect.left, y: rect.bottom });
                    setTooltipItem(singleItem);
                  }}
                  onBlur={() => {
                    setFocusedIds(null);
                    setTooltipItem(null);
                  }}
                />
              );
            })}
          </p>
          {selectedItems.length > 0 && (
            <div className="mt-4 rounded-xl border border-forest/20 bg-creamSoft p-3">
              <p role="status" className="mb-2 text-xs font-medium text-forestDeep">
                {selectedItems.length} linked requirement{selectedItems.length === 1 ? '' : 's'}
              </p>
              <div className="flex flex-wrap gap-2">
                {selectedItems.map((item) => (
                  <button
                    type="button"
                    key={item.id}
                    onFocus={() => setFocusedIds([item.id])}
                    onBlur={() => setFocusedIds(null)}
                    onClick={() => {
                      setSelectedIds([item.id]);
                      scrollTo(`review-card-${item.id}`, true);
                    }}
                    className="rounded-lg border border-forest/20 bg-cream px-3 py-2 text-xs font-medium text-forestDeep hover:bg-forest/10 focus-visible:outline-2 focus-visible:outline-forest"
                  >
                    {item.topic} · {item.label}
                  </button>
                ))}
                <button type="button" onClick={() => {
                  setSelectedIds([]);
                  setHoveredIds(null);
                  setFocusedIds(null);
                  setTooltipItem(null);
                }} className="px-2 text-xs text-forest underline focus-visible:outline-2 focus-visible:outline-forest">
                  Clear selection
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right: Grouped Analysis Cards */}
        <div className="lg:col-span-7 space-y-6">
          {unverifiedItems.length > 0 && (
            <div role="alert" className="rounded-xl border border-coral/50 bg-cream p-4 text-sm text-forestDeep">
              Source evidence could not be verified for: {unverifiedItems.map((item) => item.topic).join(', ')}.
              Review the original request before relying on these items.
            </div>
          )}
          {GROUP_ORDER.map(({ label, heading }) => {
            const groupItems = analysis.items.filter((i) => i.label === label && !unverifiedItems.includes(i));
            if (groupItems.length === 0) return null;

            return (
              <div key={label} className="space-y-3">
                <h2 className="font-display text-lg font-semibold text-forestDeep flex items-center gap-2">
                  <span>{heading}</span>
                  <span className="font-mono text-xs text-forestDeep/75">
                    ({groupItems.length})
                  </span>
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {groupItems.map((item, idx) => {
                    const isHovered = activeIds.includes(item.id);
                    const quote = verifiedQuote(analysis.text, item);
                    const answer = answers.find((candidate) => candidate.itemId === item.id);
                    return (
                      <motion.article
                        key={item.id}
                        id={`review-card-${item.id}`}
                        tabIndex={-1}
                        aria-label={`${item.topic} — ${item.label}`}
                        initial={prefersReduced ? false : { opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.25, delay: Math.min(idx * 0.03, 0.25) }}
                        onMouseEnter={() => setHoveredIds([item.id])}
                        onMouseLeave={() => setHoveredIds(null)}
                        onFocus={() => setFocusedIds([item.id])}
                        onBlur={(event) => {
                          if (!event.currentTarget.contains(event.relatedTarget)) setFocusedIds(null);
                        }}
                        className={`scroll-mt-40 rounded-2xl border p-4 transition-colors motion-safe:transition-transform motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest ${
                          isHovered
                            ? 'bg-cream border-forest shadow-md motion-safe:-translate-y-0.5'
                            : 'bg-cream/85 border-forest/15'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <h3 className="font-display text-base font-semibold text-forestDeep leading-snug">
                            {item.topic}
                          </h3>
                          <StatusBadge label={item.label} compact />
                        </div>

                        {quote ? (
                          <div className="rounded-xl bg-creamSoft px-2.5 py-1.5 mb-2 font-mono text-xs text-forestDeep break-words">
                            &ldquo;{quote.text}&rdquo;
                          </div>
                        ) : (
                          <p className="font-mono text-xs font-medium text-coralInk mb-2">
                            Not mentioned
                          </p>
                        )}

                        <p className="text-xs text-forestDeep/85 leading-relaxed">{item.reason}</p>
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          {quote && (
                            <button
                              type="button"
                              onClick={() => showSource(item)}
                              aria-label={`Show source for ${item.topic}`}
                              aria-controls={segments.filter((part) => part.items.some((candidate) => candidate.id === item.id)).map((part) => `receipt-${part.start}`).join(' ')}
                              className="inline-flex items-center gap-1 rounded-lg bg-creamSoft px-2.5 py-2 text-xs font-medium text-forest focus-visible:outline-2 focus-visible:outline-forest"
                            >
                              <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                              Show source
                            </button>
                          )}
                          {item.label !== 'confirmed' && (
                            <button
                              type="button"
                              onClick={() => clarifyItem(item)}
                              aria-label={`${answer?.status === 'confirmed' ? 'Review answer for' : 'Clarify'} ${item.topic}`}
                              className="rounded-lg border border-forest/20 px-2.5 py-2 text-xs font-medium text-forestDeep hover:bg-forest/10 focus-visible:outline-2 focus-visible:outline-forest"
                            >
                              {answer?.status === 'confirmed' ? 'Review answer' : 'Clarify'}
                            </button>
                          )}
                          {answer && (
                            <span className="text-xs text-forestDeep/85">
                              {answer.status === 'confirmed' ? 'Answer recorded' : 'Suggestion pending'}
                            </span>
                          )}
                        </div>
                      </motion.article>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </motion.section>
  );
}
