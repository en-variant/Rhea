'use client';

import { useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import {
  Check,
  HelpCircle,
  LoaderCircle,
  Plus,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/AuthPrimitives';
import type { Analysis, Answer, Quote } from '@/lib/schemas';
import type { AiCommonRequirement } from '@/lib/studio/aiPlan';
import { derivePalette } from '@/lib/studio/color';
import { FRIENDLY_BLOCKS } from '@/lib/studio/copy';
import { STUDIO_LOOKS } from '@/lib/studio/looks';
import {
  BUSINESS_TYPE_PLANS,
  type LayoutPlan,
  type PlannedBlock,
} from '@/lib/studio/plan';
import type { BlockType } from '@/lib/studio/schema';
import { useDesignStore } from '@/lib/studio/store';
import { KineticActionButton } from './KineticAction';
import {
  BUSINESS_TYPE_IDS,
  type BusinessTypeId,
  type Understanding,
} from '@/lib/studio/understand';
import { autoFillPhotos } from './PhotoPickerModal';

export interface StepPlanAiState {
  status: 'idle' | 'loading' | 'ok' | 'fallback' | 'disabled' | 'failed';
  note?: string;
  commonRequirements: AiCommonRequirement[];
  regenerateCount: number;
  onRegenerate?: () => void;
}

interface StepPlanProps {
  requestText: string;
  analysis: Analysis | null;
  answers: Answer[];
  siteName?: string;
  aiState?: StepPlanAiState;
  onDeleteNotice?: (message: string) => void;
}

function getFriendlySectionName(sectionKey: string): string {
  const friendly = FRIENDLY_BLOCKS[sectionKey as BlockType];
  if (friendly) return friendly.name;
  const fallback: Record<string, string> = {
    cardGrid: 'Highlights grid',
    aboutBio: 'About section',
    menuList: 'Menu',
    openingHours: 'Opening hours',
    mapLocation: 'Map and location',
    pricingTable: 'Pricing table',
    bookingForm: 'Booking form',
    testimonials: 'Testimonials',
    faq: 'FAQ',
    team: 'Team',
    logoStrip: 'Logo strip',
    videoSection: 'Video section',
    announcementBar: 'Announcement bar',
    steps: 'How it works',
    stats: 'Key numbers',
    cart: 'Cart',
    checkoutForm: 'Checkout',
    orderConfirmation: 'Order confirmed',
  };
  return fallback[sectionKey] ?? sectionKey;
}

export function StepPlan({
  requestText,
  analysis,
  answers,
  siteName,
  aiState,
  onDeleteNotice,
}: StepPlanProps) {
  const prefersReduced = useReducedMotion() ?? false;
  const doc = useDesignStore((s) => s.doc);
  const setStep = useDesignStore((s) => s.setStep);
  const replanBusinessType = useDesignStore((s) => s.replanBusinessType);
  const acceptAllPlanSuggestions = useDesignStore(
    (s) => s.acceptAllPlanSuggestions,
  );
  const removeAllPlanSuggestions = useDesignStore(
    (s) => s.removeAllPlanSuggestions,
  );
  const removePlanBlock = useDesignStore((s) => s.removePlanBlock);
  const addPlannedSection = useDesignStore((s) => s.addPlannedSection);
  const startFromBlankPage = useDesignStore((s) => s.startFromBlankPage);

  const [activeQuote, setActiveQuote] = useState<Quote | null>(null);
  const [openWhyKey, setOpenWhyKey] = useState<string | null>(null);
  const [removingPlanKey, setRemovingPlanKey] = useState<string | null>(null);
  const [removingAllSuggested, setRemovingAllSuggested] = useState(false);

  if (!doc) return null;

  const stored = doc.plan as
    | { understanding: Understanding; plan: LayoutPlan }
    | null
    | undefined;

  if (!stored?.plan || !stored?.understanding) {
    return (
      <div className="mx-auto max-w-2xl p-6 space-y-4">
        <div
          data-tour="plan-card"
          className="space-y-2 rounded-2xl border border-forest/15 bg-creamSoft/60 p-5"
        >
          <h1 className="font-serif text-2xl text-forestDeep">
            We prepared this from your request
          </h1>
          <p className="text-sm text-forestDeep/80">
            Your starting layout is ready to style and edit.
          </p>
        </div>
        <div data-tour="plan-buttons" className="flex flex-wrap gap-3">
          <Button variant="primary" onClick={() => setStep(1)}>
            Looks good, start
          </Button>
          <Button
            variant="secondary"
            onClick={() => startFromBlankPage(siteName)}
          >
            Start from a blank page
          </Button>
        </div>
      </div>
    );
  }

  const { understanding, plan } = stored;
  const lookPreset =
    STUDIO_LOOKS.find((l) => l.id === plan.look) ?? STUDIO_LOOKS[0];
  const lookHarmony =
    plan.look === 'boldExpressive'
      ? 'complement'
      : plan.look === 'warmFriendly'
        ? 'analogous'
        : 'mono';
  const derived = derivePalette({
    main: plan.palette.main,
    harmony: lookHarmony,
    scheme: plan.palette.scheme,
    linkGradient: true,
  });

  const explicitItems: Array<{ pageName: string; block: PlannedBlock }> = [];
  const answeredItems: Array<{ pageName: string; block: PlannedBlock }> = [];
  const suggestedItems: Array<{ pageName: string; block: PlannedBlock }> = [];

  for (const pg of plan.pages) {
    for (const blk of pg.blocks) {
      if (blk.level === 'explicit') explicitItems.push({ pageName: pg.name, block: blk });
      else if (blk.level === 'answered') answeredItems.push({ pageName: pg.name, block: blk });
      else if (blk.level === 'suggested') suggestedItems.push({ pageName: pg.name, block: blk });
    }
  }

  const needsTypePrompt =
    understanding.businessType.confidence === 'low' ||
    understanding.businessType.id === 'other';
  const likelyTypes = understanding.businessType.likelyTypes ?? [
    'cafe_restaurant',
    'agency_consulting',
    'portfolio_creative',
    'professional_services',
  ];

  const renderReason = (reason: string, quote?: Quote) => {
    if (!quote || !requestText) {
      return <span className="text-xs text-forestDeep/75">{reason}</span>;
    }
    return (
      <span className="text-xs text-forestDeep/75">
        {reason}{' '}
        <button
          type="button"
          onClick={() =>
            setActiveQuote((prev) =>
              prev?.start === quote.start && prev?.end === quote.end
                ? null
                : quote,
            )
          }
          className="underline text-forest hover:text-forestDeep cursor-pointer"
        >
          See in your request
        </button>
      </span>
    );
  };

  const handleRemovePlanBlock = (pageName: string, sectionKey: string) => {
    const itemKey = `${pageName}-${sectionKey}`;
    if (removingPlanKey !== null || removingAllSuggested) return;

    const finish = () => {
      const result = removePlanBlock(pageName, sectionKey);
      setRemovingPlanKey(null);
      if (result.ok) {
        onDeleteNotice?.(
          `${getFriendlySectionName(sectionKey)} removed from ${pageName}.`,
        );
      }
    };

    if (prefersReduced) {
      finish();
      return;
    }

    setRemovingPlanKey(itemKey);
    window.setTimeout(finish, 240);
  };

  const handleRemoveAllSuggestions = () => {
    if (removingPlanKey !== null || removingAllSuggested) return;

    const finish = () => {
      const result = removeAllPlanSuggestions();
      setRemovingAllSuggested(false);
      if (result.ok) onDeleteNotice?.('Suggested sections removed.');
    };

    if (prefersReduced) {
      finish();
      return;
    }

    setRemovingAllSuggested(true);
    window.setTimeout(finish, 240);
  };

  const renderGroup = (
    title: string,
    items: Array<{ pageName: string; block: PlannedBlock }>,
    showSuggestedChip: boolean,
  ) => {
    if (items.length === 0) return null;
    return (
      <div className="space-y-2">
        <h3 className="font-mono text-[11px] uppercase tracking-wide text-forestDeep/70">
          {title}
        </h3>
        <div className="space-y-1.5">
          {items.map(({ pageName, block }) => {
            const itemKey = `${pageName}-${block.sectionKey}`;
            const isAiSuggested = Boolean(
              block.props &&
                (block.props.aiSuggested === true ||
                  typeof block.props.aiWhy === 'string'),
            );
            const aiWhyText =
              block.props && typeof block.props.aiWhy === 'string'
                ? block.props.aiWhy
                : null;
            const whyExpanded = openWhyKey === itemKey;
            return (
            <div
              key={itemKey}
              className={`flex items-start justify-between gap-3 rounded-xl border border-forest/15 bg-white px-3 py-2 ${
                removingPlanKey === itemKey ||
                (removingAllSuggested && showSuggestedChip)
                  ? 'studio-delete-exit'
                  : ''
              }`}
            >
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium text-forestDeep">
                    {getFriendlySectionName(block.sectionKey)}
                  </span>
                  <span className="rounded-md bg-creamSoft px-1.5 py-0.5 text-[11px] text-forestDeep/80">
                    {pageName}
                  </span>
                  {showSuggestedChip ? (
                    <span className="rounded-md bg-forest/10 px-1.5 py-0.5 text-[11px] font-medium text-forest">
                      {isAiSuggested ? 'Suggested by AI' : 'Suggested'}
                    </span>
                  ) : null}
                  {(showSuggestedChip || aiWhyText) ? (
                    <button
                      type="button"
                      onClick={() =>
                        setOpenWhyKey((prev) =>
                          prev === itemKey ? null : itemKey,
                        )
                      }
                      aria-expanded={whyExpanded}
                      className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-forest hover:bg-creamSoft cursor-pointer"
                    >
                      <HelpCircle className="h-3 w-3" aria-hidden="true" />
                      <span>Why?</span>
                    </button>
                  ) : null}
                </div>
                <div>{renderReason(block.reason, block.quote)}</div>
                {whyExpanded ? (
                  <p className="mt-1 rounded-lg bg-creamSoft/70 px-2.5 py-1.5 text-xs text-forestDeep/90">
                    {aiWhyText ?? block.reason}
                  </p>
                ) : null}
              </div>
              <KineticActionButton
                kind="delete"
                label={`Remove ${getFriendlySectionName(block.sectionKey)}`}
                variant="ghost"
                actionDelayMs={0}
                type="button"
                aria-label={`Remove ${getFriendlySectionName(block.sectionKey)}`}
                disabled={removingPlanKey !== null || removingAllSuggested}
                onClick={() => handleRemovePlanBlock(pageName, block.sectionKey)}
                className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-medium text-[#B8432F] hover:bg-creamSoft cursor-pointer shrink-0"
              />
            </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-0 flex-1 overflow-y-visible px-4 py-6 lg:h-full lg:overflow-y-auto">
      <div className="mx-auto max-w-3xl space-y-6 rounded-2xl border border-forest/15 bg-creamSoft/60 p-6 shadow-sm">
        <div data-tour="plan-card" className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <h1 className="font-serif text-2xl text-forestDeep">
                We prepared this from your request
              </h1>
              <p className="text-sm text-forestDeep/80">
                Check what we picked for your site, remove anything you do not want,
                or start fresh.
              </p>
            </div>
            {aiState?.onRegenerate ? (
              <Button
                variant="secondary"
                className="min-h-9! px-3! py-1.5! text-xs!"
                disabled={
                  aiState.status === 'loading' || aiState.regenerateCount >= 3
                }
                onClick={aiState.onRegenerate}
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                {aiState.regenerateCount >= 3
                  ? '3 of 3 used'
                  : 'Regenerate suggestions'}
              </Button>
            ) : null}
          </div>

          {aiState?.status === 'loading' ? (
            <div
              role="status"
              className="flex items-center gap-2 rounded-xl border border-forest/20 bg-white px-3.5 py-2.5 text-xs text-forestDeep"
            >
              <LoaderCircle
                className="h-4 w-4 text-forest"
                aria-hidden="true"
              />
              <span>Thinking about your kind of site...</span>
            </div>
          ) : null}

          {(aiState?.status === 'fallback' || aiState?.status === 'failed') &&
          aiState.note ? (
            <div
              role="status"
              className="rounded-xl border border-forest/20 bg-white px-3.5 py-2 text-xs text-forestDeep/85"
            >
              {aiState.note}
            </div>
          ) : null}

          {/* Type of site */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-forest/15 bg-white p-4">
            <div className="space-y-0.5">
              <p className="font-mono text-[11px] uppercase tracking-wide text-forestDeep/70">
                Type of site
              </p>
              <p className="text-base font-semibold text-forestDeep">
                {plan.typeLabel}
              </p>
              <div>{renderReason(plan.typeReason, plan.typeQuote)}</div>
              {understanding.businessType.source === 'ai' ? (
                <p className="text-xs text-[#B8432F]">
                  Guessed by AI from your request. Please check.
                </p>
              ) : null}
            </div>
            <label className="flex items-center gap-2 text-xs">
              <span className="font-medium text-forestDeep">Change</span>
              <select
                aria-label="Change type of site"
                value={plan.type}
                onChange={(e) =>
                  replanBusinessType(
                    e.target.value as BusinessTypeId,
                    analysis,
                    answers,
                    { requestText, siteName },
                  )
                }
                className="min-h-10 rounded-lg border border-forest/20 bg-creamSoft/40 px-2.5 text-xs text-forestDeep"
              >
                {BUSINESS_TYPE_IDS.map((id) => (
                  <option key={id} value={id}>
                    {BUSINESS_TYPE_PLANS[id].label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {/* Low confidence / Other prompt (B.3) */}
        {needsTypePrompt ? (
          <div className="space-y-2 rounded-xl border border-forest/20 bg-white p-4">
            <p className="text-sm font-semibold text-forestDeep">
              What kind of site is this?
            </p>
            <div className="flex flex-wrap gap-2">
              {likelyTypes.slice(0, 4).map((t) => (
                <Button
                  key={t}
                  variant={plan.type === t ? 'primary' : 'secondary'}
                  className="min-h-9! px-3! py-1.5! text-xs!"
                  onClick={() =>
                    replanBusinessType(t, analysis, answers, {
                      requestText,
                      siteName,
                    })
                  }
                >
                  {BUSINESS_TYPE_PLANS[t].label}
                </Button>
              ))}
              <Button
                variant={plan.type === 'other' ? 'primary' : 'secondary'}
                className="min-h-9! px-3! py-1.5! text-xs!"
                onClick={() =>
                  replanBusinessType('other', analysis, answers, {
                    requestText,
                    siteName,
                  })
                }
              >
                Something else
              </Button>
            </div>
          </div>
        ) : null}

        {/* Highlighted quote viewer */}
        {activeQuote && requestText ? (
          <div className="rounded-xl border border-forest/25 bg-white p-3 text-xs text-forestDeep space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-semibold">From your request</span>
              <button
                type="button"
                onClick={() => setActiveQuote(null)}
                className="underline text-forest cursor-pointer"
              >
                Hide
              </button>
            </div>
            <p className="leading-relaxed">
              {requestText.slice(0, activeQuote.start)}
              <mark className="rounded bg-coral/20 px-1 font-medium text-forestDeep">
                {requestText.slice(activeQuote.start, activeQuote.end)}
              </mark>
              {requestText.slice(activeQuote.end)}
            </p>
          </div>
        ) : null}

        {/* Pages */}
        <div className="space-y-2">
          <h2 className="font-mono text-[11px] uppercase tracking-wide text-forestDeep/70">
            Pages
          </h2>
          <div className="flex flex-wrap gap-2">
            {plan.pages.map((pg) => (
              <div
                key={pg.name}
                className="inline-flex items-center gap-2 rounded-xl border border-forest/15 bg-white px-3 py-1.5 text-xs"
              >
                <span className="font-medium text-forestDeep">{pg.name}</span>
                <span className="rounded bg-creamSoft px-1.5 py-0.5 text-[11px] text-forestDeep/75">
                  {pg.nameSource === 'answer'
                    ? 'From your answer'
                    : 'Suggested name'}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Sections */}
        <div data-tour="plan-sections" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-mono text-[11px] uppercase tracking-wide text-forestDeep/70">
              Sections
            </h2>
            {suggestedItems.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="secondary"
                  className="min-h-9! px-2.5! py-1! text-xs!"
                  onClick={() => acceptAllPlanSuggestions()}
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Accept all suggestions
                </Button>
                <KineticActionButton
                  kind="delete"
                  label="Remove all suggestions"
                  variant="secondary"
                  className="min-h-9! px-2.5! py-1! text-xs!"
                  actionDelayMs={0}
                  disabled={removingPlanKey !== null || removingAllSuggested}
                  onClick={handleRemoveAllSuggestions}
                />
              </div>
            ) : null}
          </div>

          {renderGroup('You asked for', explicitItems, false)}
          {renderGroup('From your answers', answeredItems, false)}
          {renderGroup('Suggested', suggestedItems, true)}
        </div>

        {/* Common requirements checklist (Spec 5 A.6) */}
        {aiState && aiState.commonRequirements.length > 0 ? (
          <div className="space-y-2.5">
            <h2 className="font-mono text-[11px] uppercase tracking-wide text-forestDeep/70">
              Common requirements
            </h2>
            <div className="space-y-1.5">
              {aiState.commonRequirements.map((req, idx) => {
                const alreadyInPlan = req.sectionKey
                  ? doc.pages.some((p) =>
                      p.blocks.some((b) => b.type === req.sectionKey),
                    )
                  : false;
                return (
                  <div
                    key={`${req.title}-${idx}`}
                    className="flex items-start justify-between gap-3 rounded-xl border border-forest/15 bg-white px-3 py-2"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium text-forestDeep">
                          {req.title}
                        </span>
                        <span className="rounded bg-creamSoft px-1.5 py-0.5 text-[11px] text-forestDeep/80">
                          {req.level}
                        </span>
                      </div>
                      <p className="text-xs text-forestDeep/75">{req.why}</p>
                    </div>
                    {req.sectionKey ? (
                      alreadyInPlan ? (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-forest/10 px-2.5 py-1 text-xs font-medium text-forest shrink-0">
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          Added
                        </span>
                      ) : (
                        <Button
                          variant="secondary"
                          className="min-h-9! px-2.5! py-1! text-xs! shrink-0"
                          onClick={() =>
                            addPlannedSection(req.sectionKey!, req.why)
                          }
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          Add it
                        </Button>
                      )
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* Left out */}
        {plan.notes.length > 0 ? (
          <div
            data-tour="plan-leftout"
            className="space-y-1.5 rounded-xl border border-forest/15 bg-white p-3.5 text-xs text-forestDeep/85"
          >
            <p className="font-mono text-[11px] uppercase tracking-wide text-forestDeep/70">
              Left out
            </p>
            {plan.notes.map((n, i) => (
              <p key={i}>{n.text}</p>
            ))}
          </div>
        ) : null}

        {/* Look and colours */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-forest/15 bg-white p-4">
          <div className="space-y-0.5">
            <p className="font-mono text-[11px] uppercase tracking-wide text-forestDeep/70">
              Look and colours
            </p>
            <p className="text-sm font-semibold text-forestDeep">
              {lookPreset.name}
            </p>
            <div>{renderReason(plan.palette.reason, plan.palette.quote)}</div>
          </div>
          <div className="flex items-center gap-2" aria-label="Planned colour swatches">
            {[derived.primary, derived.bg, derived.accent].map((hex, i) => (
              <span
                key={i}
                title={hex}
                className="h-7 w-7 rounded-full border border-forest/20"
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
        </div>

        {/* Start buttons */}
        <div data-tour="plan-buttons" className="flex flex-wrap items-center gap-3 pt-2">
          <Button
            variant="primary"
            onClick={() => {
              void autoFillPhotos(plan.photoCategory);
              setStep(1);
            }}
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Looks good, start
          </Button>
          <Button
            variant="secondary"
            onClick={() => startFromBlankPage(siteName)}
          >
            Start from a blank page
          </Button>
        </div>
      </div>
    </div>
  );
}
