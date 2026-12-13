'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, CheckCircle2, CircleDashed, FileText, LoaderCircle, Sparkles, TriangleAlert } from 'lucide-react';
import Link from 'next/link';
import { BackgroundMedia } from '@/components/background/BackgroundMedia';
import { CountUp } from '@/components/anim/CountUp';
import { CursorTooltip } from '@/components/anim/CursorTooltip';
import { HighlightSweep } from '@/components/anim/HighlightSweep';
import { SplitText } from '@/components/anim/SplitText';
import HoverFillCard from '@/components/HoverFillCard';
import { StatusFlag } from '@/components/StatusFlag';
import { StatusBadge } from '@/components/StatusBadge';
import { STEP_INTROS, pickCopy } from '@/lib/copy';
import type { Item, Label } from '@/lib/schemas';
import { useRheaStore } from '@/lib/store';
import { aiRequestHash } from '@/lib/ai/requestHash';
import { fetchAiQuestions } from '@/lib/ai/browser';
import { fetchAiPlan } from '@/lib/studio/aiPlanClient';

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
  const aiConsent = useRheaStore((s) => s.aiConsent);
  const aiEnabled = useRheaStore((s) => s.aiEnabled);
  const aiQuestions = useRheaStore((s) => s.aiQuestions);
  const aiRegeneratedHash = useRheaStore((s) => s.aiRegeneratedHash);
  const answers = useRheaStore((s) => s.answers);
  const decisionSessionStarted = useRheaStore((s) => s.ui.sessionTopicIds.length > 0);
  const setAiConsent = useRheaStore((s) => s.setAiConsent);
  const startAiQuestions = useRheaStore((s) => s.startAiQuestions);
  const completeAiQuestions = useRheaStore((s) => s.completeAiQuestions);

  const [cursorPos, setCursorPos] = useState({ x: 0, y: 0 });
  const [tooltipItem, setTooltipItem] = useState<Item | null>(null);

  const segments = useMemo(
    () => (analysis ? buildHighlightedSegments(analysis.text, analysis.items) : []),
    [analysis]
  );

  useEffect(() => {
    if (!analysis || !aiEnabled || aiConsent !== 'accepted') return;
    const hash = aiRequestHash(analysis.text, analysis.projectType);
    void fetchAiPlan(analysis, answers, analysis.text, hash);
  }, [analysis, answers, aiEnabled, aiConsent]);

  if (!analysis) return null;

  const counts = {
    confirmed: analysis.items.filter((i) => i.label === 'confirmed').length,
    unclear: analysis.items.filter((i) => i.label === 'unclear').length,
    missing: analysis.items.filter((i) => i.label === 'missing').length,
  };
  const openCount = counts.unclear + counts.missing;
  const currentAiHash = aiRequestHash(analysis.text, analysis.projectType);
  const aiStateIsCurrent = aiQuestions.requestHash === currentAiHash;

  function regenerateAiQuestions() {
    if (!analysis) return;
    if (!aiEnabled || !startAiQuestions(currentAiHash, true)) return;
    void fetchAiQuestions(analysis, currentAiHash).then((result) => {
      completeAiQuestions(currentAiHash, result.status, result.questions);
    });
  }

  return (
    <motion.section
      initial={prefersReduced ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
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
              data-interactive-motion-surface=""
              className="inline-flex items-center gap-1.5 rounded-xl border border-forest/20 bg-cream px-3.5 py-2.5 text-xs font-medium text-forestDeep hover:bg-creamSoft active:bg-forest/10 transition-colors! duration-150! motion-reduce:transition-none! cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Edit request</span>
            </button>

            <button
              type="button"
              onClick={() => setCurrentStep(openCount > 0 ? 3 : 4)}
              data-interactive-motion-surface=""
              className="inline-flex items-center gap-2 rounded-xl bg-coral px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-coral/90 active:bg-coral/80 transition-colors! duration-150! motion-reduce:transition-none! focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer"
            >
              <span>
                {openCount > 0 ? 'Ask me the right questions' : 'Build confirmed brief'}
              </span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {(aiConsent === 'unset' || (aiConsent === 'accepted' && aiEnabled && aiStateIsCurrent)) && (
        <section aria-label="Extra AI questions" className="mb-6 rounded-2xl border border-forest/20 bg-creamSoft/90 p-4 sm:p-5">
          {aiConsent === 'unset' ? (
            <>
              <div className="flex items-start gap-3">
                <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-forest" aria-hidden="true" />
                <p className="text-sm leading-relaxed text-forestDeep">Get a few extra questions about your business? Your request, with emails and phone numbers hidden, is sent to an AI service.</p>
              </div>
              <div className="mt-4 flex flex-wrap gap-2 pl-8">
                <button type="button" onClick={() => setAiConsent('accepted')} className="rounded-xl bg-forest px-4 py-2 text-sm font-medium text-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest">Yes, ask the AI</button>
                <button type="button" onClick={() => setAiConsent('declined')} className="rounded-xl border border-forest/25 bg-cream px-4 py-2 text-sm font-medium text-forestDeep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest">No thanks</button>
              </div>
              <Link href="/privacy" className="mt-3 inline-block pl-8 text-xs text-forestDeep underline underline-offset-2">Read the AI privacy notice</Link>
            </>
          ) : aiQuestions.status === 'idle' ? (
            <p role="status" className="inline-flex items-center gap-2 text-sm text-forestDeep"><CircleDashed className="h-4 w-4" aria-hidden="true" />AI questions status: Not requested</p>
          ) : aiQuestions.status === 'loading' ? (
            <p role="status" className="inline-flex items-center gap-2 text-sm text-forestDeep"><LoaderCircle className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" />Preparing extra questions…</p>
          ) : aiQuestions.status === 'ready' && aiQuestions.questions.length > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p role="status" className="inline-flex items-center gap-2 text-sm text-forestDeep"><CheckCircle2 className="h-4 w-4 text-forest" aria-hidden="true" />{aiQuestions.questions.length} extra question{aiQuestions.questions.length === 1 ? '' : 's'} ready</p>
              {aiRegeneratedHash !== currentAiHash && !decisionSessionStarted && <button type="button" onClick={regenerateAiQuestions} className="rounded-lg border border-forest/25 px-3 py-1.5 text-xs font-medium text-forestDeep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest">Regenerate once</button>}
            </div>
          ) : aiQuestions.status === 'ready' ? (
            <div className="flex flex-wrap items-center justify-between gap-3"><p role="status" className="inline-flex items-center gap-2 text-sm text-forestDeep"><CircleDashed className="h-4 w-4" aria-hidden="true" />AI questions status: No questions available</p>{aiRegeneratedHash !== currentAiHash && !decisionSessionStarted && <button type="button" onClick={regenerateAiQuestions} className="rounded-lg border border-forest/25 px-3 py-1.5 text-xs font-medium text-forestDeep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest">Regenerate once</button>}</div>
          ) : aiQuestions.status === 'failed' ? (
            <div className="flex flex-wrap items-center justify-between gap-3"><p role="status" className="inline-flex items-center gap-2 text-sm text-forestDeep"><TriangleAlert className="h-4 w-4 text-coral" aria-hidden="true" />No extra questions this time.</p>{aiRegeneratedHash !== currentAiHash && !decisionSessionStarted && <button type="button" onClick={regenerateAiQuestions} className="rounded-lg border border-forest/25 px-3 py-1.5 text-xs font-medium text-forestDeep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest">Try again</button>}</div>
          ) : aiQuestions.status === 'disabled' ? (
            <div className="flex flex-wrap items-center justify-between gap-3"><p role="status" className="inline-flex items-center gap-2 text-sm text-forestDeep"><CircleDashed className="h-4 w-4" aria-hidden="true" />AI questions are unavailable right now</p>{aiRegeneratedHash !== currentAiHash && !decisionSessionStarted && <button type="button" onClick={regenerateAiQuestions} className="rounded-lg border border-forest/25 px-3 py-1.5 text-xs font-medium text-forestDeep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest">Regenerate once</button>}</div>
          ) : null}
        </section>
      )}

      {/* Count-up Summary Strip */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className="paper-card rounded-2xl border border-forest/20 p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-forest">Confirmed</p>
            <p className="font-display text-2xl sm:text-3xl font-semibold text-forestDeep">
              <CountUp value={counts.confirmed} />
            </p>
          </div>
          <StatusBadge label="confirmed" compact />
        </div>

        <div className="paper-card rounded-2xl border border-gold/40 p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-forestDeep/80">Unclear</p>
            <p className="font-display text-2xl sm:text-3xl font-semibold text-forestDeep">
              <CountUp value={counts.unclear} />
            </p>
          </div>
          <StatusBadge label="unclear" compact />
        </div>

        <div className="paper-card rounded-2xl border border-coral/40 p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-forestDeep/80">Missing</p>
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
        <div className="lg:col-span-5 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto paper-card rounded-3xl border border-forest/15 p-6">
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
                  onActivate={() => {
                    setHoveredItemId(item.id);
                    const cardEl = document.getElementById(`review-card-${item.id}`);
                    cardEl?.scrollIntoView({
                      behavior: prefersReduced ? 'auto' : 'smooth',
                      block: 'nearest',
                    });
                  }}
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
            if (groupItems.length === 0) return null;

            const fillColor =
              label === 'confirmed'
                ? '#1f4d3a'
                : label === 'unclear'
                  ? '#7d5612'
                  : '#9f3b2a';

            return (
              <div key={label} className="space-y-3">
                <h2 className="font-display text-lg font-semibold text-forestDeep flex items-center gap-2">
                  <span>{heading}</span>
                  <span className="font-mono text-xs text-forestDeep/60">
                    ({groupItems.length})
                  </span>
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {groupItems.map((item, idx) => {
                    const isHovered = hoveredItemId === item.id;
                    const activateCard = () => {
                      setHoveredItemId(item.id);
                      if (label === 'confirmed' && item.quote) {
                        const highlightEl = document.getElementById(`highlight-${item.id}`);
                        highlightEl?.scrollIntoView({
                          behavior: prefersReduced ? 'auto' : 'smooth',
                          block: 'center',
                        });
                      } else if (label !== 'confirmed') {
                        setCurrentStep(3);
                      }
                    };

                    return (
                      <HoverFillCard
                        key={item.id}
                        id={`review-card-${item.id}`}
                        as={motion.article}
                        tabIndex={0}
                        role="button"
                        data-interactive-motion-surface=""
                        initial={prefersReduced ? false : { opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.25, delay: Math.min(idx * 0.03, 0.25) }}
                        onClick={activateCard}
                        onKeyDown={(event: React.KeyboardEvent) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            activateCard();
                          }
                        }}
                        onMouseEnter={() => setHoveredItemId(item.id)}
                        onMouseLeave={() => setHoveredItemId(null)}
                        onFocus={() => setHoveredItemId(item.id)}
                        onBlur={() => setHoveredItemId(null)}
                        fill={fillColor}
                        ink="#fdf8ec"
                        padding="16px"
                        className={`rounded-2xl border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-forest ${
                          isHovered
                            ? 'bg-cream border-forest shadow-md'
                            : 'bg-cream/85 border-forest/15'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <h3 className="font-display text-base font-semibold text-forestDeep leading-snug">
                            {item.topic}
                          </h3>
                          {item.label === 'confirmed' ? (
                            <StatusFlag kind="confirmed" />
                          ) : item.label === 'unclear' ? (
                            <StatusFlag kind="tbc" />
                          ) : (
                            <StatusBadge label="missing" compact />
                          )}
                        </div>

                        {item.quote ? (
                          <div
                            data-review-quote=""
                            className="rounded-xl bg-creamSoft px-2.5 py-1.5 mb-2 font-mono text-xs text-forestDeep"
                          >
                            &ldquo;{item.quote.text}&rdquo;
                          </div>
                        ) : (
                          <p className="font-mono text-xs text-coralInk mb-2">Not mentioned</p>
                        )}

                        <p className="text-xs text-forestDeep/80 leading-relaxed">{item.reason}</p>

                        <p className="mt-2.5 font-mono text-[10px] uppercase tracking-wider text-forestDeep/65">
                          {label === 'confirmed'
                            ? 'Click to highlight quote receipt'
                            : label === 'unclear'
                              ? 'Click to clarify in Decide →'
                              : 'Click to decide →'}
                        </p>
                      </HoverFillCard>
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
