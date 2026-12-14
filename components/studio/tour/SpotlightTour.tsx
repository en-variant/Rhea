'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/AuthPrimitives';
import { SemanticActionButton } from '@/components/anim/SemanticActionButton';
import type { StudioStep } from '@/lib/studio/copy';
import type { StudioKnowledgeLevel } from '@/lib/studio/level';
import type { DesignDoc } from '@/lib/studio/schema';
import { useDesignStore } from '@/lib/studio/store';
import type { DeviceMode } from '../DeviceFrame';
import { DemoAborted, createDemoApi, type StepCue } from './demoKit';
import { DEMOS } from './demos';
import {
  getTourStepsForLevel,
  readTourMemory,
  TOUR_STEPS_25,
  writeTourDismissed,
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
  device?: DeviceMode;
  onChangeDevice?: (device: DeviceMode) => void;
  onSelectStudioStep: (
    step: StudioStep,
    advancedSettingsOpen: boolean,
  ) => void;
  onClose: (skipped: boolean) => void;
}

interface TargetRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface TourCardPosition {
  top: number;
  left: number;
  maxWidth: number;
  maxHeight: number;
  transform: 'none';
}

function getTourCardPosition(
  targetRect: TargetRect | null,
  viewportWidth: number,
  viewportHeight: number,
  measuredHeight: number,
): TourCardPosition {
  const margin = 16;
  const gap = 16;
  const bottomSafe = 88;
  const rightEdge = Math.max(margin, viewportWidth - margin);
  const bottomEdge = Math.max(margin, viewportHeight - bottomSafe);
  const availableWidth = Math.max(0, rightEdge - margin);
  const availableHeight = Math.max(0, bottomEdge - margin * 2);
  const cardWidth = Math.min(460, availableWidth);
  const cardHeight = Math.min(measuredHeight || 280, availableHeight);

  if (!targetRect) {
    return {
      top: margin + (availableHeight - cardHeight) / 2,
      left: (viewportWidth - cardWidth) / 2,
      maxWidth: cardWidth,
      maxHeight: availableHeight,
      transform: 'none',
    };
  }

  const targetRight = targetRect.left + targetRect.width;
  const targetBottom = targetRect.top + targetRect.height;
  const sideSlots = [
    {
      side: 'below',
      width: availableWidth,
      height: Math.max(0, bottomEdge - margin - targetBottom - gap),
    },
    {
      side: 'right',
      width: Math.max(0, rightEdge - targetRight - gap),
      height: availableHeight,
    },
    {
      side: 'left',
      width: Math.max(0, targetRect.left - gap - margin),
      height: availableHeight,
    },
    {
      side: 'above',
      width: availableWidth,
      height: Math.max(0, targetRect.top - gap - margin),
    },
  ] as const;
  const slot =
    sideSlots.find(
      (candidate) =>
        candidate.width >= cardWidth && candidate.height >= cardHeight,
    ) ??
    sideSlots.reduce((best, candidate) =>
      candidate.width * candidate.height > best.width * best.height
        ? candidate
        : best,
    );
  const maxWidth = Math.min(cardWidth, slot.width);
  const maxHeight = slot.height;
  const placedWidth = Math.min(cardWidth, maxWidth);
  const placedHeight = Math.min(cardHeight, maxHeight);
  const clamp = (value: number, min: number, max: number) =>
    Math.min(Math.max(value, min), Math.max(min, max));
  const centeredLeft = targetRect.left + targetRect.width / 2 - placedWidth / 2;
  const centeredTop = targetRect.top + targetRect.height / 2 - placedHeight / 2;
  let top = margin;
  let left = margin;

  switch (slot.side) {
    case 'below':
      top = targetBottom + gap;
      left = clamp(centeredLeft, margin, rightEdge - placedWidth);
      break;
    case 'right':
      left = targetRight + gap;
      top = clamp(centeredTop, margin, bottomEdge - margin - placedHeight);
      break;
    case 'left':
      left = targetRect.left - gap - placedWidth;
      top = clamp(centeredTop, margin, bottomEdge - margin - placedHeight);
      break;
    case 'above':
      top = targetRect.top - gap - placedHeight;
      left = clamp(centeredLeft, margin, rightEdge - placedWidth);
      break;
  }

  return { top, left, maxWidth, maxHeight, transform: 'none' };
}

interface DemoCue {
  stepId: string;
  rect: TargetRect | null;
  label: string;
}

interface DemoBeat {
  selector: string;
  index?: number;
  label: string;
  dwellMs?: number;
  click?: boolean;
  action?: () => void;
}

interface TourWarning {
  kind: 'demo' | 'target';
  message: string;
  recoveryIndex: number | null;
  skipMissingStep: boolean;
}

type DesignHistory = ReturnType<typeof useDesignStore.getState>['history'];
type DesignFuture = ReturnType<typeof useDesignStore.getState>['future'];

function setNativeInputValue(
  el: HTMLInputElement | HTMLTextAreaElement,
  value: string,
): void {
  const proto =
    el instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : HTMLInputElement.prototype;
  const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
  descriptor?.set?.call(el, value);
  el.dispatchEvent(new Event('input', { bubbles: true }));
}

function rectOf(el: Element | null, pad = 3): TargetRect | null {
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;
  return {
    top: Math.max(4, rect.top - pad),
    left: Math.max(4, rect.left - pad),
    width: rect.width + pad * 2,
    height: rect.height + pad * 2,
  };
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
  history: DesignHistory;
  future: DesignFuture;
  device: DeviceMode | null;
}

