'use client';

import { memo, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
} from 'lucide-react';
import { Button } from '@/components/ui/AuthPrimitives';
import type { Answer } from '@/lib/schemas';
import {
  type HarmonyId,
  type MatchCandidate,
  type SchemeId,
} from '@/lib/studio/color';
import {
  generatePalette,
  type ColourHarmony,
} from '@/lib/studio/colour';
import { contrast, onColor } from '@/lib/studio/contrast';
import { STEP_PRIMARY_LABELS } from '@/lib/studio/copy';
import { NextStepMorphButton } from '@/components/NextStepMorphButton';
import { tokensToCssVars, tokensToDataAttrs } from '@/lib/studio/cssVars';
import { deriveGradientCss } from '@/lib/studio/derive';
import { STUDIO_FONT_STACKS } from '@/lib/studio/fontsLoader';
import { GRADIENT_PRESETS } from '@/lib/studio/gradients';
import {
  CORNERS_PRESETS,
  EXTENDED_LOOKS,
  FONT_PAIRS,
  getBestHarmonyForContext,
  getRecommendedLooks,
  getSuggestedFontPairs,
  getSuggestedMainColours,
  TEXT_SIZE_PRESETS,
  type ExtendedStudioLook,
  type LookId,
  type StudioLook,
} from '@/lib/studio/looks';
import { PALETTES } from '@/lib/studio/palettes';
import type { Block, Tokens } from '@/lib/studio/schema';
import { useDesignStore } from '@/lib/studio/store';
import { BlockRenderer } from './blocks/BlockRenderer';
import { CanvasRoot } from './CanvasRoot';
import { DeviceFrame, type DeviceMode } from './DeviceFrame';
import { applyTokensToElement } from './useCanvasTokens';
import { SemanticActionButton } from '@/components/anim/SemanticActionButton';

function getPreviewCanvasRoot(): HTMLElement | null {
  if (typeof document === 'undefined') return null;
  return document.querySelector<HTMLElement>(
    '[data-tour="preview"] [data-testid="canvas-root"]',
  );
}

function suggestAccessiblePrimary(primary: string): string | null {
  const r = parseInt(primary.slice(1, 3), 16);
  const g = parseInt(primary.slice(3, 5), 16);
  const b = parseInt(primary.slice(5, 7), 16);
  for (let step = 1; step <= 12; step++) {
    const factor = Math.max(0, 1 - step * 0.08);
    const hex = `#${[r, g, b]
      .map((c) => Math.round(c * factor).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()}`;
    if (contrast(onColor(hex), hex) >= 4.5) return hex;
  }
  return '#1F4D3A';
}

const EXTRA_BLEND_COLOURS = ['#EC4899', '#8B5CF6', '#14B8A6'] as const;

const LookMiniPreview = memo(function LookMiniPreview({
  look,
  headerBlock,
  heroBlock,
  pageNames,
}: {
  look: StudioLook;
  headerBlock: Block | undefined;
  heroBlock: Block | undefined;
  pageNames: string[];
}) {
  const vars = useMemo(() => {
    const v = tokensToCssVars(look.tokens, {
      look: 'cleanMinimal',
      mainSource: 'look',
      harmony: 'mono',
      scheme: (look as { scheme?: SchemeId }).scheme ?? 'light',
      manual: [],
      linkGradient: true,
    });
    v['--d-font-heading'] = STUDIO_FONT_STACKS[look.tokens.typography.headingFont];
    v['--d-font-body'] = STUDIO_FONT_STACKS[look.tokens.typography.bodyFont];
    return v as React.CSSProperties;
  }, [look]);

  const attrs = useMemo(() => tokensToDataAttrs(look.tokens), [look.tokens]);
  const ctx = useMemo(
    () => ({
      pageNames,
      activePageName: pageNames[0] ?? 'Home',
      preview: true,
    }),
    [pageNames],
  );

  return (
    <div
      className="relative h-[140px] w-full overflow-hidden rounded-lg border border-forest/15"
      style={{ backgroundColor: look.tokens.colors.background }}
      aria-hidden="true"
    >
      <div
        className="studio-canvas pointer-events-none origin-top-left"
        style={{
          ...vars,
          width: 880,
          transform: 'scale(0.32)',
        }}
        {...attrs}
      >
        {headerBlock ? <BlockRenderer block={headerBlock} context={ctx} /> : null}
        {heroBlock ? <BlockRenderer block={heroBlock} context={ctx} /> : null}
      </div>
    </div>
  );
});

interface StepLookProps {
  device: DeviceMode;
  answers: Answer[];
}

