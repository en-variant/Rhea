'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/AuthPrimitives';
import type { StudioStep } from '@/lib/studio/copy';
import type { StudioKnowledgeLevel } from '@/lib/studio/level';
import {
  getTourStepsForLevel,
  readTourMemory,
  TOUR_STEPS_25,
  writeTourMemory,
  type TourStepDef,
} from '@/lib/studio/tourSteps';

interface SpotlightTourProps {
  open: boolean;
  level: StudioKnowledgeLevel;
  jumpToStepId?: string | null;
  onSelectStudioStep: (step: StudioStep) => void;
  onClose: (skipped: boolean) => void;
}

interface TargetRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

function computeCardPosition(
  rect: TargetRect | null,
  vwW: number,
  vwH: number,
): React.CSSProperties {
  if (!rect || vwW < 640) {
    return {};
  }
  const cardW = 340;
  const cardH = 260;
  const gap = 14;
  const margin = 16;

  // 1. Below target
  if (rect.top + rect.height + gap + cardH <= vwH - margin) {
    return {
      top: rect.top + rect.height + gap,
      left: Math.min(Math.max(margin, rect.left), vwW - cardW - margin),
    };
  }
  // 2. Above target
  if (rect.top - gap - cardH >= margin) {
    return {
      top: rect.top - gap - cardH,
      left: Math.min(Math.max(margin, rect.left), vwW - cardW - margin),
    };
  }
  // 3. Right of target
  if (rect.left + rect.width + gap + cardW <= vwW - margin) {
    return {
      top: Math.min(Math.max(margin, rect.top), vwH - cardH - margin),
      left: rect.left + rect.width + gap,
    };
  }
  // 4. Left of target
  if (rect.left - gap - cardW >= margin) {
    return {
      top: Math.min(Math.max(margin, rect.top), vwH - cardH - margin),
      left: rect.left - gap - cardW,
    };
  }
  // 5. Safe bottom-right floating corner for large panels
  return {
    bottom: 24,
    right: 24,
  };
}