function captureSnapshot(device: DeviceMode | null = null): TourSnapshot {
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
    history: s.history,
    future: s.future,
    device,
  };
}

function restoreUiFromSnapshot(
  snap: TourSnapshot,
  onChangeDevice?: (device: DeviceMode) => void,
): void {
  const s = useDesignStore.getState();
  if (s.ui.step !== snap.step) s.setStep(snap.step);
  if (snap.activePageId && s.doc?.activePageId !== snap.activePageId) {
    s.setActivePage(snap.activePageId);
  }
  if (s.selectedBlockId !== snap.selectedBlockId) s.selectBlock(snap.selectedBlockId);
  if (s.ui.openSectionId !== snap.openSectionId) s.setOpenSectionId(snap.openSectionId);
  if (
    s.ui.pickerOpen !== snap.pickerOpen ||
    s.ui.pickerAfterBlockId !== snap.pickerAfterBlockId
  ) {
    s.setPickerOpen(snap.pickerOpen, snap.pickerAfterBlockId);
  }
  if (s.ui.advancedOpen !== snap.advancedOpen) s.setAdvancedOpen(snap.advancedOpen);
  if (s.ui.trying !== snap.trying) s.setTrying(snap.trying);
  if (s.history !== snap.history || s.future !== snap.future) {
    useDesignStore.setState({ history: snap.history, future: snap.future });
  }
  if (snap.device) onChangeDevice?.(snap.device);
}