export function StepLook({ device, answers }: StepLookProps) {
  const doc = useDesignStore((s) => s.doc);
  const applyExtendedLook = useDesignStore((s) => s.applyExtendedLook);
  const applyMainColour = useDesignStore((s) => s.applyMainColour);
  const applySuggestedMatch = useDesignStore((s) => s.applySuggestedMatch);
  const resetAllManualTokens = useDesignStore((s) => s.resetAllManualTokens);
  const applyFontPair = useDesignStore((s) => s.applyFontPair);
  const applyTextSize = useDesignStore((s) => s.applyTextSize);
  const applyCorners = useDesignStore((s) => s.applyCorners);
  const applyBlend = useDesignStore((s) => s.applyBlend);
  const applyCustomBlend = useDesignStore((s) => s.applyCustomBlend);
  const setStep = useDesignStore((s) => s.setStep);
  const setAdvancedOpen = useDesignStore((s) => s.setAdvancedOpen);
  const advancedOpen = useDesignStore((s) => s.ui.advancedOpen);

  const prefersReduced = useReducedMotion() ?? false;
  const [advancedHovered, setAdvancedHovered] = useState(false);
  const [advancedFocused, setAdvancedFocused] = useState(false);
  const advancedActive = advancedOpen || advancedHovered || advancedFocused;
  const [selectedLookId, setSelectedLookId] = useState<string | null>(null);
  const [textSizePulse, setTextSizePulse] = useState<{
    id: string;
    seq: number;
  } | null>(null);
  const [cornersPulseId, setCornersPulseId] = useState<string | null>(null);
  const [showAllLooks, setShowAllLooks] = useState(false);
  const [hoveredLookId, setHoveredLookId] = useState<string | null>(null);
  const [previewsReady, setPreviewsReady] = useState(false);
  const [suggestedPrimary, setSuggestedPrimary] = useState<string | null>(null);
  const [suggestColoursOpen, setSuggestColoursOpen] = useState(false);
  const [suggestMatchingOpen, setSuggestMatchingOpen] = useState(false);
  const [suggestFontsOpen, setSuggestFontsOpen] = useState(false);
  const [blendError, setBlendError] = useState<string | null>(null);
  const [suggestLookHint, setSuggestLookHint] = useState(false);
  const [matchIdeas, setMatchIdeas] = useState<{
    active: { harmony: HarmonyId; scheme: SchemeId; reason: string };
    others: MatchCandidate[];
  } | null>(null);

  useEffect(() => {
    const id = requestAnimationFrame(() => setPreviewsReady(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const styleAnswer = answers.find(
    (a) => a.topicId === 'visual_style' && a.status === 'confirmed',
  );
  const suggestedLookId: LookId | null =
    styleAnswer?.choice === 'A'
      ? 'cleanMinimal'
      : styleAnswer?.choice === 'B'
        ? 'boldExpressive'
        : null;

  const firstPage = doc?.pages[0];
  const headerBlock = firstPage?.blocks.find((b) => b.type === 'header');
  const heroBlock = firstPage?.blocks.find((b) => b.type === 'hero');
  const pageNames = useMemo(
    () => doc?.pages.map((p) => p.name) ?? ['Home'],
    [doc?.pages],
  );

  const previewContext = useMemo(
    () => ({
      pageNames,
      activePageName: firstPage?.name ?? 'Home',
      preview: true,
      photos: doc?.photos,
    }),
    [pageNames, firstPage?.name, doc?.photos],
  );

  if (!doc || !firstPage) return null;

  const tokens: Tokens = doc.tokens;
  const activeBlendPreset = tokens.gradient.enabled
    ? GRADIENT_PRESETS.find(
        (preset) =>
          preset.kind === tokens.gradient.kind &&
          preset.angle === tokens.gradient.angle &&
          preset.stops.length === tokens.gradient.stops.length &&
          preset.stops.every(
            (stop, index) =>
              stop.color === tokens.gradient.stops[index]?.color &&
              stop.pos === tokens.gradient.stops[index]?.pos,
          ),
      )
    : undefined;
  const blendGradient = deriveGradientCss(tokens.gradient);
  const flowingBlendGradient = `linear-gradient(${
    tokens.gradient.kind === 'linear' ? tokens.gradient.angle : 110
  }deg, ${tokens.gradient.stops
    .map((stop) => `${stop.color} ${stop.pos}%`)
    .join(', ')})`;
  const nextBlendColour = EXTRA_BLEND_COLOURS.find(
    (colour) => !tokens.gradient.stops.some((stop) => stop.color === colour),
  );
  const canAddBlendColour =
    tokens.gradient.enabled &&
    tokens.gradient.stops.length < 3 &&
    nextBlendColour !== undefined;
  const activeLookId =
    EXTENDED_LOOKS.find(
      (look) =>
        look.baseLookId === doc.colorSystem?.look &&
        look.tokens.colors.primary === tokens.colors.primary &&
        look.tokens.typography.headingFont === tokens.typography.headingFont &&
        look.tokens.shape.radius === tokens.shape.radius &&
        (look.scheme ?? 'light') === (doc.colorSystem?.scheme ?? 'light'),
    )?.id ??
    selectedLookId;
  const primaryContrast = contrast(
    onColor(tokens.colors.primary),
    tokens.colors.primary,
  );
  const primaryReadable = primaryContrast >= 4.5;

  const storedPlan = doc.plan as
    | {
        understanding?: {
          moods?: Array<{ id: string }>;
          explicitColours?: Array<{ id: string; hex: string }>;
        };
        plan?: { type?: string; look?: LookId; palette?: { reason?: string } };
      }
    | null
    | undefined;
  const planType = storedPlan?.plan?.type;
  const planLookId = storedPlan?.plan?.look ?? suggestedLookId;
  const planMoods = (storedPlan?.understanding?.moods ?? []).map((m) => m.id);
  const planExplicitColours = storedPlan?.understanding?.explicitColours ?? [];
  const suggestedColoursList = getSuggestedMainColours(
    planType,
    planMoods,
    planExplicitColours,
  );
  const bestHarmonyPick = getBestHarmonyForContext(planType, planMoods);
  const rankedFontPairs = getSuggestedFontPairs(planType, planMoods);

  const previewTokensImperatively = (nextTokens: Tokens) => {
    const el = getPreviewCanvasRoot();
    if (el) applyTokensToElement(el, nextTokens, doc.colorSystem);
  };

  const restoreCanvasTokens = () => {
    const el = getPreviewCanvasRoot();
    if (el) applyTokensToElement(el, doc.tokens, doc.colorSystem);
  };

  const activeFontPair = FONT_PAIRS.find(
    (p) =>
      p.headingFont === tokens.typography.headingFont &&
      p.bodyFont === tokens.typography.bodyFont,
  );
  const activeTextSize = TEXT_SIZE_PRESETS.find(
    (t) => t.baseSize === tokens.typography.baseSize,
  );
  const activeCorners = CORNERS_PRESETS.find(
    (c) => c.radius === tokens.shape.radius,
  );

  return (
    <div className="grid min-h-0 flex-1 grid-cols-1 lg:overflow-hidden lg:grid-cols-[minmax(360px,40%)_minmax(0,60%)]">
      {/* Left 40%: Look & Make it yours */}
      <div
        style={{ overflowAnchor: 'none' }}
        className="flex min-h-0 flex-col border-r border-forest/15 bg-cream lg:overflow-hidden"
      >
        <div className="min-h-0 flex-1 space-y-6 overflow-x-clip overflow-y-visible p-5 lg:overflow-y-auto">
          <section data-tour="look-cards">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-forestDeep">
                Choose a look
              </h2>
              <div className="flex items-center gap-3">
                <SemanticActionButton kind="suggest" variant="link" active={suggestLookHint} onClick={() => setSuggestLookHint((value) => !value)} label="Suggest a look" className="px-1.5! py-1!" />
                <SemanticActionButton kind="more-looks" variant="link" active={showAllLooks} onClick={() => setShowAllLooks((value) => !value)} label={showAllLooks ? 'Show top 4' : 'Show all 12 looks'} className="px-1.5! py-1!" />
              </div>
            </div>
            {suggestLookHint ? (
              <p className="mt-1.5 text-xs text-forestDeep/80">
                {storedPlan?.plan?.palette?.reason ??
                  'The highlighted card matches your request and site type.'}
              </p>
            ) : null}
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {(showAllLooks
                ? EXTENDED_LOOKS
                : getRecommendedLooks(
                    (doc.plan as { plan?: { type?: string } } | null | undefined)
                      ?.plan?.type,
                  )
              ).map((look: ExtendedStudioLook) => {
                const isSelected = activeLookId === look.id;
                const isSuggested =
                  activeLookId === null && suggestedLookId === look.id;

                const selectExtendedLook = () => {
                  setSelectedLookId(look.id);
                  setSuggestedPrimary(null);
                  setMatchIdeas(null);
                  applyExtendedLook(look);
                };

                return (
                  <div
                    key={look.id}
                    data-tour-look-id={look.id}
                    data-look-hovered={hoveredLookId === look.id}
                    role="button"
                    tabIndex={0}
                    aria-pressed={isSelected}
                    onMouseEnter={() => setHoveredLookId(look.id)}
                    onMouseLeave={() => setHoveredLookId(null)}
                    onClick={selectExtendedLook}
                    style={
                      {
                        '--look-btn-bg': look.hoverTokens.btnBg,
                        '--look-btn-text': look.hoverTokens.btnText,
                        '--look-btn-border': look.hoverTokens.btnBorder,
                        '--look-btn-hover-bg': look.hoverTokens.btnHoverBg,
                        '--look-btn-hover-text': look.hoverTokens.btnHoverText,
                        '--look-btn-hover-border': look.hoverTokens.btnHoverBorder,
                        '--look-btn-hover-shadow': look.hoverTokens.btnHoverShadow,
                        '--look-card-hover-bg': look.hoverTokens.cardHoverBg,
                        '--look-card-hover-border': look.hoverTokens.cardHoverBorder,
                      } as React.CSSProperties
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        selectExtendedLook();
                      }
                    }}
                    className={`studio-look-card flex flex-col gap-2 rounded-2xl border p-3 text-left transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest ${
                      isSelected
                        ? 'border-forest ring-2 ring-forest bg-white'
                        : 'border-forest/15 bg-creamSoft/40 hover:border-forest/50'
                    }`}
                  >
                    {previewsReady ? (
                      <div inert>
                        <LookMiniPreview
                          look={look}
                          headerBlock={headerBlock}
                          heroBlock={heroBlock}
                          pageNames={pageNames}
                        />
                      </div>
                    ) : (
                      <div className="h-[140px] w-full rounded-lg bg-creamSoft" />
                    )}
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-forestDeep">
                        {look.name}
                      </span>
                      {isSelected ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-forest px-2 py-0.5 text-[11px] font-medium text-cream">
                          <Check className="h-3 w-3" aria-hidden="true" />
                          Selected
                        </span>
                      ) : null}
                    </div>
                    <p className="text-[11px] text-forestDeep/75">
                      {look.description}
                    </p>
                    {look.id === planLookId ? (
                      <div
                        data-tour="look-best"
                        className="flex flex-wrap items-center gap-1.5 text-[11px]"
                      >
                        <span className="inline-flex items-center gap-1 rounded-full bg-forest/10 px-2 py-0.5 font-semibold text-forest">
                          Best match for your request
                        </span>
                        {storedPlan?.plan?.palette?.reason ? (
                          <span className="text-forestDeep/75">
                            {storedPlan.plan.palette.reason}
                          </span>
                        ) : null}
                      </div>
                    ) : isSuggested ? (
                      <p className="text-[11px] font-medium text-forest">
                        Suggested from your answer.
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </section>

          <section className="space-y-4 border-t border-forest/15 pt-5">
            <h2 className="font-display text-lg font-semibold text-forestDeep">
              Make it yours
            </h2>

            {/* 1. Main colour */}
            <div data-tour="main-colour" className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold">Main colour</span>
                <span className="font-mono text-forestDeep/80">
                  {tokens.colors.primary}
                </span>
              </div>
              <div data-tour="suggest-match" className="flex flex-wrap items-center gap-2">
                {PALETTES.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    aria-label={`Choose ${p.name} colour ${p.colors.primary}`}
                    onClick={() => {
                      setSuggestedPrimary(null);
                      setMatchIdeas(null);
                      applyMainColour(p.colors.primary);
                    }}
                    className={`h-8 w-8 rounded-full border-2 cursor-pointer ${
                      tokens.colors.primary === p.colors.primary
                        ? 'border-forestDeep scale-110'
                        : 'border-white shadow-sm'
                    }`}
                    style={{ backgroundColor: p.colors.primary }}
                  />
                ))}
                <label className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-forest/20 bg-white px-2.5 text-xs font-medium cursor-pointer">
                  <span>Pick your own</span>
                  <input
                    type="color"
                    aria-label="Pick your own main colour"
                    value={tokens.colors.primary}
                    onChange={(e) => {
                      setSuggestedPrimary(null);
                      setMatchIdeas(null);
                      applyMainColour(e.target.value.toUpperCase());
                    }}
                    className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0"
                  />
                </label>
              </div>

              <div data-tour="colour-suggest" className="flex flex-wrap items-center gap-2">
                <SemanticActionButton kind="suggest" variant="secondary" active={suggestColoursOpen} className="min-h-9! px-2.5! py-1!" onClick={() => setSuggestColoursOpen((value) => !value)} label="Suggest a main colour" />
                <SemanticActionButton kind="suggest" variant="secondary" active={suggestMatchingOpen} className="min-h-9! px-2.5! py-1!" onClick={() => setSuggestMatchingOpen((value) => !value)} label="Suggest matching colours" />
              </div>

              {suggestColoursOpen ? (
                <div className="space-y-1.5 rounded-xl border border-forest/15 bg-cream/60 p-2.5 text-xs">
                  {suggestedColoursList.map((opt) => {
                    const previewPalette = generatePalette(
                      opt.hex,
                      tokens.harmony ?? 'calm',
                      tokens.scheme ?? 'light',
                    );
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onMouseEnter={() =>
                          previewTokensImperatively({
                            ...tokens,
                            colors: previewPalette.colors,
                            gradient: tokens.link?.gradient !== false
                              ? { ...tokens.gradient, stops: previewPalette.gradientStops }
                              : tokens.gradient,
                          })
                        }
                        onMouseLeave={restoreCanvasTokens}
                        onFocus={() =>
                          previewTokensImperatively({
                            ...tokens,
                            colors: previewPalette.colors,
                            gradient: tokens.link?.gradient !== false
                              ? { ...tokens.gradient, stops: previewPalette.gradientStops }
                              : tokens.gradient,
                          })
                        }
                        onBlur={restoreCanvasTokens}
                        onClick={() => {
                          applyMainColour(opt.hex);
                          setSuggestColoursOpen(false);
                        }}
                        className="flex w-full items-center justify-between gap-2 rounded-lg border border-forest/15 bg-white px-2.5 py-2 text-left hover:border-forest cursor-pointer"
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <span
                            className="h-4 w-4 shrink-0 rounded-full border border-black/10"
                            style={{ backgroundColor: opt.hex }}
                          />
                          <span className="font-semibold text-forestDeep">{opt.name}</span>
                          <span className="truncate text-[11px] text-forestDeep/70">
                            {opt.reason}
                          </span>
                        </span>
                        {opt.bestPick ? (
                          <span className="shrink-0 rounded-full bg-forest/10 px-2 py-0.5 text-[10px] font-semibold text-forest">
                            Best pick
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              ) : null}

              {suggestMatchingOpen ? (
                <div
                  data-tour="suggest-match-panel"
                  className="space-y-1.5 rounded-xl border border-forest/15 bg-cream/60 p-2.5 text-xs"
                >
                  {(['calm', 'lively', 'balanced'] as readonly ColourHarmony[]).map(
                    (harmonyOption) => {
                      const previewPalette = generatePalette(
                        tokens.colors.primary,
                        harmonyOption,
                        tokens.scheme ?? 'light',
                      );
                      const isBest = bestHarmonyPick.harmony === harmonyOption;
                      const label =
                        harmonyOption.charAt(0).toUpperCase() +
                        harmonyOption.slice(1);
                      return (
                        <button
                          key={harmonyOption}
                          type="button"
                          onMouseEnter={() =>
                            previewTokensImperatively({
                              ...tokens,
                              colors: previewPalette.colors,
                              harmony: harmonyOption,
                              gradient: tokens.link?.gradient !== false
                                ? { ...tokens.gradient, stops: previewPalette.gradientStops }
                                : tokens.gradient,
                            })
                          }
                          onMouseLeave={restoreCanvasTokens}
                          onFocus={() =>
                            previewTokensImperatively({
                              ...tokens,
                              colors: previewPalette.colors,
                              harmony: harmonyOption,
                              gradient: tokens.link?.gradient !== false
                                ? { ...tokens.gradient, stops: previewPalette.gradientStops }
                                : tokens.gradient,
                            })
                          }
                          onBlur={restoreCanvasTokens}
                          onClick={() => applyMainColour(tokens.colors.primary, harmonyOption)}
                          className={`flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left cursor-pointer ${
                            tokens.harmony === harmonyOption
                              ? 'border-forest bg-white ring-1 ring-forest'
                              : 'border-forest/15 bg-white/80 hover:border-forest'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-forestDeep w-16">
                              {label}
                            </span>
                            <span className="flex items-center gap-1">
                              {[
                                previewPalette.colors.primary,
                                previewPalette.colors.secondary,
                                previewPalette.colors.accent,
                                previewPalette.colors.background,
                                previewPalette.colors.text,
                              ].map((hex, i) => (
                                <span
                                  key={i}
                                  className="h-3.5 w-3.5 rounded-full border border-black/10"
                                  style={{ backgroundColor: hex }}
                                />
                              ))}
                            </span>
                          </div>
                          {isBest ? (
                            <span className="shrink-0 rounded-full bg-forest/10 px-2 py-0.5 text-[10px] font-semibold text-forest">
                              Best pick
                            </span>
                          ) : null}
                        </button>
                      );
                    },
                  )}
                  <p className="text-[11px] text-forestDeep/75">
                    {bestHarmonyPick.reason}
                  </p>
                </div>
              ) : null}

              {matchIdeas ? (
                <div className="space-y-2 rounded-xl border border-forest/15 bg-cream/60 p-2.5 text-xs">
                  <p className="text-forestDeep">{matchIdeas.active.reason}</p>
                  {matchIdeas.others.length > 0 ? (
                    <div className="space-y-1.5">
                      <span className="block font-medium text-forestDeep/80">
                        Other ideas
                      </span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {matchIdeas.others.map((idea) => (
                          <button
                            key={`${idea.harmony}-${idea.scheme}`}
                            type="button"
                            onClick={() => {
                              applySuggestedMatch(idea.harmony, idea.scheme);
                              setMatchIdeas((prev) =>
                                prev
                                  ? {
                                      ...prev,
                                      active: {
                                        harmony: idea.harmony,
                                        scheme: idea.scheme,
                                        reason: idea.reason,
                                      },
                                    }
                                  : null,
                              );
                            }}
                            className={`flex flex-col gap-1 rounded-lg border p-1.5 text-left transition-colors cursor-pointer ${
                              doc.colorSystem?.harmony === idea.harmony &&
                              doc.colorSystem?.scheme === idea.scheme
                                ? 'border-forest bg-white'
                                : 'border-forest/15 bg-white/70 hover:bg-white'
                            }`}
                          >
                            <div className="flex items-center gap-1">
                              {[
                                idea.palette.bg,
                                idea.palette.surface,
                                idea.palette.primary,
                                idea.palette.accent,
                              ].map((hex, idx) => (
                                <span
                                  key={idx}
                                  className="h-3 w-3 rounded-full border border-black/10"
                                  style={{ backgroundColor: hex }}
                                />
                              ))}
                            </div>
                            <span className="truncate text-[11px] font-medium capitalize text-forestDeep">
                              {idea.harmony} {idea.scheme}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : null}

              {(doc.colorSystem?.manual?.length ?? 0) > 0 ? (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-forest/15 bg-white px-2.5 py-2 text-xs">
                  <span className="text-forestDeep">
                    {doc.colorSystem!.manual.length === 1
                      ? '1 colour is set by hand. Reset it to follow Main colour.'
                      : `${doc.colorSystem!.manual.length} colours are set by hand. Reset them to follow Main colour.`}
                  </span>
                  <SemanticActionButton kind="reset" variant="secondary" onClick={() => resetAllManualTokens()} label="Reset" className="min-h-8! shrink-0 px-2! py-1!" />
                </div>
              ) : null}

              {primaryReadable ? (
                <p className="flex items-center gap-1.5 text-xs text-forest">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Easy to read</span>
                </p>
              ) : (
                <div className="space-y-1.5">
                  <p className="flex items-center gap-1.5 text-xs text-[#B8432F]">
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Button text may be hard to read</span>
                  </p>
                  <div className="flex items-center gap-2">
                    <SemanticActionButton
                      kind="fix"
                      variant="secondary"
                      className="min-h-9! px-2.5! py-1!"
                      onClick={() =>
                        setSuggestedPrimary(
                          suggestAccessiblePrimary(tokens.colors.primary),
                        )
                      }
                      label="Fix for me"
                    />
                    {suggestedPrimary ? (
                      <Button
                        variant="primary"
                        className="min-h-9! px-2.5! py-1! text-xs!"
                        onClick={() => {
                          applyMainColour(suggestedPrimary);
                          setSuggestedPrimary(null);
                        }}
                      >
                        Use {suggestedPrimary}
                      </Button>
                    ) : null}
                  </div>
                </div>
              )}
            </div>

            {/* 2. Fonts */}
            <div data-tour="fonts" className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold">Fonts</span>
                <div className="flex items-center gap-2">
                  <SemanticActionButton kind="suggest" variant="link" active={suggestFontsOpen} onClick={() => setSuggestFontsOpen((value) => !value)} label="Suggest fonts" className="px-1!" />
                  <span className="text-forestDeep/80">
                    {activeFontPair ? activeFontPair.name : 'Custom'}
                  </span>
                </div>
              </div>
              {suggestFontsOpen ? (
                <div className="space-y-1.5 rounded-xl border border-forest/15 bg-cream/60 p-2.5 text-xs">
                  {rankedFontPairs.map((pair, idx) => (
                    <button
                      key={pair.id}
                      type="button"
                      onMouseEnter={() =>
                        previewTokensImperatively({
                          ...tokens,
                          typography: {
                            ...tokens.typography,
                            headingFont: pair.headingFont,
                            bodyFont: pair.bodyFont,
                          },
                        })
                      }
                      onMouseLeave={restoreCanvasTokens}
                      onFocus={() =>
                        previewTokensImperatively({
                          ...tokens,
                          typography: {
                            ...tokens.typography,
                            headingFont: pair.headingFont,
                            bodyFont: pair.bodyFont,
                          },
                        })
                      }
                      onBlur={restoreCanvasTokens}
                      onClick={() => {
                        applyFontPair(pair.id);
                        setSuggestFontsOpen(false);
                      }}
                      className="flex w-full items-center justify-between gap-2 rounded-lg border border-forest/15 bg-white px-2.5 py-2 text-left hover:border-forest cursor-pointer"
                    >
                      <span>
                        <span className="font-semibold text-forestDeep">{pair.name}</span>{' '}
                        <span className="text-[11px] text-forestDeep/70">
                          ({pair.subtitle})
                        </span>
                      </span>
                      {idx === 0 ? (
                        <span className="shrink-0 rounded-full bg-forest/10 px-2 py-0.5 text-[10px] font-semibold text-forest">
                          Best pick
                        </span>
                      ) : null}
                    </button>
                  ))}
                </div>
              ) : null}
              <div className="grid grid-cols-2 gap-2">
                {FONT_PAIRS.map((pair) => {
                  const isSelected = activeFontPair?.id === pair.id;
                  return (
                    <button
                      key={pair.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => applyFontPair(pair.id)}
                      className={`min-h-11 rounded-xl border p-2.5 text-left font-sans cursor-pointer ${
                        isSelected
                          ? 'border-forest bg-forest text-cream'
                          : 'border-forest/20 bg-white text-forestDeep hover:border-forest'
                      }`}
                    >
                      <p className="text-xs font-semibold">{pair.name}</p>
                      <p
                        className={`text-[11px] ${
                          isSelected ? 'text-cream/85' : 'text-forestDeep/70'
                        }`}
                      >
                        {pair.subtitle}
                      </p>
                    </button>
                  );
                })}
              </div>
              {activeFontPair ? (
                <div className="rounded-xl border border-forest/15 bg-white p-2.5">
                  <p
                    style={{ fontFamily: STUDIO_FONT_STACKS[activeFontPair.headingFont] }}
                    className="text-sm font-semibold text-forestDeep"
                  >
                    Your headline looks like this
                  </p>
                  <p
                    style={{ fontFamily: STUDIO_FONT_STACKS[activeFontPair.bodyFont] }}
                    className="text-xs text-forestDeep/75"
                  >
                    And your body copy reads like this.
                  </p>
                </div>
              ) : null}
            </div>

            {/* 3. Text size */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold">Text size</span>
                <span className="text-forestDeep/80">
                  {activeTextSize ? activeTextSize.label : `${tokens.typography.baseSize}px`}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {TEXT_SIZE_PRESETS.map((sz) => {
                  const isSelected = tokens.typography.baseSize === sz.baseSize;
                  const justClicked = textSizePulse?.id === sz.id ? textSizePulse.seq : 0;
                  const chars = Array.from(sz.label);
                  const targetScale =
                    sz.id === 'small' ? 0.78 : sz.id === 'large' ? 1.28 : 1;
                  const burstScale =
                    sz.id === 'small'
                      ? [1, 0.66, 0.78]
                      : sz.id === 'large'
                        ? [1, 1.42, 1.28]
                        : [1, 0.96, 1.02, 1];
                  return (
                    <motion.button
                      key={sz.id}
                      type="button"
                      aria-pressed={isSelected}
                      whileTap={prefersReduced ? undefined : { scale: 0.97 }}
                      onClick={() => {
                        applyTextSize(sz.id);
                        setTextSizePulse((prev) => ({
                          id: sz.id,
                          seq: (prev?.seq ?? 0) + 1,
                        }));
                      }}
                      className={`min-h-11 rounded-xl border text-xs font-medium transition-colors duration-200 cursor-pointer ${
                        isSelected
                          ? 'border-forest bg-forest text-cream'
                          : 'border-forest/20 bg-white text-forestDeep hover:border-forest/50'
                      }`}
                    >
                      <span className="sr-only">{sz.label}</span>
                      <span
                        aria-hidden="true"
                        className="inline-flex items-center justify-center"
                      >
                        {chars.map((char, idx) => (
                          <motion.span
                            key={`${sz.id}-${justClicked}-${idx}`}
                            className="inline-block will-change-transform"
                            initial={false}
                            animate={
                              prefersReduced
                                ? { scale: isSelected ? targetScale : 1 }
                                : isSelected && justClicked > 0
                                  ? {
                                      scale: burstScale,
                                      y:
                                        sz.id === 'large'
                                          ? [0, -2.5, 0]
                                          : sz.id === 'small'
                                            ? [0, 1.5, 0]
                                            : [0, -1, 0],
                                      marginInline:
                                        sz.id === 'large'
                                          ? '0.03em'
                                          : sz.id === 'small'
                                            ? '-0.02em'
                                            : '0em',
                                    }
                                  : {
                                      scale: isSelected ? targetScale : 1,
                                      y: 0,
                                      marginInline:
                                        isSelected && sz.id === 'large'
                                          ? '0.03em'
                                          : isSelected && sz.id === 'small'
                                            ? '-0.02em'
                                            : '0em',
                                    }
                            }
                            transition={{
                              duration: prefersReduced ? 0 : 0.36,
                              delay: prefersReduced ? 0 : idx * 0.024,
                              ease: [0.22, 1, 0.36, 1],
                            }}
                          >
                            {char}
                          </motion.span>
                        ))}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* 4. Corners */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold">Corners</span>
                <span className="text-forestDeep/80">
                  {activeCorners ? activeCorners.label : `${tokens.shape.radius}px`}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {CORNERS_PRESETS.map((c) => {
                  const isSelected = tokens.shape.radius === c.radius;
                  const isPulsing = cornersPulseId === c.id && !prefersReduced;
                  const morphAnimate =
                    c.id === 'sharp'
                      ? {
                          borderRadius: [12, 0, 0, 12],
                          scale: [1, 0.96, 1.03, 1],
                          scaleX: [1, 1, 1, 1],
                          scaleY: [1, 1, 1, 1],
                        }
                      : c.id === 'soft'
                        ? {
                            borderRadius: [12, 16, 14, 12],
                            scale: [1, 1.03, 0.99, 1],
                            scaleX: [1, 1.04, 0.99, 1],
                            scaleY: [1, 0.95, 1.02, 1],
                          }
                        : c.id === 'round'
                          ? {
                              borderRadius: [12, 24, 22, 12],
                              scale: [1, 1.04, 1.02, 1],
                              scaleX: [1, 1, 1, 1],
                              scaleY: [1, 1, 1, 1],
                            }
                          : {
                              borderRadius: [12, 999, 999, 12],
                              scale: [1, 1.02, 1, 1],
                              scaleX: [1, 1.07, 1.04, 1],
                              scaleY: [1, 0.9, 0.94, 1],
                            };
                  return (
                    <motion.button
                      key={c.id}
                      type="button"
                      aria-pressed={isSelected}
                      whileTap={prefersReduced ? undefined : { scale: 0.96 }}
                      animate={
                        isPulsing
                          ? morphAnimate
                          : { borderRadius: 12, scale: 1, scaleX: 1, scaleY: 1 }
                      }
                      transition={{
                        duration: prefersReduced ? 0 : isPulsing ? 0.95 : 0.25,
                        times: isPulsing ? [0, 0.24, 0.72, 1] : undefined,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      onAnimationComplete={() => {
                        if (cornersPulseId === c.id) {
                          setCornersPulseId(null);
                        }
                      }}
                      onClick={() => {
                        applyCorners(c.id);
                        setCornersPulseId(c.id);
                      }}
                      className={`min-h-11 border text-xs font-medium transition-colors duration-200 cursor-pointer will-change-transform ${
                        isSelected
                          ? 'border-forest bg-forest text-cream'
                          : 'border-forest/20 bg-white text-forestDeep hover:border-forest/50'
                      }`}
                    >
                      {c.label}
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Colour blend controls */}
          <section className="space-y-3 border-t border-forest/15 pt-4">
            <div className="flex min-h-11 items-center justify-between gap-3">
              <div>
                <span
                  className={`block text-xs font-semibold ${
                    tokens.gradient.enabled
                      ? 'animate-colour-blend bg-clip-text text-transparent'
                      : 'text-forestDeep'
                  }`}
                  style={
                    tokens.gradient.enabled
                      ? {
                          backgroundImage: flowingBlendGradient,
                          backgroundClip: 'text',
                          WebkitBackgroundClip: 'text',
                          color: 'transparent',
                          backgroundSize: '240% 240%',
                        }
                      : undefined
                  }
                >
                  Add a colour blend
                </span>
                <span className="block text-[11px] text-forestDeep/70">
                  {tokens.gradient.enabled ? (
                    <>
                      Blending{' '}
                      <span
                        className="animate-colour-blend bg-clip-text font-semibold text-transparent"
                        style={{
                          backgroundImage: flowingBlendGradient,
                          backgroundClip: 'text',
                          WebkitBackgroundClip: 'text',
                          color: 'transparent',
                          backgroundSize: '240% 240%',
                        }}
                      >
                        {tokens.gradient.stops.length} live colours
                      </span>{' '}
                      across your opening area and main buttons
                    </>
                  ) : (
                    'Applies across your opening area and main buttons'
                  )}
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={tokens.gradient.enabled}
                aria-label="Add a colour blend"
                onClick={() => {
                  const result = applyBlend(
                    tokens.gradient.enabled ? null : GRADIENT_PRESETS[0].id,
                  );
                  setBlendError(result.ok ? null : result.reason);
                }}
                style={
                  tokens.gradient.enabled
                    ? { backgroundImage: flowingBlendGradient }
                    : undefined
                }
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
                  tokens.gradient.enabled
                    ? 'animate-colour-blend border-transparent shadow-sm'
                    : 'border-forest/30 bg-white'
                }`}
              >
                <motion.span
                  animate={{ x: tokens.gradient.enabled ? 20 : 0 }}
                  transition={{
                    type: 'spring',
                    stiffness: 500,
                    damping: 32,
                    duration: prefersReduced ? 0 : undefined,
                  }}
                  className={`ml-1 inline-block h-4 w-4 rounded-full shadow-sm ${
                    tokens.gradient.enabled ? 'bg-white' : 'bg-forestDeep/45'
                  }`}
                />
              </button>
            </div>

            <AnimatePresence initial={false}>
              {tokens.gradient.enabled && (
                <motion.div
                  key="colour-blend-tray"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{
                    duration: prefersReduced ? 0 : 0.28,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="overflow-hidden"
                >
                  <div className="mt-4 border-t border-forest/15 pt-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center">
                        <div
                          className="flex items-center -space-x-2"
                          role="group"
                          aria-label={`${tokens.gradient.stops.length} colours in blend`}
                        >
                          {tokens.gradient.stops.map((stop, index) => (
                            <motion.span
                              key={`${stop.color}-${index}`}
                              initial={
                                prefersReduced
                                  ? false
                                  : { scale: 0, x: -10, opacity: 0 }
                              }
                              animate={{ scale: 1, x: 0, opacity: 1 }}
                              transition={{
                                delay: prefersReduced ? 0 : index * 0.06,
                                type: 'spring',
                                stiffness: 420,
                                damping: 22,
                              }}
                              style={{ backgroundColor: stop.color }}
                              className="h-6 w-6 rounded-full border-2 border-cream shadow-sm"
                              aria-hidden="true"
                            />
                          ))}
                        </div>
                        {canAddBlendColour ? (
                          <SemanticActionButton
                            kind="add-page"
                            variant="secondary"
                            onClick={() => {
                              if (!nextBlendColour) return;
                              const colours = [
                                ...tokens.gradient.stops.map((stop) => stop.color),
                                nextBlendColour,
                              ];
                              const stops = colours.map((color, index) => ({
                                color,
                                pos: Math.round(
                                  (index * 100) / (colours.length - 1),
                                ),
                              }));
                              const result = applyCustomBlend(stops);
                              setBlendError(result.ok ? null : result.reason);
                            }}
                            label="Add colour"
                            className="ml-2.5 min-h-8! rounded-full! px-2.5! py-1! text-[11px]!"
                          />
                        ) : (
                          <span className="ml-2.5 text-[11px] text-forestDeep/65">
                            Maximum 3 colours
                          </span>
                        )}
                      </div>

                      <label className="inline-flex items-center gap-2 text-[11px] font-medium text-forestDeep">
                        Palette
                        <select
                          aria-label="Colour blend palette"
                          value={activeBlendPreset?.id ?? 'custom'}
                          onChange={(event) => {
                            const preset = GRADIENT_PRESETS.find(
                              (option) => option.id === event.currentTarget.value,
                            );
                            if (preset) {
                              const result = applyBlend(preset.id);
                              setBlendError(result.ok ? null : result.reason);
                            }
                          }}
                          className="min-h-8 rounded-lg border border-forest/20 bg-white px-2 text-xs text-forestDeep focus-visible:outline-2 focus-visible:outline-forest"
                        >
                          {!activeBlendPreset && (
                            <option value="custom">Custom blend</option>
                          )}
                          {GRADIENT_PRESETS.map((preset) => (
                            <option key={preset.id} value={preset.id}>
                              {preset.name}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    <motion.div
                      layout
                      aria-label="Live colour blend preview"
                      role="img"
                      style={{ backgroundImage: blendGradient }}
                      className="animate-colour-blend mt-3 h-2.5 w-full rounded-full"
                    />
                    {blendError && (
                      <p role="alert" className="mt-2 text-xs text-coralInk">
                        {blendError}
                      </p>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <motion.button
              type="button"
              data-tour="advanced"
              aria-expanded={advancedOpen}
              onClick={() => setAdvancedOpen(!advancedOpen)}
              onMouseEnter={() => setAdvancedHovered(true)}
              onMouseLeave={() => setAdvancedHovered(false)}
              onFocus={() => setAdvancedFocused(true)}
              onBlur={() => setAdvancedFocused(false)}
              className="group relative inline-flex min-h-10 cursor-pointer items-center gap-1.5 py-1 text-xs font-medium text-[#0B3B2E] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0B3B2E]"
            >
              <svg
                viewBox="0 0 20 22"
                className="h-4 w-4 overflow-visible"
                fill="none"
                aria-hidden="true"
              >
                <motion.line
                  y1="4.5"
                  y2="4.5"
                  animate={{ x1: advancedActive ? 1 : 2, x2: advancedActive ? 19 : 18 }}
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
                <motion.circle
                  cy="4.5"
                  r="1.7"
                  fill="#F6F3EA"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  animate={{ cx: advancedActive ? 13 : 7 }}
                  transition={{
                    type: prefersReduced ? 'tween' : 'spring',
                    stiffness: 380,
                    damping: 22,
                    duration: prefersReduced ? 0 : undefined,
                  }}
                />
                <motion.line
                  y1="9.5"
                  y2="9.5"
                  animate={{ x1: advancedActive ? 1 : 2, x2: advancedActive ? 19 : 18 }}
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
                <motion.circle
                  cy="9.5"
                  r="1.7"
                  fill="#F6F3EA"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  animate={{ cx: advancedActive ? 6 : 12.5 }}
                  transition={{
                    type: prefersReduced ? 'tween' : 'spring',
                    stiffness: 380,
                    damping: 22,
                    delay: prefersReduced ? 0 : 0.03,
                  }}
                />
                <motion.line
                  y1="14.5"
                  y2="14.5"
                  animate={{ x1: advancedActive ? 1 : 2, x2: advancedActive ? 19 : 18 }}
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
                <motion.circle
                  cy="14.5"
                  r="1.7"
                  fill="#F6F3EA"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  animate={{ cx: advancedActive ? 14 : 9 }}
                  transition={{
                    type: prefersReduced ? 'tween' : 'spring',
                    stiffness: 380,
                    damping: 22,
                    delay: prefersReduced ? 0 : 0.06,
                  }}
                />
                <motion.line
                  x1="4"
                  y1="18.5"
                  x2="16"
                  y2="18.5"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  initial={false}
                  animate={{
                    opacity: advancedActive ? 0.65 : 0,
                    scaleX: advancedActive ? 1 : 0.3,
                  }}
                  transition={{ duration: prefersReduced ? 0 : 0.2 }}
                  style={{ transformOrigin: 'center' }}
                />
                <motion.path
                  d="M10 17.4v2.2m-1.1-1.1h2.2"
                  stroke="currentColor"
                  strokeWidth="1"
                  strokeLinecap="round"
                  initial={false}
                  animate={{
                    opacity: advancedActive ? 0.8 : 0,
                    scale: advancedActive ? 1 : 0.5,
                  }}
                  transition={{ duration: prefersReduced ? 0 : 0.18, delay: prefersReduced ? 0 : 0.06 }}
                  style={{ transformOrigin: 'center' }}
                />
              </svg>
              <span className="relative inline-flex items-center gap-1">
                <span>
                  More options
                </span>
                <motion.span
                  aria-hidden="true"
                  initial={false}
                  animate={{
                    opacity: advancedActive ? 1 : 0,
                    x: advancedActive ? 0 : -4,
                    width: advancedActive ? 'auto' : 0,
                  }}
                  transition={{ duration: prefersReduced ? 0 : 0.18 }}
                  className="overflow-hidden font-bold text-[#1A4733]"
                >
                  {advancedOpen ? '−' : '+'}
                </motion.span>
                <motion.span
                  aria-hidden="true"
                  initial={false}
                  animate={{ scaleX: advancedActive ? 1.06 : 1 }}
                  transition={{
                    duration: prefersReduced ? 0 : 0.22,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="absolute -bottom-0.5 left-0 right-0 h-[1.5px] origin-center bg-[#0B3B2E]"
                />
              </span>
            </motion.button>
          </section>
        </div>

        <div className="flex shrink-0 justify-end border-t border-forest/15 bg-cream px-5 py-3">
          <NextStepMorphButton
            onClick={() => setStep(2)}
            secondaryLabel={STEP_PRIMARY_LABELS[1].slice('Next'.length)}
          />
        </div>
      </div>

      {/* Right 60%: Read-only first page preview */}
      <div
        data-tour="preview"
        className="stable-scroll-canvas min-h-0 flex-1 overflow-y-visible bg-creamSoft/30 p-4 lg:h-full lg:overflow-y-auto"
      >
        <DeviceFrame device={device}>
          <div className="transition-colors duration-200">
            <CanvasRoot pageName={firstPage.name} editMode={false}>
              {firstPage.blocks.map((block) => (
                <BlockRenderer
                  key={block.id}
                  block={block}
                  context={previewContext}
                />
              ))}
            </CanvasRoot>
          </div>
        </DeviceFrame>
      </div>
    </div>
  );
}
