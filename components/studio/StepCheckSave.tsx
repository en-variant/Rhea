'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Cog,
  Download,
  Plus,
  Puzzle,
  Settings,
  SkipForward,
  Wrench,
} from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { AnimatedButtonLabel } from '@/components/AnimatedButtonLabel';
import { Button } from '@/components/ui/AuthPrimitives';
import type { Answer } from '@/lib/schemas';
import { repairContrastColors, runDesignChecks } from '@/lib/studio/checks';
import { STEP_PRIMARY_LABELS } from '@/lib/studio/copy';
import {
  generateDesignJson,
  generateDesignSummaryMd,
  generateTokensCss,
} from '@/lib/studio/export';
import { FONT_MAP } from '@/lib/studio/fonts';
import {
  CORNERS_PRESETS,
  FONT_PAIRS,
  STUDIO_LOOKS,
  TEXT_SIZE_PRESETS,
} from '@/lib/studio/looks';
import { useDesignStore, type ActionResult } from '@/lib/studio/store';
import { BlockRenderer } from './blocks/BlockRenderer';
import { CanvasRoot } from './CanvasRoot';
import { DeviceFrame, type DeviceMode } from './DeviceFrame';
import { useDismissOnOutside } from './useDismissOnOutside';
import { KineticActionButton } from './KineticAction';
import { FindFreelancerPillButton } from './FindFreelancerPillButton';

interface StepCheckSaveProps {
  device: DeviceMode;
  answers: Answer[];
  onOpenQuestion: (topicId: string) => void;
  onSaveDesign: () => void;
  onFindFreelancer: () => void;
}

type CheckItemAnimation = 'fix' | 'add' | 'skip';

