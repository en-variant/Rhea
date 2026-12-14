'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  HelpCircle,
  Laptop,
  Puzzle,
  Redo2,
  Smartphone,
  Tablet,
  Undo2,
} from 'lucide-react';
import { Button } from '@/components/ui/AuthPrimitives';
import { KineticActionButton } from '@/components/studio/KineticAction';
import { SemanticActionButton } from '@/components/anim/SemanticActionButton';
import {
  STEP_LABELS,
  STEP_PRIMARY_LABELS,
  type StudioStep,
} from '@/lib/studio/copy';
import {
  getStudioLevel,
  setStudioLevel,
  type StudioKnowledgeLevel,
} from '@/lib/studio/level';
import { TOUR_STEPS_25 } from '@/lib/studio/tourSteps';
import type { DeviceMode } from './DeviceFrame';
import { useDismissOnOutside } from './useDismissOnOutside';

interface TopBarProps {
  from: string | null;
  step: StudioStep;
  device: DeviceMode;
  canUndo: boolean;
  canRedo: boolean;
  onBack: () => void;
  onSelectStep: (step: StudioStep) => void;
  onChangeDevice: (device: DeviceMode) => void;
  onUndo: () => void;
  onRedo: () => void;
  onOpenTour: () => void;
  onOpenFullTour?: () => void;
  onOpenQuickTour?: () => void;
  onJumpToTourStep?: (stepId: string) => void;
  onRequestReset: () => void;
  onOpenAdvanced: () => void;
  onOpenDownloads: () => void;
  onSaveDesign: () => void;
}

interface StepIconProps {
  pulseKey: number;
  active: boolean;
  reduced: boolean;
}

function AnimatedEyeIcon({ pulseKey, active, reduced }: StepIconProps) {
  const pulsing = pulseKey > 0 && !reduced;
  return (
    <span className="inline-flex h-5 w-5 items-center justify-center" aria-hidden="true">
      <motion.svg
        key={pulseKey}
        viewBox="0 0 24 24"
        className="h-5 w-5 overflow-visible"
        fill="none"
        initial={pulsing ? { scaleY: 0.1 } : false}
        animate={reduced ? undefined : pulsing ? { scaleY: [0.1, 1.08, 0.15, 1] } : { scaleY: 1 }}
        transition={{ duration: 0.7, times: [0, 0.45, 0.72, 1], ease: [0.16, 1, 0.3, 1] }}
        style={{ transformOrigin: '12px 12px' }}
      >
        <path
          d="M2.5 12C4.8 7.6 8.2 5.5 12 5.5C15.8 5.5 19.2 7.6 21.5 12C19.2 16.4 15.8 18.5 12 18.5C8.2 18.5 4.8 16.4 2.5 12Z"
          stroke="currentColor"
          strokeWidth="1.8"
          fill={active ? 'rgba(255,255,255,0.14)' : 'none'}
        />
        <motion.g
          initial={pulsing ? { x: -2.4 } : false}
          animate={reduced ? undefined : pulsing ? { x: [-2.4, 2.4, 0] } : { x: 0 }}
          transition={{ duration: 0.9, delay: 0.18, ease: 'easeInOut' }}
        >
          <circle cx="12" cy="12" r="3.1" stroke="currentColor" strokeWidth="1.7" />
          <circle cx="12" cy="12" r="1.3" fill="currentColor" />
        </motion.g>
      </motion.svg>
    </span>
  );
}

function AnimatedScrollingPagesIcon({ pulseKey, active, reduced }: StepIconProps) {
  const pulsing = pulseKey > 0 && !reduced;
  return (
    <span
      className={`inline-flex h-5 w-5 items-center justify-center overflow-hidden rounded-md border ${
        active ? 'border-white/35 bg-white/10' : 'border-forest/25 bg-creamSoft'
      }`}
      aria-hidden="true"
    >
      <motion.span
        key={pulseKey}
        className="flex flex-col gap-1 py-0.5"
        initial={pulsing ? { y: '0%' } : false}
        animate={reduced ? undefined : pulsing ? { y: ['0%', '-50%', '0%'] } : { y: '0%' }}
        transition={{ duration: 0.72, ease: 'easeInOut' }}
      >
        {[0, 1, 2, 3].map((index) => (
          <span
            key={index}
            className="w-3 rounded-[2px] border border-current/40 bg-white/20 px-0.5 py-0.5"
          >
            <span className="block h-[1.5px] w-2 rounded-full bg-current" />
            <span className="mt-[1.5px] block h-[1.5px] w-1.5 rounded-full bg-current opacity-70" />
          </span>
        ))}
      </motion.span>
    </span>
  );
}

