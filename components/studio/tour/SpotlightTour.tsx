'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { RotateCcw, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/AuthPrimitives';
import type { StudioStep } from '@/lib/studio/copy';
import type { StudioKnowledgeLevel } from '@/lib/studio/level';
import type { DesignDoc } from '@/lib/studio/schema';
import { useDesignStore } from '@/lib/studio/store';
import {
  getTourStepsForLevel,
  readTourMemory,
  TOUR_STEPS_25,
  writeTourMemory,
  type TourStepDef,
} from '@/lib/studio/tourSteps';
import {
  applyCameraTransform,
  computeCamera,
  resetCameraTransform,
} from '../camera';

interface SpotlightTourProps {
  open: boolean;
  level: StudioKnowledgeLevel;
  jumpToStepId?: string | null;
  photosEnabled?: boolean;
  onSelectStudioStep: (step: StudioStep) => void;
  onClose: (skipped: boolean) => void;
}

interface TargetRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

const EDITABLE_TEXT_BLOCK_TYPES = new Set([
  'header',
  'hero',
  'text',
  'features',
  'contactForm',
  'loginForm',
  'registerForm',
  'newsletter',
  'ctaBanner',
  'gallery',
  'blogList',
  'shopGrid',
  'footer',
]);

interface TourSnapshot {
  step: StudioStep;
  activePageId: string | null;
  selectedBlockId: string | null;
  openSectionId: string | null;
  pickerOpen: boolean;
  pickerAfterBlockId: string | null | undefined;
  advancedOpen: boolean;
  trying: boolean;
  doc: DesignDoc | null;
}

function captureSnapshot(): TourSnapshot {
  const s = useDesignStore.getState();
  return {
    step: s.ui.step,
    activePageId: s.doc?.activePageId ?? null,
    selectedBlockId: s.selectedBlockId,
    openSectionId: s.ui.openSectionId,
    pickerOpen: s.ui.pickerOpen,
    pickerAfterBlockId: s.ui.pickerAfterBlockId,
    advancedOpen: s.ui.advancedOpen,
    trying: s.ui.trying,
    doc: s.doc,
  };
}

function restoreUiFromSnapshot(snap: TourSnapshot): void {
  const s = useDesignStore.getState();
  s.setStep(snap.step);
  if (snap.activePageId) s.setActivePage(snap.activePageId);
  s.selectBlock(snap.selectedBlockId);
  s.setOpenSectionId(snap.openSectionId);
  s.setPickerOpen(snap.pickerOpen, snap.pickerAfterBlockId);
  s.setAdvancedOpen(snap.advancedOpen);
  s.setTrying(snap.trying);
}

function syncPagesUiForTourStep(stepId: string): void {
  const s = useDesignStore.getState();
  const activePage =
    s.doc?.pages.find((page) => page.id === s.doc?.activePageId) ?? s.doc?.pages[0];

  if (stepId === 'picker-search') {
    if (s.ui.trying) s.setTrying(false);
    if (s.ui.openSectionId !== null) s.setOpenSectionId(null);
    if (!s.ui.pickerOpen) s.setPickerOpen(true, undefined);
    return;
  }

  if (stepId === 'section-toolbar' || stepId === 'edit-text') {
    if (s.ui.trying) s.setTrying(false);
    if (s.ui.pickerOpen) s.setPickerOpen(false);
    if (activePage && activePage.blocks.length > 0) {
      const targetBlock =
        stepId === 'edit-text'
          ? activePage.blocks.find(
              (block) =>
                block.id === s.selectedBlockId &&
                EDITABLE_TEXT_BLOCK_TYPES.has(block.type),
            ) ??
            activePage.blocks.find((block) => block.type === 'hero') ??
            activePage.blocks.find((block) => EDITABLE_TEXT_BLOCK_TYPES.has(block.type)) ??
            activePage.blocks[1] ??
            activePage.blocks[0]
          : activePage.blocks.find((block) => block.id === s.selectedBlockId) ??
            activePage.blocks[1] ??
            activePage.blocks[0];
      if (targetBlock) {
        if (s.selectedBlockId !== targetBlock.id) s.selectBlock(targetBlock.id);
        if (s.ui.openSectionId !== targetBlock.id) s.setOpenSectionId(targetBlock.id);
      }
    }
    return;
  }

  if (s.ui.pickerOpen) s.setPickerOpen(false);
  if (s.ui.openSectionId !== null) s.setOpenSectionId(null);
}