function syncPagesUiForTourStep(stepId: string): void {
  const s = useDesignStore.getState();
  if ((stepId === 'plan-card' || stepId === 'plan-buttons') && s.ui.step !== 0) {
    s.setStep(0);
  }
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

export function SpotlightTour({
  open,
  level,
  jumpToStepId,
  photosEnabled = false,
  device,
  onChangeDevice,
  onSelectStudioStep,
  onClose,
}: SpotlightTourProps) {
  const prefersReduced = useReducedMotion() ?? false;
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const snapshotRef = useRef<TourSnapshot | null>(null);
  const zoomedElRef = useRef<HTMLElement | null>(null);
  const lastTargetRectRef = useRef<TargetRect | null>(null);
  const closedRef = useRef(false);
  const demoActiveDocRef = useRef<DesignDoc | null>(null);
  const deviceRef = useRef(device);
  const onChangeDeviceRef = useRef(onChangeDevice);
  const onSelectStudioStepRef = useRef(onSelectStudioStep);
  const [demoCue, setDemoCue] = useState<DemoCue | null>(null);
  const [tourCue, setTourCue] = useState<StepCue | null>(null);
  const [overrideSelector, setOverrideSelector] = useState<string | null>(null);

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
  const [cardPosition, setCardPosition] = useState<TourCardPosition | null>(null);
  const [showMeActive, setShowMeActive] = useState(false);
  const [stepWarning, setStepWarning] = useState<TourWarning | null>(null);
  const [keepPromptPending, setKeepPromptPending] = useState<{
    skipped: boolean;
  } | null>(null);
  const completedDemoIdsRef = useRef(new Set<string>());
  const runningDemoIdRef = useRef<string | null>(null);
  const [measureVersion, setMeasureVersion] = useState(0);
  const [resumeOffer, setResumeOffer] = useState<number | null>(() => {
    if (jumpToStepId) return null;
    const mem = readTourMemory();
    if (mem && !mem.done && mem.lastStep > 0 && mem.level === level) {
      return mem.lastStep;
    }
    return null;
  });

  useEffect(() => {
    deviceRef.current = device;
    onChangeDeviceRef.current = onChangeDevice;
    onSelectStudioStepRef.current = onSelectStudioStep;
  }, [device, onChangeDevice, onSelectStudioStep]);

  // Capture snapshot when tour opens; restore UI state if unmounted unexpectedly
  useEffect(() => {
    if (!open) return;
    if (!snapshotRef.current) {
      snapshotRef.current = captureSnapshot(deviceRef.current);
    }
    return () => {
      if (zoomedElRef.current) {
        resetCameraTransform(zoomedElRef.current);
        zoomedElRef.current = null;
      }
      if (snapshotRef.current) {
        restoreUiFromSnapshot(snapshotRef.current, onChangeDeviceRef.current);
        snapshotRef.current = null;
      }
    };
  }, [open]);

  const safeStepIdx = Math.min(stepIdx, Math.max(0, steps.length - 1));
  const currentStep = steps[safeStepIdx] ?? null;

  const updateCardPosition = useCallback(() => {
    const card = cardRef.current;
    if (!open || !card) return;

    if (targetRect) {
      lastTargetRectRef.current = targetRect;
    }
    const hasMissingTargetWarning = stepWarning?.kind === 'target';
    const positionTarget =
      currentStep?.id === 'studio-overview' || hasMissingTargetWarning
        ? null
        : targetRect ?? lastTargetRectRef.current;
    if (currentStep?.id === 'studio-overview' || hasMissingTargetWarning) {
      lastTargetRectRef.current = null;
    }

    const rect = card.getBoundingClientRect();
    const nextPosition = getTourCardPosition(
      positionTarget,
      window.innerWidth,
      window.innerHeight,
      rect.height,
    );
    setCardPosition((current) =>
      current &&
      current.top === nextPosition.top &&
      current.left === nextPosition.left &&
      current.maxWidth === nextPosition.maxWidth &&
      current.maxHeight === nextPosition.maxHeight
        ? current
        : nextPosition,
    );
  }, [open, targetRect, currentStep?.id, stepWarning?.kind]);

  useLayoutEffect(() => {
    updateCardPosition();
  }, [updateCardPosition, showMeActive]);

  useEffect(() => {
    if (!open) {
      lastTargetRectRef.current = null;
      return;
    }

    const reposition = () => updateCardPosition();
    window.addEventListener('resize', reposition);
    const observer =
      typeof ResizeObserver === 'undefined' || !cardRef.current
        ? null
        : new ResizeObserver(reposition);
    if (observer && cardRef.current) observer.observe(cardRef.current);
    return () => {
      window.removeEventListener('resize', reposition);
      observer?.disconnect();
    };
  }, [open, updateCardPosition]);

  const restoreDemoBaselineIfUnedited = useCallback(() => {
    const snap = snapshotRef.current;
    if (!snap?.doc) return;
    const current = useDesignStore.getState().doc;
    if (
      demoActiveDocRef.current !== null &&
      current === demoActiveDocRef.current
    ) {
      useDesignStore.setState({
        doc: snap.doc,
        history: snap.history,
        future: snap.future,
      });
      demoActiveDocRef.current = snap.doc;
    }
    if (snap.device && onChangeDeviceRef.current) {
      onChangeDeviceRef.current(snap.device);
    }
  }, []);

  const resetView = useCallback(() => {
    if (zoomedElRef.current) {
      resetCameraTransform(zoomedElRef.current);
      zoomedElRef.current = null;
    }
    if (currentStep) {
      const required = currentStep.requiredStudioState;
      onSelectStudioStepRef.current(
        required.studioStep,
        required.advancedSettingsOpen,
      );
      syncPagesUiForTourStep(currentStep.id);
    }
    setStepWarning(null);
    setTargetRect(null);
    setMeasureVersion((version) => version + 1);
  }, [currentStep]);

  useEffect(() => {
    if (!open || closedRef.current || !currentStep || resumeOffer !== null || keepPromptPending !== null) {
      return;
    }

    const requiredState = currentStep.requiredStudioState;
    onSelectStudioStepRef.current(
      requiredState.studioStep,
      requiredState.advancedSettingsOpen,
    );
    syncPagesUiForTourStep(currentStep.id);

    let rafId = 0;
    let settleTimer = 0;
    let cancelled = false;
    let attempts = 0;
    const startAt =
      typeof performance !== 'undefined' ? performance.now() : Date.now();
    const maxWaitMs = 1500;
    let resizeObserver: ResizeObserver | null = null;
    let mutationObserver: MutationObserver | null = null;

    const cleanupZoom = () => {
      if (zoomedElRef.current) {
        resetCameraTransform(zoomedElRef.current);
        zoomedElRef.current = null;
      }
    };

    const measureAndZoom = (skipScroll = false) => {
      if (cancelled) return;
      const vwW = window.innerWidth;
      const vwH = window.innerHeight;

      if (currentStep.id === 'studio-overview') {
        cleanupZoom();
        setTargetRect(null);
        cardRef.current?.focus();
        return;
      }

      const readySelector =
        overrideSelector ?? requiredState.targetSelector;
      const el = document.querySelector<HTMLElement>(readySelector);
      if (!el) {
        attempts += 1;
        const now =
          typeof performance !== 'undefined' ? performance.now() : Date.now();
        const timedOut = attempts >= 3 && now - startAt >= maxWaitMs;
        if (!timedOut) {
          rafId = requestAnimationFrame(() => measureAndZoom(skipScroll));
          return;
        }
        setTargetRect(null);
        setStepWarning({
          kind: 'target',
          message: 'This step is not ready yet. Go back or continue without its spotlight.',
          recoveryIndex: safeStepIdx > 0 ? safeStepIdx - 1 : null,
          skipMissingStep: true,
        });
        return;
      }

      const activeDialog = document.querySelector<HTMLElement>(
        '[aria-modal="true"]:not([data-tour-ui="true"])',
      );
      if (activeDialog && !activeDialog.contains(el)) {
        setTargetRect(null);
        setStepWarning({
          kind: 'target',
          message: 'An open panel is covering this step. Go back or continue anyway.',
          recoveryIndex: safeStepIdx > 0 ? safeStepIdx - 1 : null,
          skipMissingStep: true,
        });
        return;
      }

      if (!skipScroll && typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({
          block: 'center',
          inline: 'nearest',
          behavior: prefersReduced ? 'auto' : 'smooth',
        });
      }

      // Reset before measuring natural rect
      if (zoomedElRef.current === el) {
        resetCameraTransform(el);
      } else if (zoomedElRef.current) {
        resetCameraTransform(zoomedElRef.current);
      }

      const raw = el.getBoundingClientRect();
      const hit =
        typeof document.elementFromPoint === 'function'
          ? document.elementFromPoint(
              raw.left + raw.width / 2,
              raw.top + raw.height / 2,
            )
          : null;
      if (
        hit &&
        !el.contains(hit) &&
        !hit.contains(el) &&
        !hit.closest('[data-tour-ui="true"]')
      ) {
        setTargetRect(null);
        setStepWarning({
          kind: 'target',
          message: 'Another panel is covering this step. Go back or continue anyway.',
          recoveryIndex: safeStepIdx > 0 ? safeStepIdx - 1 : null,
          skipMissingStep: true,
        });
        return;
      }
      setStepWarning((warning) =>
        warning?.kind === 'target' ? null : warning,
      );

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
          if (!cancelled) rafId = requestAnimationFrame(() => measureAndZoom(false));
        });
      } else {
        rafId = requestAnimationFrame(() => measureAndZoom(false));
      }
    };

    const scheduleSettledMeasure = () => {
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => {
        if (cancelled) return;
        if (zoomedElRef.current) cleanupZoom();
        rafId = requestAnimationFrame(() => measureAndZoom(true));
      }, 250);
    };

    scheduleMeasure();
    scheduleSettledMeasure();

    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(scheduleSettledMeasure);
      const target = document.querySelector<HTMLElement>(
        overrideSelector ?? requiredState.targetSelector,
      );
      if (target) resizeObserver.observe(target);
      const panel = document.querySelector<HTMLElement>('[data-tour="advanced-panel"]');
      if (panel) resizeObserver.observe(panel);
    }

    const studioRoot = document.querySelector<HTMLElement>(
      '[data-tour="studio-overview"]',
    );
    if (studioRoot && typeof MutationObserver !== 'undefined') {
      mutationObserver = new MutationObserver(scheduleSettledMeasure);
      mutationObserver.observe(studioRoot, {
        attributes: true,
        attributeFilter: ['class', 'hidden', 'aria-hidden'],
        childList: true,
        subtree: true,
      });
    }

    const onViewportChange = () => {
      cleanupZoom();
      rafId = requestAnimationFrame(() => measureAndZoom(true));
    };

    window.addEventListener('resize', onViewportChange);
    window.addEventListener('scroll', onViewportChange, true);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(settleTimer);
      resizeObserver?.disconnect();
      mutationObserver?.disconnect();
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
    overrideSelector,
    measureVersion,
  ]);

  useEffect(() => {
    return;
    if (
      !open ||
      closedRef.current ||
      !currentStep ||
      resumeOffer !== null ||
      keepPromptPending !== null ||
      prefersReduced
    ) {
      return;
    }

    let cancelled = false;
    const timers: number[] = [];
    const wait = (ms: number) =>
      new Promise<void>((resolve) => {
        const id = window.setTimeout(resolve, ms);
        timers.push(id);
      });

    const getBeats = (): DemoBeat[] => {
      switch (currentStep.id) {
        case 'studio-overview':
          return [
            { selector: '[data-tour="stepper"] button', index: 0, label: '1. Pick your look & colours', dwellMs: 950 },
            { selector: '[data-tour="stepper"] button', index: 1, label: '2. Edit pages & sections', dwellMs: 950 },
            { selector: '[data-tour="stepper"] button', index: 2, label: '3. Check readability & save', dwellMs: 950 },
          ];
        case 'plan-card':
          return [
            { selector: '[data-tour="plan-card"] select, [data-tour="plan-card"] button', index: 0, label: 'Adjust site type or check request match', dwellMs: 1200 },
            { selector: '[data-tour="plan-card"]', index: 0, label: 'Prepared starting summary', dwellMs: 1100 },
          ];
        case 'plan-sections':
          return [
            { selector: '[data-tour="plan-sections"] button', index: 0, label: 'Inspect or tidy suggested sections', dwellMs: 1200 },
          ];
        case 'plan-leftout':
          return [
            { selector: '[data-tour="plan-leftout"]', index: 0, label: 'Extra features stay out until you add them', dwellMs: 1200 },
          ];
        case 'plan-buttons':
          return [
            { selector: '[data-tour="plan-buttons"] button', index: 0, label: 'Start with this layout', dwellMs: 1100 },
            { selector: '[data-tour="plan-buttons"] button', index: 1, label: 'Or begin from a blank page', dwellMs: 1100 },
          ];
        case 'stepper':
          return [
            { selector: '[data-tour="stepper"] button', index: 0, label: '1. Look — style & colours', dwellMs: 1200, click: true },
            { selector: '[data-tour="stepper"] button', index: 1, label: '2. Pages — add & edit sections', dwellMs: 1350, click: true },
            { selector: '[data-tour="stepper"] button', index: 2, label: '3. Check and save — review & export', dwellMs: 1350, click: true },
            { selector: '[data-tour="stepper"] button', index: 0, label: 'Back to 1. Look', dwellMs: 850, click: true },
          ];
        case 'look-cards': {
          const cards = Array.from(document.querySelectorAll<HTMLElement>(
            '[data-tour="look-cards"] [role="button"]',
          ));
          return cards.slice(0, 4).map((card, index) => ({
            selector: '[data-tour="look-cards"] [role="button"]',
            index,
            label: `Previewing: ${card.querySelector('span.text-xs')?.textContent?.trim() || `Look ${index + 1}`}`,
            dwellMs: 1350,
            click: true,
          }));
        }
        case 'main-colour':
          return Array.from(document.querySelectorAll<HTMLElement>(
            '[data-tour="main-colour"] button[aria-label^="Choose "]',
          )).slice(0, 4).map((button, index) => ({
            selector: '[data-tour="main-colour"] button[aria-label^="Choose "]',
            index,
            label: button.getAttribute('aria-label')?.replace(/^Choose\s+/i, 'Trying ') || 'Trying colour',
            dwellMs: 1150,
            click: true,
          }));
        case 'suggest-match':
          return [
            { selector: '[data-tour="colour-suggest"] button', index: 1, label: 'Trying balanced colour match', dwellMs: 1200, action: () => useDesignStore.getState().applySuggestedMatch('triad', 'light') },
            { selector: '[data-tour="colour-suggest"] button', index: 1, label: 'Trying lively contrast match', dwellMs: 1200, action: () => useDesignStore.getState().applySuggestedMatch('complement', 'light') },
            { selector: '[data-tour="colour-suggest"] button', index: 1, label: 'Trying calm soft match', dwellMs: 1200, action: () => useDesignStore.getState().applySuggestedMatch('analogous', 'soft') },
          ];
        case 'fonts':
          return Array.from(document.querySelectorAll<HTMLElement>(
            '[data-tour="fonts"] .grid button',
          )).slice(0, 4).map((button, index) => ({
            selector: '[data-tour="fonts"] .grid button',
            index,
            label: `Font: ${button.textContent?.trim().split('\n')[0] ?? `Pair ${index + 1}`}`,
            dwellMs: 1200,
            click: true,
          }));
        case 'advanced':
          return [
            { selector: '[data-tour="advanced"]', label: 'Trying Pill button corners', dwellMs: 1150, action: () => useDesignStore.getState().applyCorners('pill') },
            { selector: '[data-tour="advanced"]', label: 'Trying Sunset gradient blend', dwellMs: 1250, action: () => useDesignStore.getState().applyBlend('sunset') },
            { selector: '[data-tour="advanced"]', label: 'Back to clean corners', dwellMs: 1000, action: () => {
              useDesignStore.getState().applyCorners('soft');
              useDesignStore.getState().applyBlend(null);
            } },
          ];
        case 'preview':
          return [
            { selector: '[data-tour="preview"] header, [data-tour="preview"] [data-block-id]', index: 0, label: 'Navigation bar updates live', dwellMs: 1000 },
            { selector: '[data-tour="preview"] section, [data-tour="preview"] [data-block-id]', index: 1, label: 'Hero & buttons update live', dwellMs: 1100 },
          ];
        case 'device-switch':
          return [
            { selector: '[data-tour="device-switch"] button[aria-label="Desktop"]', label: 'Desktop view (1100px)', dwellMs: 1050, click: true, action: () => onChangeDeviceRef.current?.('desktop') },
            { selector: '[data-tour="device-switch"] button[aria-label="Tablet"]', label: 'Tablet view (768px)', dwellMs: 1250, click: true, action: () => onChangeDeviceRef.current?.('tablet') },
            { selector: '[data-tour="device-switch"] button[aria-label="Phone"]', label: 'Phone view (390px)', dwellMs: 1300, click: true, action: () => onChangeDeviceRef.current?.('mobile') },
            { selector: '[data-tour="device-switch"] button[aria-label="Desktop"]', label: 'Back to Desktop', dwellMs: 850, click: true, action: () => onChangeDeviceRef.current?.('desktop') },
          ];
        case 'pages-tab':
          return [
            { selector: '[data-tour="pages-tab"]', label: 'Manage pages & page sections here', dwellMs: 1200 },
          ];
        case 'page-list':
          return Array.from(document.querySelectorAll<HTMLElement>(
            '[data-tour="page-list"] > div > button:first-child',
          )).slice(0, 3).map((button, index) => ({
            selector: '[data-tour="page-list"] > div > button:first-child',
            index,
            label: `Opening page: ${button.textContent?.trim() || `Page ${index + 1}`}`,
            dwellMs: 1150,
            click: true,
          }));
        case 'section-selected':
          return [
            { selector: '[data-tour="preview"] [data-block-id]', index: 0, label: 'Header selected', dwellMs: 1050, click: true },
            { selector: '[data-tour="preview"] [data-block-id]', index: 1, label: 'Hero selected', dwellMs: 1150, click: true },
          ];
        case 'section-toolbar':
          return [
            {
              selector: '[data-tour="section-toolbar"] button',
              index: 1,
              label: 'Added demo section & moved down',
              dwellMs: 1250,
              action: () => {
                const s = useDesignStore.getState();
                const pg = s.doc?.pages.find((p) => p.id === s.doc?.activePageId) ?? s.doc?.pages[0];
                if (!pg) return;
                if (pg.blocks.length <= 3) s.addBlock(pg.id, 'features');
                const updatedPg = useDesignStore.getState().doc?.pages.find((p) => p.id === pg.id);
                const hero = updatedPg?.blocks[1];
                if (updatedPg && hero) useDesignStore.getState().moveBlock(updatedPg.id, hero.id, 'down');
              },
            },
            {
              selector: '[data-tour="section-toolbar"] button',
              index: 0,
              label: 'Moved section back up',
              dwellMs: 1150,
              action: () => {
                const s = useDesignStore.getState();
                const pg = s.doc?.pages.find((p) => p.id === s.doc?.activePageId) ?? s.doc?.pages[0];
                const moved = pg?.blocks[2];
                if (pg && moved) s.moveBlock(pg.id, moved.id, 'up');
              },
            },
            {
              selector: '[data-tour="section-toolbar"] button',
              index: 2,
              label: 'Removed extra section (undoable)',
              dwellMs: 1250,
              action: () => {
                const s = useDesignStore.getState();
                const pg = s.doc?.pages.find((p) => p.id === s.doc?.activePageId) ?? s.doc?.pages[0];
                const target = pg && pg.blocks.length > 3 ? pg.blocks[2] : null;
                if (pg && target) s.removeBlock(pg.id, target.id);
              },
            },
          ];
        case 'add-section':
          return [
            { selector: '[data-tour="add-section"]', label: 'Click to browse 15+ page sections', dwellMs: 1200 },
          ];
        case 'picker-search':
          return [
            {
              selector: '[data-tour="picker-search"] input[type="search"]',
              label: 'Filtering by "menu"...',
              dwellMs: 1300,
              action: () => {
                const input = document.querySelector<HTMLInputElement>('[data-tour="picker-search"] input[type="search"]');
                if (input) setNativeInputValue(input, 'menu');
              },
            },
            {
              selector: '[data-tour="picker-search"] [role="tab"]',
              index: 1,
              label: 'Clearing search & browsing category',
              dwellMs: 1150,
              action: () => {
                const input = document.querySelector<HTMLInputElement>('[data-tour="picker-search"] input[type="search"]');
                if (input) setNativeInputValue(input, '');
                const tab = document.querySelectorAll<HTMLElement>('[data-tour="picker-search"] [role="tab"]')[1];
                tab?.click();
              },
            },
            { selector: '[data-tour="picker-search"] [role="tab"]', index: 0, label: 'Back to All sections', dwellMs: 900, click: true },
          ];
        case 'edit-text':
          return [
            {
              selector: '[data-tour="edit-text"] input, [data-tour="edit-text"] textarea',
              index: 0,
              label: 'Updating headline live on preview',
              dwellMs: 1400,
              action: () => {
                const input = document.querySelector<HTMLInputElement | HTMLTextAreaElement>(
                  '[data-tour="edit-text"] input, [data-tour="edit-text"] textarea',
                );
                if (input) setNativeInputValue(input, 'Crafted fresh every day');
              },
            },
            {
              selector: '[data-tour="edit-text"] input, [data-tour="edit-text"] textarea',
              index: 0,
              label: 'Restored original wording',
              dwellMs: 1000,
              action: () => restoreDemoBaselineIfUnedited(),
            },
          ];
        case 'undo-redo':
          return [
            { selector: '[data-tour="undo-redo"] button[aria-label="Undo"]', label: 'Applying a change...', dwellMs: 950, action: () => useDesignStore.getState().applyCorners('pill') },
            { selector: '[data-tour="undo-redo"] button[aria-label="Undo"]', label: 'Undo restores previous state', dwellMs: 1150, action: () => useDesignStore.getState().undo() },
            { selector: '[data-tour="undo-redo"] button[aria-label="Redo"]', label: 'Redo brings it back', dwellMs: 1150, action: () => useDesignStore.getState().redo() },
          ];
        case 'check-tab':
          return [
            { selector: '[data-tour="check-tab"] button, [data-tour="check-tab"]', index: 0, label: 'Fix contrast or skipped sections in 1 click', dwellMs: 1200 },
          ];
        case 'save-share':
          return [
            { selector: '[data-tour="save-share"]', label: 'Save & generate shareable designer link', dwellMs: 1200 },
          ];
        case 'help-menu':
          return [
            { selector: '[data-tour="help-menu"]', label: 'Reopen tour or jump to any step anytime', dwellMs: 1200 },
          ];
        default:
          return [];
      }
    };

    const runSequence = async () => {
      await wait(450);
      if (cancelled) return;

      const beats = getBeats();
      if (beats.length === 0) return;

      do {
        for (const beat of beats) {
          if (cancelled) return;
          const matches = document.querySelectorAll<HTMLElement>(beat.selector);
          const targetEl = matches[beat.index ?? 0];
          if (!targetEl) continue;
          const rect = targetEl.getBoundingClientRect();
          if (rect.width === 0 || rect.height === 0) continue;
          setDemoCue({
            stepId: currentStep.id,
            rect: rectOf(targetEl, 3),
            label: beat.label,
          });
          await wait(420);
          if (cancelled) return;
          if (beat.action) {
            beat.action();
          } else if (beat.click) {
            targetEl.click();
          }

          const snap = snapshotRef.current;
          const afterDoc = useDesignStore.getState().doc;
          if (snap?.doc && afterDoc && afterDoc !== snap.doc) {
            demoActiveDocRef.current = afterDoc;
          }

          await wait(180);
          if (cancelled) return;
          await wait(beat.dwellMs ?? 1200);
          setDemoCue(null);
        }

      } while (false);
    };

    void runSequence();
    return () => {
      cancelled = true;
      timers.forEach((id) => window.clearTimeout(id));
      queueMicrotask(() => {
        setDemoCue(null);
        restoreDemoBaselineIfUnedited();
      });
    };
  }, [
    open,
    currentStep,
    safeStepIdx,
    steps.length,
    resumeOffer,
    keepPromptPending,
    prefersReduced,
    restoreDemoBaselineIfUnedited,
    overrideSelector,
  ]);

  useEffect(() => {
    if (!open || prefersReduced || resumeOffer !== null || keepPromptPending !== null) return;
    if (!currentStep) return;
    const demo = DEMOS[currentStep.id];
    if (!demo) return;

    const demoStepId = currentStep.id;
    runningDemoIdRef.current = demoStepId;
    const ac = new AbortController();
    const snapshot = useDesignStore.getState();
    const base = {
      doc: snapshot.doc,
      history: snapshot.history,
      future: snapshot.future,
    };
    demoActiveDocRef.current = snapshot.doc;

    const restore = () => {
      const s = useDesignStore.getState();
      if (s.doc !== base.doc && s.doc === demoActiveDocRef.current) {
        useDesignStore.setState({
          doc: base.doc,
          history: base.history,
          future: base.future,
        });
        demoActiveDocRef.current = base.doc;
      }
    };

    const api = createDemoApi({
      signal: ac.signal,
      stepId: currentStep.id,
      setCue: setTourCue,
      setOverride: setOverrideSelector,
      markDoc: () => {
        demoActiveDocRef.current = useDesignStore.getState().doc;
      },
    });

    void (async () => {
      let completed = false;
      try {
        await api.settle(undefined, 120);
        await demo(api);
        completed = !ac.signal.aborted;
      } catch (error) {
        if (!(error instanceof DemoAborted)) {
          console.error('[tour demo]', demoStepId, error);
        }
      } finally {
        if (completed) completedDemoIdsRef.current.add(demoStepId);
        if (runningDemoIdRef.current === demoStepId) {
          runningDemoIdRef.current = null;
        }
        api.clearCue();
        api.retarget(null);
        restore();
      }
    })();

    return () => {
      ac.abort();
      if (runningDemoIdRef.current === demoStepId) {
        runningDemoIdRef.current = null;
      }
      restore();
    };
  }, [open, currentStep, prefersReduced, resumeOffer, keepPromptPending]);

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
        restoreUiFromSnapshot(snap, onChangeDeviceRef.current);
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
      restoreDemoBaselineIfUnedited();
      const snap = snapshotRef.current;
      const currentDoc = useDesignStore.getState().doc;
      if (
        snap?.doc &&
        currentDoc &&
        snap.doc !== currentDoc &&
        currentDoc !== demoActiveDocRef.current
      ) {
        setKeepPromptPending({ skipped });
        return;
      }
      finishAndRestore(skipped, true);
    },
    [finishAndRestore, restoreDemoBaselineIfUnedited],
  );

  const handleSkip = useCallback(() => {
    writeTourDismissed(true);
    writeTourMemory({ level, lastStep: safeStepIdx, done: false });
    requestClose(true);
  }, [level, safeStepIdx, requestClose]);

  const handleNext = useCallback(() => {
    setShowMeActive(false);
    setTargetRect(null);
    setDemoCue(null);
    setTourCue(null);
    setOverrideSelector(null);
    setStepWarning(null);
    if (safeStepIdx >= steps.length - 1) {
      writeTourDismissed(true);
      writeTourMemory({ level, lastStep: steps.length - 1, done: true });
      requestClose(false);
    } else {
      const next = safeStepIdx + 1;
      const unfinishedDemo =
        !prefersReduced &&
        currentStep !== null &&
        Boolean(DEMOS[currentStep.id]) &&
        !completedDemoIdsRef.current.has(currentStep.id);
      setStepIdx(next);
      if (unfinishedDemo) {
        setStepWarning({
          kind: 'demo',
          message: "Previous demo step wasn't completed yet.",
          recoveryIndex: safeStepIdx,
          skipMissingStep: false,
        });
      }
      writeTourMemory({ level, lastStep: next, done: false });
    }
  }, [safeStepIdx, steps.length, level, requestClose, prefersReduced, currentStep]);

  const handleBack = useCallback(() => {
    setShowMeActive(false);
    setStepWarning(null);
    setTargetRect(null);
    setDemoCue(null);
    setTourCue(null);
    setOverrideSelector(null);
    if (safeStepIdx > 0) {
      const prev = safeStepIdx - 1;
      setStepIdx(prev);
      writeTourMemory({ level, lastStep: prev, done: false });
    }
  }, [safeStepIdx, level]);

  const handleWarningBack = useCallback(() => {
    if (stepWarning?.recoveryIndex === null || !stepWarning) return;
    setStepWarning(null);
    setTargetRect(null);
    setDemoCue(null);
    setTourCue(null);
    setOverrideSelector(null);
    setShowMeActive(false);
    setStepIdx(stepWarning.recoveryIndex);
    writeTourMemory({
      level,
      lastStep: stepWarning.recoveryIndex,
      done: false,
    });
  }, [level, stepWarning]);

  const handleContinueAnyway = useCallback(() => {
    setStepWarning(null);
    setTargetRect(null);
    if (stepWarning?.skipMissingStep && safeStepIdx < steps.length - 1) {
      const next = safeStepIdx + 1;
      setStepIdx(next);
      writeTourMemory({ level, lastStep: next, done: false });
    }
  }, [level, safeStepIdx, stepWarning, steps.length]);

  useEffect(() => {
    if (!open || currentStep?.id !== 'plan-buttons') return;
    const root = document.querySelector<HTMLElement>('[data-tour="plan-buttons"]');
    if (!root) return;
    let timer: number | null = null;
    const onCapture = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target?.closest?.('[data-tour="plan-buttons"] button')) return;
      event.preventDefault();
      event.stopPropagation();
      if (timer !== null) window.clearTimeout(timer);
      timer = window.setTimeout(() => handleNext(), 450);
    };
    root.addEventListener('click', onCapture, true);
    return () => {
      root.removeEventListener('click', onCapture, true);
      if (timer !== null) window.clearTimeout(timer);
    };
  }, [open, currentStep?.id, handleNext]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Tab' && overlayRef.current) {
        const focusables = Array.from(
          overlayRef.current.querySelectorAll<HTMLElement>(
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
            <SemanticActionButton kind="skip" variant="ghost" className="min-h-10! px-3! py-1.5! text-xs!" onClick={handleSkip} label="Skip tour" />
          </div>
        </div>
      </div>
    );
  }

  if (!currentStep) return null;

  const progressPct = Math.round(((safeStepIdx + 1) / steps.length) * 100);
  const isLast = safeStepIdx === steps.length - 1;
  const activeDemoCue =
    demoCue && demoCue.stepId === currentStep.id ? demoCue : null;
  const activeTourCue =
    tourCue && tourCue.stepId === currentStep.id ? tourCue : null;

  return (
    <div
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-label={currentStep.title}
      tabIndex={-1}
      data-tour-ui="true"
      className="fixed inset-0 z-[60] pointer-events-auto"
    >
      {activeDemoCue?.rect ? (
        <div
          aria-hidden="true"
          data-tour-ui="true"
          className="fixed z-[61] rounded-xl border-2 border-forest pointer-events-none"
          style={{
            top: activeDemoCue.rect.top,
            left: activeDemoCue.rect.left,
            width: activeDemoCue.rect.width,
            height: activeDemoCue.rect.height,
            boxShadow: '0 0 0 4px rgba(31, 77, 58, 0.28)',
            transition: prefersReduced
              ? 'none'
              : 'top 360ms cubic-bezier(0.22, 1, 0.36, 1), left 360ms cubic-bezier(0.22, 1, 0.36, 1), width 360ms cubic-bezier(0.22, 1, 0.36, 1), height 360ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          <span className="absolute -top-7 left-0 whitespace-nowrap rounded-lg bg-forestDeep px-2 py-0.5 text-[11px] font-medium text-cream shadow-md">
            {activeTourCue?.label ?? activeDemoCue.label}
          </span>
        </div>
      ) : null}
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
            transition: prefersReduced
              ? 'none'
              : 'top 380ms cubic-bezier(0.22, 1, 0.36, 1), left 380ms cubic-bezier(0.22, 1, 0.36, 1), width 380ms cubic-bezier(0.22, 1, 0.36, 1), height 380ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease',
          }}
        />
      ) : (
        <div aria-hidden="true" className="fixed inset-0 bg-forestDeep/55" />
      )}

      <div
        ref={cardRef}
        tabIndex={-1}
        data-tour-card="true"
        style={
          cardPosition ?? {
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
          }
        }
        className="fixed z-[62] flex max-h-[calc(100dvh-7rem)] w-[min(460px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-forest/25 bg-cream text-forestDeep shadow-2xl outline-none transition-[top,left,transform] duration-300 ease-out motion-reduce:transition-none"
      >
        <div className="sr-only" aria-live="polite">
          Step {safeStepIdx + 1} of {steps.length}. {currentStep.title}.{' '}
          {currentStep.text}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[11px] text-forestDeep/70">
              Step {safeStepIdx + 1} of {steps.length}
            </span>
            <div className="flex items-center gap-2">
              <SemanticActionButton kind="reset" variant="link" onClick={resetView} label="Reset view" className="px-1! py-0.5! text-forestDeep/80!" />
              <SemanticActionButton kind="skip" variant="link" onClick={handleSkip} label="Skip tour" className="px-1! py-0.5! text-forestDeep/80!" />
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

          <AnimatePresence mode="sync" initial={false}>
            <motion.div
              key={currentStep.id}
              initial={prefersReduced ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
            >
              <h2 className="mt-3 font-display text-base font-semibold text-forestDeep">
                {currentStep.title}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-forestDeep/85">
                {currentStep.text}
              </p>
            </motion.div>
          </AnimatePresence>

          {stepWarning ? (
            <div
              role="alert"
              className="mt-3 rounded-xl border border-amber-400 bg-amber-50 p-3 text-xs text-amber-950"
            >
              <p className="font-semibold">{stepWarning.message}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button
                  variant="primary"
                  disabled={stepWarning.recoveryIndex === null}
                  className="min-h-9! px-3! py-1.5! text-xs!"
                  onClick={handleWarningBack}
                >
                  Go to previous step
                </Button>
                <Button
                  variant="secondary"
                  className="min-h-9! px-3! py-1.5! text-xs!"
                  onClick={handleContinueAnyway}
                >
                  Continue anyway
                </Button>
              </div>
            </div>
          ) : null}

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
        </div>

      </div>

      <Button
        variant="secondary"
        disabled={safeStepIdx === 0}
        className="fixed bottom-6 left-6 z-50 min-h-10! px-3! py-1.5! text-xs! shadow-lg"
        onClick={handleBack}
      >
        Back
      </Button>
      <Button
        variant="primary"
        className="fixed bottom-6 right-6 z-50 min-h-10! px-4! py-1.5! text-xs! shadow-lg"
        onClick={handleNext}
      >
        {isLast ? 'Finish' : 'Next'}
      </Button>
    </div>
  );
}