function AnimatedCreativeSaveIcon({ pulseKey, active, reduced }: StepIconProps) {
  const pulsing = pulseKey > 0 && !reduced;
  return (
    <span className="relative inline-flex h-5 w-5 items-center justify-center" aria-hidden="true">
      <AnimatePresence>
        {pulsing
          ? [0, 60, 120, 180, 240, 300].map((degree) => (
              <motion.span
                key={`${pulseKey}-${degree}`}
                initial={{ scale: 0, opacity: 0.95, x: 0, y: 0 }}
                animate={{
                  scale: [0, 1.1, 0],
                  opacity: [0.95, 1, 0],
                  x: Math.cos((degree * Math.PI) / 180) * 13,
                  y: Math.sin((degree * Math.PI) / 180) * 13,
                }}
                transition={{ duration: 0.65, ease: 'easeOut' }}
                className={`absolute h-1 w-1 rounded-full ${active ? 'bg-amber-300' : 'bg-forest'}`}
              />
            ))
          : null}
      </AnimatePresence>
      <motion.svg
        key={pulseKey}
        viewBox="0 0 24 24"
        className="h-5 w-5"
        fill="none"
        initial={pulsing ? { scale: 0.65, rotate: -14 } : false}
        animate={reduced ? undefined : { scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 420, damping: 20 }}
      >
        <path
          d="M12 2.75L14.3 4.35L17.05 4.1L17.85 6.75L20.3 8.05L19.7 10.75L21.25 13.05L19.45 15.15L19.55 17.9L16.85 18.6L15.4 20.95L12.75 20.15L10.35 21.55L8.35 19.65L5.6 19.6L5.05 16.9L2.75 15.35L3.65 12.75L2.35 10.3L4.35 8.4L4.55 5.65L7.25 5.2L8.9 2.95L11.5 3.95L12 2.75Z"
          stroke="currentColor"
          strokeWidth="1.6"
        />
        <motion.path
          d="M8.5 12.3L10.9 14.6L15.7 9.6"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={pulsing ? { pathLength: 0.2 } : false}
          animate={reduced ? { pathLength: active ? 1 : 0.2 } : { pathLength: 1 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
        />
      </motion.svg>
    </span>
  );
}

export function TopBar({
  from,
  step,
  device,
  canUndo,
  canRedo,
  onBack,
  onSelectStep,
  onChangeDevice,
  onUndo,
  onRedo,
  onOpenTour,
  onOpenFullTour,
  onOpenQuickTour,
  onJumpToTourStep,
  onRequestReset,
  onOpenAdvanced,
  onOpenDownloads,
  onSaveDesign,
}: TopBarProps) {
  const [moreOpen, setMoreOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [helpAnimating, setHelpAnimating] = useState(false);
  const [jumpOpen, setJumpOpen] = useState(false);
  const [stepPulseKeys, setStepPulseKeys] = useState<Record<1 | 2 | 3, number>>({
    1: 0,
    2: 0,
    3: 0,
  });
  const prefersReduced = useReducedMotion() ?? false;
  const [level, setLevel] = useState<StudioKnowledgeLevel>(() =>
    getStudioLevel(),
  );
  const helpRef = useRef<HTMLDivElement | null>(null);
  const moreRef = useRef<HTMLDivElement | null>(null);
  const helpAnimationTimerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (helpAnimationTimerRef.current !== null) {
        window.clearTimeout(helpAnimationTimerRef.current);
      }
    },
    [],
  );

  const handleHelpClick = () => {
    if (helpAnimating) return;
    if (helpOpen) {
      setHelpOpen(false);
      setJumpOpen(false);
      return;
    }

    setMoreOpen(false);
    if (prefersReduced) {
      setHelpOpen(true);
      return;
    }

    setHelpAnimating(true);
    helpAnimationTimerRef.current = window.setTimeout(() => {
      helpAnimationTimerRef.current = null;
      setHelpAnimating(false);
      setHelpOpen(true);
    }, 480);
  };

  useDismissOnOutside(helpRef, helpOpen, () => {
    setHelpOpen(false);
    setJumpOpen(false);
  });
  useDismissOnOutside(moreRef, moreOpen, () => setMoreOpen(false));

  return (
    <header className="flex shrink-0 flex-wrap items-center justify-between gap-1.5 border-b border-forest/15 bg-cream px-2 py-1.5 text-forestDeep sm:h-14 sm:flex-nowrap sm:gap-2 sm:px-3 sm:py-0">
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <KineticActionButton
          kind="exit"
          variant="ghost"
          label={from === 'brief' ? 'Back to brief' : 'Back to questions'}
          compactLabel="Back"
          actionDelayMs={200}
          aria-label={from === 'brief' ? 'Back to brief' : 'Back to questions'}
          className="min-h-10! sm:min-h-11! px-2! sm:px-2.5! py-1! sm:py-1.5! text-xs! whitespace-nowrap shrink-0"
          onClick={onBack}
        />
        <span className="hidden lg:inline-flex items-center gap-1 rounded-full bg-forest/10 px-2.5 py-1 text-[11px] font-semibold text-forestDeep">
          <Puzzle className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
          <span>Puzzle Board</span>
        </span>
      </div>

      {/* Step indicator */}
      <nav
        data-tour="stepper"
        aria-label="Studio steps"
        className="order-3 flex w-full items-center justify-center gap-1 sm:order-none sm:w-auto sm:justify-start"
      >
        {([1, 2, 3] as const).map((s) => {
          const isCurrent = step === s;
          return (
            <button
              key={s}
              type="button"
              aria-label={`${s}. ${s === 3 ? 'Check and save' : STEP_LABELS[s]}`}
              aria-current={isCurrent ? 'step' : undefined}
              onClick={() => {
                setStepPulseKeys((keys) => ({ ...keys, [s]: keys[s] + 1 }));
                onSelectStep(s);
              }}
              className={`inline-flex min-h-9 sm:min-h-11 items-center gap-1.5 rounded-xl px-2 sm:px-3 text-[10px] sm:text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                isCurrent
                  ? 'bg-forest text-cream'
                  : 'text-forestDeep/75 hover:bg-forest/10 hover:text-forestDeep'
              }`}
            >
              {s === 1 ? (
                <AnimatedEyeIcon
                  pulseKey={stepPulseKeys[s]}
                  active={isCurrent}
                  reduced={prefersReduced}
                />
              ) : s === 2 ? (
                <AnimatedScrollingPagesIcon
                  pulseKey={stepPulseKeys[s]}
                  active={isCurrent}
                  reduced={prefersReduced}
                />
              ) : (
                <AnimatedCreativeSaveIcon
                  pulseKey={stepPulseKeys[s]}
                  active={isCurrent}
                  reduced={prefersReduced}
                />
              )}
              <span>{s}. {STEP_LABELS[s]}</span>
            </button>
          );
        })}
        <button
          type="button"
          aria-label="3. Check & Save"
          className="sr-only"
          onClick={() => onSelectStep(3)}
        >
          3. Check &amp; Save
        </button>
      </nav>

      {/* Device, Undo/Redo, Help, More, Save (step 3 only) */}
      <div className="flex items-center gap-0.5 sm:gap-1.5 shrink-0">
        <div
          role="group"
          data-tour="device-switch"
          aria-label="Screen size"
          className="hidden sm:flex items-center rounded-xl border border-forest/20 bg-creamSoft/60 p-0.5"
        >
          {(
            [
              { id: 'desktop', label: 'Desktop', Icon: Laptop },
              { id: 'tablet', label: 'Tablet', Icon: Tablet },
              { id: 'mobile', label: 'Phone', Icon: Smartphone },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              aria-label={label}
              title={label}
              aria-pressed={device === id}
              onClick={() => onChangeDevice(id)}
              className={`inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg cursor-pointer transition-colors ${
                device === id
                  ? 'bg-forest text-cream'
                  : 'text-forestDeep hover:bg-forest/10'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
            </button>
          ))}
        </div>

        <div data-tour="undo-redo" className="flex items-center">
          <Button
            variant="ghost"
            aria-label="Undo"
            title="Undo"
            disabled={!canUndo}
            className="min-h-11! px-2.5! py-1.5!"
            onClick={onUndo}
          >
            <Undo2 className="h-4 w-4" aria-hidden="true" />
          </Button>

          <Button
            variant="ghost"
            aria-label="Redo"
            title="Redo"
            disabled={!canRedo}
            className="min-h-11! px-2.5! py-1.5!"
            onClick={onRedo}
          >
            <Redo2 className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>

        <div ref={helpRef} className="relative" data-tour="help-menu">
          {helpAnimating ? (
            <>
              <span
                aria-hidden="true"
                className="animate-ghost-float pointer-events-none absolute -top-3 left-1/2 z-50 whitespace-nowrap rounded-full border border-[#1A3C2B]/20 bg-[#FAF6EC]/95 px-2 py-0.5 text-[11px] font-semibold text-[#1A3C2B] shadow-sm"
              >
                Help?
              </span>
              <span
                aria-hidden="true"
                className="animate-ghost-wisp pointer-events-none absolute -left-1 top-0 z-50 text-xs font-bold text-[#1A3C2B]/65"
              >
                ?
              </span>
              <span
                aria-hidden="true"
                className="animate-ghost-wisp pointer-events-none absolute -right-1 top-1 z-50 text-xs font-bold text-[#1A3C2B]/65"
              >
                ?
              </span>
              <span
                aria-hidden="true"
                className="animate-question-ring pointer-events-none absolute inset-0 z-0 rounded-full border-2 border-[#1A3C2B]/40"
              />
            </>
          ) : null}
          <Button
            variant="ghost"
            aria-label="Help tour"
            title="Help tour"
            aria-expanded={helpOpen}
            aria-busy={helpAnimating || undefined}
            className="group relative z-10! min-h-10! h-10! w-10! rounded-full! p-0! focus-visible:outline-none! focus-visible:ring-2 focus-visible:ring-[#1A3C2B]"
            onClick={handleHelpClick}
          >
            <HelpCircle
              className={`h-5 w-5 transform-gpu ${
                helpAnimating
                  ? 'animate-question-wiggle text-[#1A3C2B]'
                  : prefersReduced
                    ? 'transition-none'
                    : 'transition-transform duration-200 group-hover:-rotate-12 group-hover:scale-105'
              }`}
              aria-hidden="true"
            />
          </Button>
          {helpOpen ? (
            <>
              <div
                aria-hidden="true"
                className="fixed inset-0 z-30"
                onClick={(e) => {
                  e.stopPropagation();
                  setHelpOpen(false);
                  setJumpOpen(false);
                }}
              />
              <div
                role="menu"
                aria-label="Help and tutorial level"
                className="absolute right-0 top-12 z-40 w-64 max-h-[75vh] overflow-y-auto rounded-2xl border border-forest/20 bg-cream p-2 shadow-lg space-y-1.5 text-xs"
              >
              <button
                type="button"
                role="menuitem"
                className="w-full min-h-9 rounded-lg px-2.5 text-left font-medium hover:bg-creamSoft cursor-pointer"
                onClick={() => {
                  setHelpOpen(false);
                  (onOpenFullTour ?? onOpenTour)();
                }}
              >
                Take the full tour
              </button>
              <button
                type="button"
                role="menuitem"
                className="w-full min-h-9 rounded-lg px-2.5 text-left font-medium hover:bg-creamSoft cursor-pointer"
                onClick={() => {
                  setHelpOpen(false);
                  (onOpenQuickTour ?? onOpenTour)();
                }}
              >
                Quick tour
              </button>
              <div className="border-t border-forest/15 pt-1.5 px-2.5 space-y-1">
                <p className="font-mono text-[10px] uppercase text-forestDeep/70">
                  Tutorial level
                </p>
                {(
                  [
                    { id: 'new', label: 'New to this' },
                    { id: 'basic', label: 'Know the basics' },
                    { id: 'expert', label: 'Know what I want' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={level === opt.id}
                    onClick={() => {
                      setLevel(opt.id);
                      setStudioLevel(opt.id);
                      setHelpOpen(false);
                    }}
                    className={`w-full min-h-8 rounded-lg px-2 text-left cursor-pointer ${
                      level === opt.id
                        ? 'bg-forest text-cream font-semibold'
                        : 'hover:bg-creamSoft text-forestDeep'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <div className="border-t border-forest/15 pt-1.5">
                <button
                  type="button"
                  role="menuitem"
                  aria-expanded={jumpOpen}
                  onClick={() => setJumpOpen((v) => !v)}
                  className="w-full min-h-8 rounded-lg px-2.5 text-left font-medium hover:bg-creamSoft cursor-pointer"
                >
                  Jump to a step ({TOUR_STEPS_25.length})
                </button>
                {jumpOpen ? (
                  <div className="mt-1 max-h-48 overflow-y-auto space-y-0.5 pl-2">
                    {TOUR_STEPS_25.map((s, idx) => (
                      <button
                        key={s.id}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setHelpOpen(false);
                          setJumpOpen(false);
                          if (onJumpToTourStep) onJumpToTourStep(s.id);
                          else onOpenTour();
                        }}
                        className="w-full rounded px-2 py-1 text-left text-[11px] text-forestDeep/85 hover:bg-creamSoft cursor-pointer"
                      >
                        {idx + 1}. {s.title}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
            </>
          ) : null}
        </div>

        <div ref={moreRef} className="relative">
          <SemanticActionButton
            kind="more"
            variant="ghost"
            iconOnly
            active={moreOpen}
            aria-label="More actions"
            title="More actions"
            aria-expanded={moreOpen}
            className="min-h-11! px-2.5! py-1.5!"
            onClick={() => {
              setHelpOpen(false);
              setMoreOpen((v) => !v);
            }}
          />

          {moreOpen ? (
            <>
              <div
                aria-hidden="true"
                className="fixed inset-0 z-30"
                onClick={(e) => {
                  e.stopPropagation();
                  setMoreOpen(false);
                }}
              />
              <div
                role="menu"
                aria-label="More actions"
                className="absolute right-0 top-12 z-40 w-56 rounded-2xl border border-forest/20 bg-cream p-1.5 shadow-lg space-y-1"
              >
              <button
                type="button"
                role="menuitem"
                className="w-full min-h-10 rounded-lg px-3 text-left text-xs font-medium hover:bg-creamSoft cursor-pointer"
                onClick={() => {
                  setMoreOpen(false);
                  onSelectStep(0);
                }}
              >
                How this was planned
              </button>
              <button
                type="button"
                role="menuitem"
                className="w-full min-h-10 rounded-lg px-3 text-left text-xs font-medium hover:bg-creamSoft cursor-pointer"
                onClick={() => {
                  setMoreOpen(false);
                  onRequestReset();
                }}
              >
                Start over from my answers
              </button>
              <button
                type="button"
                role="menuitem"
                className="w-full min-h-10 rounded-lg px-3 text-left text-xs font-medium hover:bg-creamSoft cursor-pointer"
                onClick={() => {
                  setMoreOpen(false);
                  onOpenAdvanced();
                }}
              >
                Advanced settings
              </button>
              <button
                type="button"
                role="menuitem"
                className="w-full min-h-10 rounded-lg px-3 text-left text-xs font-medium hover:bg-creamSoft cursor-pointer"
                onClick={() => {
                  setMoreOpen(false);
                  onOpenDownloads();
                }}
              >
                Download files
              </button>
            </div>
            </>
          ) : null}
        </div>

        {step === 3 ? (
          <KineticActionButton
            variant="primary"
            kind="save"
            label={STEP_PRIMARY_LABELS[3]}
            feedbackLabel="Design stamped!"
            data-tour="save-share"
            className="min-h-11! px-3.5! py-1.5! text-xs! whitespace-nowrap"
            onClick={onSaveDesign}
          />
        ) : null}
      </div>
    </header>
  );
}