function computeCardPosition(
  rect: TargetRect | null,
  vwW: number,
  vwH: number,
): React.CSSProperties {
  if (vwW < 640) {
    return {};
  }
  if (!rect) {
    return {
      top: '50%',
      left: '50%',
      transform: 'translate(-50%, -50%)',
    };
  }
  const cardW = 320;
  const cardH = 280;
  const gap = 14;
  const margin = 16;

  // 1. Right of target
  if (rect.left + rect.width + gap + cardW <= vwW - margin) {
    return {
      top: Math.min(Math.max(margin, rect.top), Math.max(margin, vwH - cardH - margin)),
      left: rect.left + rect.width + gap,
    };
  }
  // 2. Left of target
  if (rect.left - gap - cardW >= margin) {
    return {
      top: Math.min(Math.max(margin, rect.top), Math.max(margin, vwH - cardH - margin)),
      left: rect.left - gap - cardW,
    };
  }
  // 3. Below target
  if (rect.top + rect.height + gap + cardH <= vwH - margin) {
    return {
      top: rect.top + rect.height + gap,
      left: Math.min(Math.max(margin, rect.left), vwW - cardW - margin),
    };
  }
  // 4. Above target
  if (rect.top - gap - cardH >= margin) {
    return {
      top: rect.top - gap - cardH,
      left: Math.min(Math.max(margin, rect.left), vwW - cardW - margin),
    };
  }
  // 5. Safe bottom-right floating corner for full-screen views
  return {
    bottom: 20,
    right: 20,
  };
}