export function SpotlightTour({
  open,
  level,
  jumpToStepId,
  onSelectStudioStep,
  onClose,
}: SpotlightTourProps) {
  const prefersReduced = useReducedMotion();
  const cardRef = useRef<HTMLDivElement | null>(null);

  const steps = useMemo<TourStepDef[]>(() => {
    if (jumpToStepId) return [...TOUR_STEPS_25];
    return getTourStepsForLevel(level);
  }, [level, jumpToStepId]);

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
  const [resumeOffer, setResumeOffer] = useState<number | null>(() => {
    if (jumpToStepId) return null;
    const mem = readTourMemory();
    if (mem && !mem.done && mem.lastStep > 0 && mem.level === level) {
      return mem.lastStep;
    }
    return null;
  });

  const currentStep = steps[stepIdx] ?? null;

  useEffect(() => {
    if (!open || !currentStep || resumeOffer !== null) return;

    onSelectStudioStep(currentStep.preferredStep);

    let zoomedEl: HTMLElement | null = null;
    let prevStyles: {
      transform: string;
      transition: string;
      transformOrigin: string;
      position: string;
      zIndex: string;
    } | null = null;
    let rafId = 0;
    let cancelled = false;
    let attempts = 0;

    const cleanupZoom = () => {
      if (zoomedEl && prevStyles) {
        zoomedEl.style.transform = prevStyles.transform;
        zoomedEl.style.transition = prevStyles.transition;
        zoomedEl.style.transformOrigin = prevStyles.transformOrigin;
        zoomedEl.style.position = prevStyles.position;
        zoomedEl.style.zIndex = prevStyles.zIndex;
      }
      zoomedEl = null;
      prevStyles = null;
    };

    const measureAndZoom = () => {
      if (cancelled) return;
      const el = document.querySelector<HTMLElement>(
        `[data-tour="${currentStep.id}"]`,
      );
      if (!el) {
        attempts += 1;
        if (attempts < 12) {
          rafId = requestAnimationFrame(measureAndZoom);
          return;
        }
        // Skip missing target automatically (G.5)
        if (stepIdx < steps.length - 1) {
          setStepIdx((i) => i + 1);
        } else {
          setTargetRect(null);
        }
        return;
      }

      if (typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }

      const vwW = window.innerWidth;
      const vwH = window.innerHeight;
      setViewport({ w: vwW, h: vwH });

      // Reset before measuring natural rect
      if (el.style.transform && zoomedEl === el && prevStyles) {
        el.style.transform = prevStyles.transform;
      }

      const raw = el.getBoundingClientRect();
      const canSafelyZoom =
        !prefersReduced &&
        currentStep.id !== 'studio-overview' &&
        raw.width > 0 &&
        raw.height > 0 &&
        raw.width < vwW * 0.55 &&
        raw.height < vwH * 0.65;

      const scale = canSafelyZoom ? 1.08 : 1;

      if (canSafelyZoom) {
        zoomedEl = el;
        prevStyles = {
          transform: el.style.transform,
          transition: el.style.transition,
          transformOrigin: el.style.transformOrigin,
          position: el.style.position,
          zIndex: el.style.zIndex,
        };
        el.style.transition = 'transform 400ms ease';
        el.style.transformOrigin = 'center center';
        el.style.transform = `scale(${scale})`;
        if (!el.style.position) el.style.position = 'relative';
        el.style.zIndex = '51';
      }

      const extraW = raw.width * (scale - 1);
      const extraH = raw.height * (scale - 1);
      setTargetRect({
        top: Math.max(4, raw.top - extraH / 2 - 4),
        left: Math.max(4, raw.left - extraW / 2 - 4),
        width: Math.min(vwW - 8, raw.width * scale + 8),
        height: Math.min(vwH - 8, raw.height * scale + 8),
      });

      cardRef.current?.focus();
    };

    const startTimer = window.setTimeout(() => {
      rafId = requestAnimationFrame(measureAndZoom);
    }, 50);

    const onViewportChange = () => {
      if (zoomedEl) cleanupZoom();
      rafId = requestAnimationFrame(measureAndZoom);
    };

    window.addEventListener('resize', onViewportChange);
    window.addEventListener('scroll', onViewportChange, true);

    return () => {
      cancelled = true;
      window.clearTimeout(startTimer);
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onViewportChange);
      window.removeEventListener('scroll', onViewportChange, true);
      cleanupZoom();
    };
  }, [
    open,
    currentStep,
    stepIdx,
    steps.length,
    resumeOffer,
    prefersReduced,
    onSelectStudioStep,
  ]);

  const handleSkip = useCallback(() => {
    writeTourMemory({ level, lastStep: stepIdx, done: false });
    setShowMeActive(false);
    onClose(true);
  }, [level, stepIdx, onClose]);

  const handleNext = useCallback(() => {
    setShowMeActive(false);
    if (stepIdx >= steps.length - 1) {
      writeTourMemory({ level, lastStep: steps.length - 1, done: true });
      onClose(false);
    } else {
      const next = stepIdx + 1;
      setStepIdx(next);
      writeTourMemory({ level, lastStep: next, done: false });
    }
  }, [stepIdx, steps.length, level, onClose]);

  const handleBack = useCallback(() => {
    setShowMeActive(false);
    if (stepIdx > 0) {
      const prev = stepIdx - 1;
      setStepIdx(prev);
      writeTourMemory({ level, lastStep: prev, done: false });
    }
  }, [stepIdx, level]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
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

  if (resumeOffer !== null) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Resume tour"
        className="fixed inset-0 z-50 flex items-center justify-center bg-forestDeep/55 p-4"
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

  const progressPct = Math.round(((stepIdx + 1) / steps.length) * 100);
  const isLast = stepIdx === steps.length - 1;
  const desktopCardStyle = computeCardPosition(targetRect, viewport.w, viewport.h);

  return (
    <div className="fixed inset-0 z-50 pointer-events-auto">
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
            transition: prefersReduced ? 'none' : 'all 300ms ease',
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
        className="fixed z-52 w-full max-w-sm rounded-2xl border border-forest/20 bg-cream p-5 text-forestDeep shadow-2xl outline-none max-sm:inset-x-3 max-sm:bottom-3 max-sm:top-auto! max-sm:left-3! max-sm:right-3! max-sm:w-auto max-sm:max-w-none"
      >
        <div className="sr-only" aria-live="polite">
          Step {stepIdx + 1} of {steps.length}. {currentStep.title}.{' '}
          {currentStep.text}
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[11px] text-forestDeep/70">
            Step {stepIdx + 1} of {steps.length}
          </span>
          <button
            type="button"
            onClick={handleSkip}
            className="text-xs font-medium text-forestDeep/80 underline hover:text-forestDeep cursor-pointer"
          >
            Skip tour
          </button>
        </div>

        <div
          role="progressbar"
          aria-valuenow={stepIdx + 1}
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
            disabled={stepIdx === 0}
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
