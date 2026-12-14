'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { FileText } from 'lucide-react';
import { BackgroundMedia } from '@/components/background/BackgroundMedia';
import { CountUp } from '@/components/anim/CountUp';
import { CursorTooltip } from '@/components/anim/CursorTooltip';
import { HighlightSweep } from '@/components/anim/HighlightSweep';
import { SplitText } from '@/components/anim/SplitText';
import HoverFillCard from '@/components/HoverFillCard';
import { StatusFlag } from '@/components/StatusFlag';
import { StatusBadge } from '@/components/StatusBadge';
import { AiQuestionsPanel } from '@/components/steps/AiQuestionsPanel';
import { ReviewHeaderActions } from '@/components/steps/ReviewHeaderActions';
import { STEP_INTROS, pickCopy } from '@/lib/copy';
import { useLoading } from '@/components/LoadingProvider';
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
  { label: 'confirmed', heading: 'Confirmed by your words' },
  { label: 'unclear', heading: 'Unclear wording flagged' },
  { label: 'missing', heading: 'Missing (not mentioned)' },
];

const CARD_HOVER_STYLES: Record<
  Label,
  { fill: string; hover: string; active: string; quoteActive: string }
> = {
  confirmed: {
    fill: 'rgba(31,77,58,0.12)',
    hover: 'hover:bg-[#1F4D3A]/12 hover:border-[#1F4D3A]/65',
    active: 'bg-[#1F4D3A]/12 border-[#1F4D3A]/65',
    quoteActive: 'border-[#1F4D3A]/30 bg-[#F7F1E3]',
  },
  unclear: {
    fill: 'rgba(254,240,138,0.75)',
    hover: 'hover:bg-[#FEF08A]/75 hover:border-[#D9A441]',
    active: 'bg-[#FEF08A]/75 border-[#D9A441]',
    quoteActive: 'border-[#D9A441]/50 bg-[#F7F1E3]',
  },
  missing: {
    fill: 'rgba(255,111,89,0.15)',
    hover: 'hover:bg-[#FF6F59]/15 hover:border-[#FF6F59]',
    active: 'bg-[#FF6F59]/15 border-[#FF6F59]',
    quoteActive: 'border-[#FF6F59]/40 bg-[#F7F1E3]',
  },
};

export function StepReview() {
  const prefersReduced = useReducedMotion();
  const { withLoader } = useLoading();
  const analysis = useRheaStore((s) => s.analysis);
  const hoveredItemId = useRheaStore((s) => s.hoveredItemId);
  const setHoveredItemId = useRheaStore((s) => s.setHoveredItemId);
  const setCurrentStep = useRheaStore((s) => s.setCurrentStep);
  const aiConsent = useRheaStore((s) => s.aiConsent);
  const aiEnabled = useRheaStore((s) => s.aiEnabled);
  const aiQuestions = useRheaStore((s) => s.aiQuestions);
  const aiRegeneratedHash = useRheaStore((s) => s.aiRegeneratedHash);
  const aiTryCount = useRheaStore((s) => s.aiTryCount ?? 0);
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
    void withLoader(
      () => fetchAiQuestions(analysis, currentAiHash),
      [
        'Redacting private details',
        'Reviewing unanswered gaps',
        'Drafting tailored questions',
      ],
      500,
      'inline',
    ).then((result) => {
      completeAiQuestions(currentAiHash, result.status, result.questions, result.source, result.message);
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

          <ReviewHeaderActions
            continueLabel={openCount > 0 ? 'Ask me the right questions' : 'Build confirmed brief'}
            onEditRequest={() => setCurrentStep(1)}
            onAskQuestions={() => setCurrentStep(openCount > 0 ? 3 : 4)}
          />
        </div>
      </div>

      {(aiConsent === 'unset' || (aiConsent === 'accepted' && aiEnabled && aiStateIsCurrent)) && (
        <AiQuestionsPanel
          consent={aiConsent === 'unset' ? 'unset' : 'accepted'}
          status={aiQuestions.status}
          questions={aiQuestions.questions}
          source={aiQuestions.source ?? null}
          message={aiQuestions.message ?? null}
          canRegenerate={aiTryCount < 3 && aiRegeneratedHash !== currentAiHash && (
            !decisionSessionStarted || aiQuestions.status === 'failed' || aiQuestions.status === 'disabled'
          )}
          onAccept={() => setAiConsent('accepted')}
          onDecline={() => setAiConsent('declined')}
          onRegenerate={regenerateAiQuestions}
        />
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
                    const hoverStyles = CARD_HOVER_STYLES[item.label];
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
                        fill={hoverStyles.fill}
                        ink="#14352A"
                        padding="16px"
                        className={`group rounded-2xl border text-[#14352A] transition-colors duration-200 motion-reduce:transition-none cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest hover:text-[#14352A] ${hoverStyles.hover} ${
                          isHovered
                            ? `${hoverStyles.active} text-[#14352A] shadow-md`
                            : 'bg-[#F7F1E3]/70 border-[#14352A]/12 text-[#14352A]'
                        }`}
                      >
                        <div className="mb-2 flex items-start justify-between gap-3">
                          <h3 className="min-w-0 flex-1 font-display text-base font-semibold leading-snug text-[#14352A]">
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
                            data-review-quote={item.label}
                            className={`mb-2 rounded-xl border px-2.5 py-1.5 font-mono text-xs text-[#14352A] transition-colors duration-200 ${
                              item.label === 'confirmed'
                                ? 'bg-[#EFE6D0]/75 border-transparent group-hover:bg-[#F7F1E3] group-hover:border-[#1F4D3A]/30'
                                : item.label === 'unclear'
                                  ? 'bg-[#EFE6D0]/75 border-transparent group-hover:bg-[#F7F1E3] group-hover:border-[#D9A441]/50'
                                  : 'bg-[#EFE6D0]/75 border-transparent group-hover:bg-[#F7F1E3] group-hover:border-[#FF6F59]/40'
                            } ${isHovered ? hoverStyles.quoteActive : ''}`}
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