export function SpotlightTour({
  open,
  level,
  jumpToStepId,
  photosEnabled = false,
  onSelectStudioStep,
  onClose,
}: SpotlightTourProps) {
  const prefersReduced = useReducedMotion() ?? false;
  const cardRef = useRef<HTMLDivElement | null>(null);
  const snapshotRef = useRef<TourSnapshot | null>(null);
  const zoomedElRef = useRef<HTMLElement | null>(null);
  const closedRef = useRef(false);
  const navDirectionRef = useRef<'forward' | 'back'>('forward');

  const hasPlan = useDesignStore((s) => {
    const wrap = s.doc?.plan as
      | { understanding?: unknown; plan?: unknown }
      | null
      | undefined;
    return Boolean(wrap?.plan && wrap?.understanding);
  });

  const hasPlanNotes = useDesignStore((s) => {
    const wrap = s.doc?.plan as
      | { plan?: { notes?: unknown[] } }
      | null
      | undefined;
    return Boolean(wrap?.plan?.notes && wrap.plan.notes.length > 0);
  });

  const steps = useMemo<TourStepDef[]>(() => {
    const base = jumpToStepId ? [...TOUR_STEPS_25] : getTourStepsForLevel(level);
    return base.filter((step) => {
      if (step.id === 'photos' && !photosEnabled) return false;
      if (!jumpToStepId) {
        if ((step.id === 'plan-sections' || step.id === 'plan-leftout') && !hasPlan) {
          return false;
        }
        if (step.id === 'plan-leftout' && !hasPlanNotes) {
          return false;
        }
      }
      return true;
    });
  }, [level, jumpToStepId, photosEnabled, hasPlan, hasPlanNotes]);

  const initialIdx = useMemo(() => {
    if (jumpToStepId) {
      const found = steps.findIndex((s) => s.id === jumpToStepId);
      return found >= 0 ? found : 0;
    }
    return 0;
  }, [jumpToStepId, steps]);

  const [stepIdx, setStepIdx] = useState(initialIdx);
  const [targetRect, setTargetRect] = useState<TargetRect | null>(null);
  const [viewport, setViewport] = useState<{ w: number; h: number }>({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  });
  const [showMeActive, setShowMeActive] = useState(false);
  const [keepPromptPending, setKeepPromptPending] = useState<{
    skipped: boolean;
  } | null>(null);
  const [resumeOffer, setResumeOffer] = useState<number | null>(() => {
    if (jumpToStepId) return null;
    const mem = readTourMemory();
    if (mem && !mem.done && mem.lastStep > 0 && mem.level === level) {
      return mem.lastStep;
    }
    return null;
  });

  // Capture snapshot when tour opens; restore UI state if unmounted unexpectedly
  useEffect(() => {
    if (!open) return;
    if (!snapshotRef.current) {
      snapshotRef.current = captureSnapshot();
    }
    return () => {
      if (zoomedElRef.current) {
        resetCameraTransform(zoomedElRef.current);
        zoomedElRef.current = null;
      }
      if (snapshotRef.current) {
        restoreUiFromSnapshot(snapshotRef.current);
        snapshotRef.current = null;
      }
    };
  }, [open]);

  const safeStepIdx = Math.min(stepIdx, Math.max(0, steps.length - 1));
  const currentStep = steps[safeStepIdx] ?? null;

  const resetView = useCallback(() => {
    if (zoomedElRef.current) {
      resetCameraTransform(zoomedElRef.current);
      zoomedElRef.current = null;
    }
    setTargetRect(null);
  }, []);

  useEffect(() => {
    if (!open || closedRef.current || !currentStep || resumeOffer !== null || keepPromptPending !== null) {
      return;
    }

    onSelectStudioStep(currentStep.preferredStep);
    syncPagesUiForTourStep(currentStep.id);

    let rafId = 0;
    let cancelled = false;
    let attempts = 0;
    const isLazyModalStep =
      currentStep.id === 'section-toolbar' ||
      currentStep.id === 'picker-search' ||
      currentStep.id === 'edit-text';
    const startAt =
      typeof performance !== 'undefined' ? performance.now() : Date.now();
    const maxWaitMs = isLazyModalStep ? 1200 : 250;

    const cleanupZoom = () => {
      if (zoomedElRef.current) {
        resetCameraTransform(zoomedElRef.current);
        zoomedElRef.current = null;
      }
    };

    const measureAndZoom = () => {
      if (cancelled) return;
      const vwW = window.innerWidth;
      const vwH = window.innerHeight;
      setViewport({ w: vwW, h: vwH });

      if (currentStep.id === 'studio-overview') {
        cleanupZoom();
        setTargetRect(null);
        cardRef.current?.focus();
        return;
      }

      const el = document.querySelector<HTMLElement>(
        `[data-tour="${currentStep.id}"]`,
      );
      if (!el) {
        attempts += 1;
        const now =
          typeof performance !== 'undefined' ? performance.now() : Date.now();
        const timedOut =
          attempts >= 12 && (!isLazyModalStep || now - startAt >= maxWaitMs);
        if (!timedOut) {
          rafId = requestAnimationFrame(measureAndZoom);
          return;
        }
        // Skip missing target automatically in the active navigation direction (G.5)
        if (navDirectionRef.current === 'back') {
          if (safeStepIdx > 0) {
            setStepIdx((i) => Math.max(0, i - 1));
          } else {
            setTargetRect(null);
          }
        } else if (safeStepIdx < steps.length - 1) {
          setStepIdx((i) => Math.min(steps.length - 1, i + 1));
        } else {
          setTargetRect(null);
        }
        return;
      }

      if (typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({ block: 'center', inline: 'nearest' });
      }

      // Reset before measuring natural rect
      if (zoomedElRef.current === el) {
        resetCameraTransform(el);
      } else if (zoomedElRef.current) {
        resetCameraTransform(zoomedElRef.current);
      }

      const raw = el.getBoundingClientRect();
      const cam = computeCamera(
        { left: raw.left, top: raw.top, width: raw.width, height: raw.height },
        { left: 0, top: 0, width: vwW, height: vwH },
        { reducedMotion: prefersReduced },
      );

      if (!cam.fallbackSpotlightOnly) {
        zoomedElRef.current = el;
        applyCameraTransform(el, cam);
      } else {
        zoomedElRef.current = null;
      }

      const extraW = raw.width * (cam.scale - 1);
      const extraH = raw.height * (cam.scale - 1);
      const top = Math.max(8, raw.top - extraH / 2 - 4);
      const left = Math.max(8, raw.left - extraW / 2 - 4);
      const right = Math.min(vwW - 8, raw.left + raw.width + extraW / 2 + 4);
      const bottom = Math.min(vwH - 8, raw.top + raw.height + extraH / 2 + 4);

      setTargetRect({
        top,
        left,
        width: Math.max(40, right - left),
        height: Math.max(40, bottom - top),
      });

      cardRef.current?.focus();
    };

    const scheduleMeasure = () => {
      if (typeof document !== 'undefined' && document.fonts?.ready) {
        void document.fonts.ready.then(() => {
          if (!cancelled) rafId = requestAnimationFrame(measureAndZoom);
        });
      } else {
        rafId = requestAnimationFrame(measureAndZoom);
      }
    };

    scheduleMeasure();

    const onViewportChange = () => {
      cleanupZoom();
      rafId = requestAnimationFrame(measureAndZoom);
    };

    window.addEventListener('resize', onViewportChange);
    window.addEventListener('scroll', onViewportChange, true);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onViewportChange);
      window.removeEventListener('scroll', onViewportChange, true);
      cleanupZoom();
    };
  }, [
    open,
    currentStep,
    safeStepIdx,
    steps.length,
    resumeOffer,
    keepPromptPending,
    prefersReduced,
    onSelectStudioStep,
  ]);

  const finishAndRestore = useCallback(
    (skipped: boolean, keepChanges: boolean) => {
      closedRef.current = true;
      if (zoomedElRef.current) {
        resetCameraTransform(zoomedElRef.current);
        zoomedElRef.current = null;
      }
      const snap = snapshotRef.current;
      if (snap) {
        if (!keepChanges && snap.doc) {
          useDesignStore.setState({ doc: snap.doc });
        }
        restoreUiFromSnapshot(snap);
        snapshotRef.current = null;
      }
      setKeepPromptPending(null);
      setShowMeActive(false);
      onClose(skipped);
    },
    [onClose],
  );

  const requestClose = useCallback(
    (skipped: boolean) => {
      const snap = snapshotRef.current;
      const currentDoc = useDesignStore.getState().doc;
      if (snap?.doc && currentDoc && snap.doc !== currentDoc) {
        setKeepPromptPending({ skipped });
        return;
      }
      finishAndRestore(skipped, true);
    },
    [finishAndRestore],
  );

  const handleSkip = useCallback(() => {
    writeTourMemory({ level, lastStep: safeStepIdx, done: false });
    requestClose(true);
  }, [level, safeStepIdx, requestClose]);

  const handleNext = useCallback(() => {
    navDirectionRef.current = 'forward';
    setShowMeActive(false);
    if (safeStepIdx >= steps.length - 1) {
      writeTourMemory({ level, lastStep: steps.length - 1, done: true });
      requestClose(false);
    } else {
      const next = safeStepIdx + 1;
      setStepIdx(next);
      writeTourMemory({ level, lastStep: next, done: false });
    }
  }, [safeStepIdx, steps.length, level, requestClose]);

  const handleBack = useCallback(() => {
    navDirectionRef.current = 'back';
    setShowMeActive(false);
    if (safeStepIdx > 0) {
      const prev = safeStepIdx - 1;
      setStepIdx(prev);
      writeTourMemory({ level, lastStep: prev, done: false });
    }
  }, [safeStepIdx, level]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Tab' && cardRef.current) {
        const focusables = Array.from(
          cardRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        );
        if (focusables.length > 0) {
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
            return;
          }
          if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
            return;
          }
        }
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        handleSkip();
      } else if (e.key === 'ArrowRight' || e.key === 'Enter') {
        if (
          document.activeElement?.tagName === 'BUTTON' &&
          e.key === 'Enter'
        ) {
          return;
        }
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleBack();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, handleSkip, handleNext, handleBack]);

  if (!open || steps.length === 0) return null;

  if (keepPromptPending) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Keep tour changes"
        data-tour-ui="true"
        className="fixed inset-0 z-[60] flex items-center justify-center bg-forestDeep/55 p-4"
      >
        <div
          ref={cardRef}
          tabIndex={-1}
          className="w-full max-w-sm rounded-2xl border border-forest/20 bg-cream p-5 text-forestDeep shadow-2xl space-y-4 outline-none"
        >
          <h2 className="font-display text-lg font-semibold">
            Keep what you changed while learning?
          </h2>
          <p className="text-xs text-forestDeep/80">
            You made changes during the tour. Keep them or restore what you had before starting.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="primary"
              className="min-h-10! px-3! py-1.5! text-xs!"
              onClick={() => finishAndRestore(keepPromptPending.skipped, true)}
            >
              Keep my changes
            </Button>
            <Button
              variant="secondary"
              className="min-h-10! px-3! py-1.5! text-xs!"
              onClick={() => finishAndRestore(keepPromptPending.skipped, false)}
            >
              Restore what I had
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (resumeOffer !== null) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Resume tour"
        data-tour-ui="true"
        className="fixed inset-0 z-[60] flex items-center justify-center bg-forestDeep/55 p-4"
      >
        <div
          ref={cardRef}
          tabIndex={-1}
          className="w-full max-w-sm rounded-2xl border border-forest/20 bg-cream p-5 text-forestDeep shadow-2xl space-y-4 outline-none"
        >
          <h2 className="font-display text-lg font-semibold">
            Continue the tour from step {resumeOffer + 1}?
          </h2>
          <p className="text-xs text-forestDeep/80">
            You left off on step {resumeOffer + 1} of {steps.length}.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="primary"
              className="min-h-10! px-3! py-1.5! text-xs!"
              onClick={() => {
                setStepIdx(resumeOffer);
                setResumeOffer(null);
              }}
            >
              Continue from step {resumeOffer + 1}
            </Button>
            <Button
              variant="secondary"
              className="min-h-10! px-3! py-1.5! text-xs!"
              onClick={() => {
                setStepIdx(0);
                setResumeOffer(null);
              }}
            >
              Start over
            </Button>
            <Button
              variant="ghost"
              className="min-h-10! px-3! py-1.5! text-xs!"
              onClick={handleSkip}
            >
              Skip tour
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (!currentStep) return null;

  const progressPct = Math.round(((safeStepIdx + 1) / steps.length) * 100);
  const isLast = safeStepIdx === steps.length - 1;
  const desktopCardStyle = computeCardPosition(targetRect, viewport.w, viewport.h);

  return (
    <div data-tour-ui="true" className="fixed inset-0 z-[60] pointer-events-auto">
      {targetRect ? (
        <div
          aria-hidden="true"
          className="fixed rounded-xl border-2 border-coral pointer-events-none"
          style={{
            top: targetRect.top,
            left: targetRect.left,
            width: targetRect.width,
            height: targetRect.height,
            boxShadow:
              '0 0 0 9999px rgba(17, 24, 39, 0.56), 0 0 0 4px rgba(184, 67, 47, 0.35)',
            transition: prefersReduced ? 'none' : 'opacity 150ms ease',
          }}
        />
      ) : (
        <div aria-hidden="true" className="fixed inset-0 bg-forestDeep/55" />
      )}

      <div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-label={currentStep.title}
        tabIndex={-1}
        style={desktopCardStyle}
        data-tour-ui="true"
        className="fixed z-[62] w-full max-w-[320px] rounded-2xl border border-forest/25 bg-cream p-5 text-forestDeep shadow-2xl outline-none max-sm:inset-x-3 max-sm:bottom-3 max-sm:top-auto! max-sm:left-3! max-sm:right-3! max-sm:w-auto max-sm:max-w-none max-sm:max-h-[45vh] max-sm:overflow-y-auto"
      >
        <div className="sr-only" aria-live="polite">
          Step {safeStepIdx + 1} of {steps.length}. {currentStep.title}.{' '}
          {currentStep.text}
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[11px] text-forestDeep/70">
            Step {safeStepIdx + 1} of {steps.length}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={resetView}
              className="inline-flex items-center gap-1 text-xs font-medium text-forestDeep/80 underline hover:text-forestDeep cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Reset view</span>
            </button>
            <button
              type="button"
              onClick={handleSkip}
              className="text-xs font-medium text-forestDeep/80 underline hover:text-forestDeep cursor-pointer"
            >
              Skip tour
            </button>
          </div>
        </div>

        <div
          role="progressbar"
          aria-label="Tour progress"
          aria-valuenow={safeStepIdx + 1}
          aria-valuemin={1}
          aria-valuemax={steps.length}
          className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-forest/15"
        >
          <div
            className="h-full bg-forest transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <h2 className="mt-3 font-display text-base font-semibold text-forestDeep">
          {currentStep.title}
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-forestDeep/85">
          {currentStep.text}
        </p>

        {currentStep.hasShowMe ? (
          <div className="mt-3 space-y-2">
            <Button
              variant="secondary"
              className="min-h-8! px-2.5! py-1! text-xs!"
              onClick={() => setShowMeActive((v) => !v)}
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {showMeActive ? 'Hide example' : 'Show me'}
            </Button>
            {showMeActive ? (
              <div
                aria-label="Sandbox preview"
                className="rounded-xl border border-forest/15 bg-white p-2.5 text-[11px] space-y-1.5"
              >
                <div className="flex items-center gap-2">
                  <span className="h-4 w-4 rounded-full bg-[#1F4D3A]" />
                  <span className="h-4 w-4 rounded-full bg-[#B8432F]" />
                  <span className="h-4 w-4 rounded-full bg-[#FAF6ED] border border-black/10" />
                  <span className="font-medium text-forestDeep">
                    Sandbox copy (discarded after this step)
                  </span>
                </div>
                <p className="text-forestDeep/75">
                  Your real design stays unchanged while you preview.
                </p>
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="mt-4 flex items-center justify-between gap-2">
          <Button
            variant="secondary"
            disabled={safeStepIdx === 0}
            className="min-h-10! px-3! py-1.5! text-xs!"
            onClick={handleBack}
          >
            Back
          </Button>
          <Button
            variant="primary"
            className="min-h-10! px-4! py-1.5! text-xs!"
            onClick={handleNext}
          >
            {isLast ? 'Done' : 'Next'}
          </Button>
        </div>
      </div>
    </div>
  );
}