function triggerDownload(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function StepCheckSave({
  device,
  answers,
  onOpenQuestion,
  onSaveDesign,
  onFindFreelancer,
}: StepCheckSaveProps) {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const doc = useDesignStore((s) => s.doc);
  const setStep = useDesignStore((s) => s.setStep);
  const setIncludeReferencePhotos = useDesignStore((s) => s.setIncludeReferencePhotos);
  const setSlotPhotos = useDesignStore((s) => s.setSlotPhotos);
  const setActivePage = useDesignStore((s) => s.setActivePage);
  const fillSocket = useDesignStore((s) => s.fillSocket);
  const skipSocket = useDesignStore((s) => s.skipSocket);
  const ignoreMismatch = useDesignStore((s) => s.ignoreMismatch);

  const [downloadOpen, setDownloadOpen] = useState(false);
  const [checkFeedback, setCheckFeedback] = useState<{
    message: string;
    error: boolean;
  } | null>(null);
  const [fixPopup, setFixPopup] = useState<{
    title: string;
    details: string;
    error: boolean;
  } | null>(null);
  const [activeCheckAction, setActiveCheckAction] = useState<{
    itemKey: string;
    animation: CheckItemAnimation;
  } | null>(null);
  const downloadRef = useRef<HTMLElement | null>(null);
  const checkActionTimeoutRef = useRef<number | null>(null);
  useDismissOnOutside(downloadRef, downloadOpen, () => setDownloadOpen(false));

  useEffect(
    () => () => {
      if (checkActionTimeoutRef.current !== null) {
        window.clearTimeout(checkActionTimeoutRef.current);
      }
    },
    [],
  );

  useEffect(() => {
    if (!checkFeedback) return;
    const timer = window.setTimeout(() => setCheckFeedback(null), 5000);
    return () => window.clearTimeout(timer);
  }, [checkFeedback]);

  const report = useMemo(
    () => (doc ? runDesignChecks(doc, answers) : null),
    [doc, answers],
  );

  const activePage = useMemo(
    () => doc?.pages.find((p) => p.id === doc.activePageId) ?? doc?.pages[0],
    [doc],
  );
  const pageNames = useMemo(() => doc?.pages.map((p) => p.name) ?? [], [doc]);
  const previewContext = useMemo(
    () => ({
      pageNames,
      activePageName: activePage?.name ?? '',
      preview: true,
      photos: doc?.photos,
      onNavigatePage: (name: string) => {
        const target = doc?.pages.find((p) => p.name === name);
        if (target) setActivePage(target.id);
      },
    }),
    [pageNames, activePage?.name, doc?.pages, doc?.photos, setActivePage],
  );

  if (!doc || !activePage || !report) return null;

  function fixContrast(): ActionResult {
    const state = useDesignStore.getState();
    const currentDoc = state.doc;
    if (!currentDoc) return { ok: false, reason: 'No design is loaded to fix.' };
    const currentReport = runDesignChecks(currentDoc, answers);
    if (currentReport.contrastProblems.length === 0) {
      setFixPopup({
        title: 'All colours look readable',
        details: 'No contrast problems were found in your design.',
        error: false,
      });
      return { ok: false, reason: 'No contrast problems remain.' };
    }

    const fixedAreas: string[] = [];
    const hasColourIssues = currentReport.contrastProblems.some(
      (issue) => !issue.pair.startsWith('gradient stop'),
    );
    const hasGradientIssues = currentReport.contrastProblems.some((issue) =>
      issue.pair.startsWith('gradient stop'),
    );

    const colorResult = state.setTokenGroup(
      'colors',
      repairContrastColors(
        currentDoc.tokens.colors,
        currentReport.contrastProblems,
      ),
    );
    if (!colorResult.ok) {
      setFixPopup({
        title: 'Could not update colours',
        details: colorResult.reason,
        error: true,
      });
      return colorResult;
    }
    if (hasColourIssues) {
      fixedAreas.push('text, button, and background colours');
    }

    if (hasGradientIssues) {
      const currentGradient = useDesignStore.getState().doc?.tokens.gradient;
      if (!currentGradient) {
        return { ok: false, reason: 'Could not load the gradient to repair it.' };
      }
      const gradientResult = useDesignStore.getState().setTokenGroup(
        'gradient',
        {
          ...currentGradient,
          stops: currentGradient.stops.map((stop) => ({
            ...stop,
            color: '#1F4D3A',
          })),
        },
      );
      if (!gradientResult.ok) {
        setFixPopup({
          title: 'Could not update gradient',
          details: gradientResult.reason,
          error: true,
        });
        return gradientResult;
      }
      fixedAreas.push('colour blend stops');
    }

    const updatedDoc = useDesignStore.getState().doc;
    if (!updatedDoc) return { ok: false, reason: 'The design could not be updated.' };
    const remaining = runDesignChecks(updatedDoc, answers).contrastProblems;
    if (remaining.length > 0) {
      const msg = `Updated ${fixedAreas.join(' and ') || 'colours'}, but ${remaining.length} contrast issue${remaining.length === 1 ? '' : 's'} still need attention.`;
      setFixPopup({
        title: 'Some contrast issues remain',
        details: msg,
        error: true,
      });
      return {
        ok: false,
        reason: msg,
      };
    }
    setFixPopup({
      title: 'Contrast issues fixed',
      details: `Adjusted ${fixedAreas.join(' and ') || 'your palette'} so text and buttons stay easy to read.`,
      error: false,
    });
    return { ok: true };
  }

  function runCheckAction(
    action: () => ActionResult | void,
    successMessage: string,
  ) {
    try {
      const result = action();
      if (result && !result.ok) {
        setCheckFeedback({ message: result.reason, error: true });
        return;
      }
      setCheckFeedback({ message: successMessage, error: false });
    } catch {
      setCheckFeedback({
        message: 'That action could not be completed. Please try again.',
        error: true,
      });
    }
  }

  function startAnimatedCheckAction(
    itemKey: string,
    animation: CheckItemAnimation,
    action: () => ActionResult | void,
    successMessage: string,
  ) {
    if (activeCheckAction) return;

    const duration = animation === 'fix' ? 520 : animation === 'add' ? 480 : 320;
    if (prefersReducedMotion) {
      runCheckAction(action, successMessage);
      return;
    }

    setActiveCheckAction({ itemKey, animation });
    checkActionTimeoutRef.current = window.setTimeout(() => {
      checkActionTimeoutRef.current = null;
      setActiveCheckAction(null);
      runCheckAction(action, successMessage);
    }, duration);
  }

  const { tokens } = doc;
  const matchedLook = STUDIO_LOOKS.find(
    (l) =>
      l.tokens.colors.primary === tokens.colors.primary &&
      l.tokens.typography.headingFont === tokens.typography.headingFont,
  );
  const matchedPair = FONT_PAIRS.find(
    (p) =>
      p.headingFont === tokens.typography.headingFont &&
      p.bodyFont === tokens.typography.bodyFont,
  );
  const matchedSize = TEXT_SIZE_PRESETS.find(
    (s) => s.baseSize === tokens.typography.baseSize,
  );
  const matchedCorners = CORNERS_PRESETS.find(
    (c) => c.radius === tokens.shape.radius,
  );

  const summaryRows = [
    {
      label: 'Look',
      value: matchedLook ? matchedLook.name : 'Custom look',
      step: 1 as const,
    },
    {
      label: 'Main colour',
      value: tokens.colors.primary,
      swatch: tokens.colors.primary,
      step: 1 as const,
    },
    {
      label: 'Fonts',
      value: matchedPair
        ? `${matchedPair.name} (${matchedPair.subtitle})`
        : `${FONT_MAP[tokens.typography.headingFont].label} + ${FONT_MAP[tokens.typography.bodyFont].label}`,
      step: 1 as const,
    },
    {
      label: 'Text size',
      value: matchedSize ? matchedSize.label : `${tokens.typography.baseSize}px`,
      step: 1 as const,
    },
    {
      label: 'Corners',
      value: matchedCorners ? matchedCorners.label : `${tokens.shape.radius}px`,
      step: 1 as const,
    },
    {
      label: 'Colour blend',
      value: tokens.gradient.enabled ? 'On' : 'Off',
      step: 1 as const,
    },
    {
      label: 'Pages',
      value: doc.pages.map((p) => p.name).join(', '),
      step: 2 as const,
    },
    {
      label: 'Sections',
      value: doc.pages
        .map((p) => `${p.name} (${p.blocks.length})`)
        .join(', '),
      step: 2 as const,
    },
  ];

  // Collect at most 5 items for "Things to look at"
  const checkItems: Array<{
    key: string;
    kind: 'contrast' | 'socket' | 'mismatch' | 'other';
    text: string;
    primaryLabel?: string;
    onPrimary?: () => ActionResult | void;
    secondaryLabel?: string;
    onSecondary?: () => ActionResult | void;
  }> = [];

  if (report.contrastProblems.length > 0) {
    checkItems.push({
      key: 'contrast',
      kind: 'contrast',
      text: 'Some text may be hard to read on your buttons.',
      primaryLabel: 'Fix for me',
      onPrimary: fixContrast,
    });
  }

  for (const sock of report.unfilledSockets) {
    if (checkItems.length >= 5) break;
    checkItems.push({
      key: `sock-${sock.id}`,
      kind: 'socket',
      text: `You have not decided on ${sock.label.replace(/: not decided yet$/i, '').toLowerCase()}.`,
      primaryLabel: 'Add one',
      onPrimary: () => fillSocket(sock.id, sock.accepts[0]),
      secondaryLabel: 'Skip',
      onSecondary: () => skipSocket(sock.id),
    });
  }

  for (const m of report.mismatches) {
    if (checkItems.length >= 5) break;
    checkItems.push({
      key: `mis-${m.topicId}-${m.kind}`,
      kind: 'mismatch',
      text: `Your layout does not match your answer about ${m.topicId.replace(/_/g, ' ')}.`,
      primaryLabel: 'Open the question',
      onPrimary: () => onOpenQuestion(m.topicId),
      secondaryLabel: 'Ignore',
      onSecondary: () => ignoreMismatch(m.topicId, m.kind),
    });
  }

  if (checkItems.length < 5 && report.smallText.length > 0) {
    checkItems.push({
      key: 'small-text',
      kind: 'other',
      text: 'Some small text is under 14px.',
      primaryLabel: 'Change',
      onPrimary: () => setStep(1),
    });
  }

  if (checkItems.length < 5 && report.textLimitsReached.length > 0) {
    checkItems.push({
      key: 'text-limit',
      kind: 'other',
      text: 'Some text reached its maximum length.',
      primaryLabel: 'Change',
      onPrimary: () => setStep(2),
    });
  }

  return (
    <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(360px,42%)_minmax(0,58%)]">
      <div className="min-h-0 overflow-y-visible border-r border-forest/15 bg-cream p-5 space-y-6 lg:h-full lg:overflow-y-auto">
        {/* Top quick actions: Save, Find a freelancer, Download */}
        <section className="space-y-3 rounded-2xl border border-forest/15 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <KineticActionButton
              kind="save"
              label={STEP_PRIMARY_LABELS[3]}
              feedbackLabel="Design stamped!"
              variant="primary"
              data-tour-target="save"
              className="min-h-10! px-4! py-1.5! text-xs!"
              onClick={onSaveDesign}
            />
            <FindFreelancerPillButton onFindFreelancer={onFindFreelancer} />
          </div>
          <section ref={downloadRef} className="space-y-2 border-t border-forest/10 pt-2">
            <Button
              variant="secondary"
              aria-expanded={downloadOpen}
              className="min-h-9! px-3! py-1! text-xs!"
              onClick={() => setDownloadOpen((v) => !v)}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
            {downloadOpen ? (
              <div className="flex flex-wrap gap-2 pt-1">
                <Button
                  variant="ghost"
                  className="min-h-9! px-2.5! py-1! text-xs!"
                  onClick={() =>
                    triggerDownload(
                      'design.json',
                      generateDesignJson(doc),
                      'application/json',
                    )
                  }
                >
                  design.json
                </Button>
                <Button
                  variant="ghost"
                  className="min-h-9! px-2.5! py-1! text-xs!"
                  onClick={() =>
                    triggerDownload(
                      'tokens.css',
                      generateTokensCss(doc.tokens),
                      'text/css',
                    )
                  }
                >
                  tokens.css
                </Button>
                <Button
                  variant="ghost"
                  className="min-h-9! px-2.5! py-1! text-xs!"
                  onClick={() =>
                    triggerDownload(
                      'design-summary.md',
                      generateDesignSummaryMd(doc, answers),
                      'text/markdown',
                    )
                  }
                >
                  design-summary.md
                </Button>
              </div>
            ) : null}
          </section>
        </section>

        <section>
          <h2 className="font-display text-lg font-semibold text-forestDeep">
            Your design in plain words
          </h2>
          <dl className="mt-3 divide-y divide-forest/10 rounded-2xl border border-forest/15 bg-white px-4">
            {summaryRows.map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between gap-3 py-2.5 text-xs"
              >
                <dt className="font-semibold text-forestDeep">{row.label}</dt>
                <dd className="flex items-center gap-2 text-right text-forestDeep/85">
                  {row.swatch ? (
                    <span
                      className="h-3.5 w-3.5 rounded border border-forest/20"
                      style={{ backgroundColor: row.swatch }}
                    />
                  ) : null}
                  <span>{row.value}</span>
                  <button
                    type="button"
                    onClick={() => setStep(row.step)}
                    className="font-medium text-forest underline underline-offset-2 cursor-pointer"
                  >
                    Change
                  </button>
                </dd>
              </div>
            ))}
          </dl>
          {doc.photos && doc.photos.length > 0 ? (
            <div className="mt-3 rounded-2xl border border-forest/15 bg-white p-3 text-xs space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-forestDeep">
                  Reference photos only. Your freelancer will use your own photos.
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex items-center gap-1.5 text-xs text-forestDeep cursor-pointer">
                    <input
                      type="checkbox"
                      checked={doc.includeReferencePhotos !== false}
                      onChange={(e) => setIncludeReferencePhotos(e.target.checked)}
                    />
                    <span>Include reference photos in brief</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setSlotPhotos([])}
                    className="underline text-[#B8432F] hover:text-forestDeep cursor-pointer"
                  >
                    Turn off reference photos
                  </button>
                </div>
              </div>
              <ul className="space-y-0.5 text-forestDeep/80">
                {doc.photos.map((p) => (
                  <li key={p.slotId}>
                    Photo by{' '}
                    <a
                      href={p.credit.profileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline"
                    >
                      {p.credit.name}
                    </a>{' '}
                    on{' '}
                    <a
                      href={p.credit.photoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline"
                    >
                      Unsplash
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>

        <section data-tour="check-tab">
          {fixPopup ? (
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="studio-fix-popup-title"
              className="fixed inset-0 z-50 flex items-center justify-center bg-forestDeep/30 p-4 backdrop-blur-[2px]"
            >
              <div className="w-full max-w-md rounded-2xl border border-forest/20 bg-cream p-5 shadow-xl">
                <h4
                  id="studio-fix-popup-title"
                  className={`font-serif text-lg font-medium ${
                    fixPopup.error ? 'text-coralInk' : 'text-forestDeep'
                  }`}
                >
                  {fixPopup.title}
                </h4>
                <p className="mt-2 text-sm text-forestDeep/85">
                  {fixPopup.details}
                </p>
                <div className="mt-4 flex justify-end">
                  <Button
                    variant="primary"
                    className="min-h-9! px-4! py-1.5! text-xs!"
                    onClick={() => setFixPopup(null)}
                  >
                    Got it
                  </Button>
                </div>
              </div>
            </div>
          ) : null}
          {checkFeedback ? (
            <div
              role={checkFeedback.error ? 'alert' : 'status'}
              className={`fixed top-20 left-1/2 -translate-x-1/2 z-50 max-w-sm rounded-xl border px-4 py-3 text-sm shadow-lg ${
                checkFeedback.error
                  ? 'border-coral/40 bg-white text-coralInk'
                  : 'border-forest/30 bg-white text-forestDeep'
              }`}
            >
              {checkFeedback.message}
            </div>
          ) : null}
          <h2 className="font-display text-lg font-semibold text-forestDeep">
            Things to look at
          </h2>
          {checkItems.length === 0 ? (
            <p className="mt-2 flex items-center gap-2 rounded-2xl border border-forest/15 bg-white p-3 text-xs font-medium text-forest">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Nothing to fix. Looks good.</span>
            </p>
          ) : (
            <ul className="mt-2 space-y-2">
              {checkItems.map((item) => {
                const itemAnimation = activeCheckAction?.itemKey === item.key
                  ? activeCheckAction.animation
                  : null;
                const isFixing = itemAnimation === 'fix';
                const isAdding = itemAnimation === 'add';
                const isSkipping = itemAnimation === 'skip';

                return (
                <li
                  key={item.key}
                  aria-busy={isFixing || isAdding || isSkipping || undefined}
                  className={`rounded-2xl border border-forest/15 bg-white p-3 text-xs space-y-2 ${
                    isSkipping ? 'animate-card-skip-out' : ''
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {item.kind === 'socket' ? (
                      <Puzzle
                        className="mt-0.5 h-4 w-4 shrink-0 text-forest"
                        aria-hidden="true"
                      />
                    ) : item.kind === 'mismatch' ? (
                      <AlertCircle
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#B8432F]"
                        aria-hidden="true"
                      />
                    ) : (
                      <AlertTriangle
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#B8432F]"
                        aria-hidden="true"
                      />
                    )}
                    <span>{item.text}</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {item.primaryLabel && item.onPrimary ? (
                      <Button
                        variant="secondary"
                        disabled={activeCheckAction !== null}
                        className={`min-h-9! px-2.5! py-1! text-xs! ${
                          isAdding ? 'relative overflow-visible' : ''
                        } ${isFixing ? 'border-[#1A3C2B]! bg-[#E8EFE9]! text-[#153022]! ring-1 ring-[#1A3C2B]/30' : ''}`}
                        aria-busy={isFixing || isAdding || undefined}
                        onClick={() => {
                          const action = item.onPrimary;
                          if (!action) return;
                          const successMessage = item.kind === 'contrast'
                            ? 'Contrast issues fixed.'
                            : item.kind === 'socket'
                              ? 'Design choice added.'
                              : 'Question opened.';
                          if (item.kind === 'contrast') {
                            startAnimatedCheckAction(item.key, 'fix', action, successMessage);
                          } else if (item.kind === 'socket') {
                            startAnimatedCheckAction(item.key, 'add', action, successMessage);
                          } else {
                            runCheckAction(action, successMessage);
                          }
                        }}
                      >
                        <span className="relative flex h-4 w-4 shrink-0 items-center justify-center overflow-hidden" aria-hidden="true">
                          {isFixing ? (
                            <>
                              <Settings className="animate-gear-spin absolute left-0 top-0 h-3.5 w-3.5 text-[#1A3C2B]" />
                              <Cog className="animate-gear-spin-reverse absolute bottom-0 right-0 h-2.5 w-2.5 text-[#3D6B52]" />
                              <Wrench className="animate-wrench-turn absolute bottom-0 left-0 h-3 w-3 text-[#C65B3A]" />
                            </>
                          ) : null}
                          {isAdding ? (
                            <>
                              <Plus className="animate-plus-rotate h-3.5 w-3.5 text-[#1A3C2B]" />
                              <span
                                className="animate-plus-one-rise pointer-events-none absolute -right-1 -top-2 z-20 rounded-full bg-[#1A3C2B] px-1.5 py-0.5 font-mono text-[11px] font-bold text-white shadow-xs"
                              >
                                +1
                              </span>
                            </>
                          ) : null}
                        </span>
                        <AnimatedButtonLabel
                          idleText={item.primaryLabel}
                          activeText={isFixing ? 'Fixing…' : 'Adding…'}
                          isActive={isFixing || isAdding}
                        />
                      </Button>
                    ) : null}
                    {item.secondaryLabel && item.onSecondary ? (
                      <Button
                        variant="ghost"
                        className="min-h-9! px-2.5! py-1! text-xs!"
                        disabled={activeCheckAction !== null}
                        aria-busy={isSkipping || undefined}
                        onClick={() => {
                          const action = item.onSecondary;
                          if (!action) return;
                          const successMessage = item.kind === 'socket'
                            ? 'Design choice skipped.'
                            : 'Mismatch ignored.';
                          if (item.kind === 'socket') {
                            startAnimatedCheckAction(item.key, 'skip', action, successMessage);
                          } else {
                            runCheckAction(action, successMessage);
                          }
                        }}
                      >
                        <span className="flex h-4 w-4 shrink-0 items-center justify-center overflow-hidden" aria-hidden="true">
                          {isSkipping ? (
                            <SkipForward className="animate-skip-forward h-3.5 w-3.5 text-[#1A3C2B]" />
                          ) : null}
                        </span>
                        <AnimatedButtonLabel
                          idleText={item.secondaryLabel}
                          activeText="Skipping…"
                          isActive={isSkipping}
                        />
                      </Button>
                    ) : null}
                  </div>
                </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* Right: full-page preview with page tabs */}
      <div className="stable-scroll-canvas min-h-0 overflow-y-visible bg-creamSoft/30 p-4 lg:h-full lg:overflow-y-auto">
        <div className="mb-3 flex flex-wrap gap-1 border-b border-forest/15 pb-2">
          {doc.pages.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setActivePage(p.id)}
              className={`min-h-9 border-b-2 px-3 text-xs font-semibold cursor-pointer ${
                p.id === activePage.id
                  ? 'border-forest text-forestDeep'
                  : 'border-transparent text-forestDeep/70'
              }`}
            >
              {p.name}
            </button>
          ))}
        </div>
        <DeviceFrame device={device}>
          <CanvasRoot pageName={activePage.name} editMode={false}>
            {activePage.blocks.map((block) => (
              <BlockRenderer
                key={block.id}
                block={block}
                context={previewContext}
              />
            ))}
          </CanvasRoot>
        </DeviceFrame>
      </div>
    </div>
  );
}
