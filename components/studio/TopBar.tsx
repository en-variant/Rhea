'use client';

import { useRef, useState } from 'react';
import {
  ChevronLeft,
  HelpCircle,
  Laptop,
  MoreHorizontal,
  Puzzle,
  Redo2,
  Save,
  Smartphone,
  Tablet,
  Undo2,
} from 'lucide-react';
import { Button } from '@/components/ui/AuthPrimitives';
import { STEP_LABELS, type StudioStep } from '@/lib/studio/copy';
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
  const [jumpOpen, setJumpOpen] = useState(false);
  const [level, setLevel] = useState<StudioKnowledgeLevel>(() =>
    getStudioLevel(),
  );
  const helpRef = useRef<HTMLDivElement | null>(null);
  const moreRef = useRef<HTMLDivElement | null>(null);

  useDismissOnOutside(helpRef, helpOpen, () => {
    setHelpOpen(false);
    setJumpOpen(false);
  });
  useDismissOnOutside(moreRef, moreOpen, () => setMoreOpen(false));

  return (
    <header className="flex flex-wrap sm:flex-nowrap sm:h-14 items-center justify-between gap-1.5 sm:gap-2 border-b border-forest/15 bg-cream px-2 sm:px-3 py-1.5 sm:py-0 text-forestDeep">
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <Button
          variant="ghost"
          aria-label={from === 'brief' ? 'Back to brief' : 'Back to questions'}
          className="min-h-10! sm:min-h-11! px-2! sm:px-2.5! py-1! sm:py-1.5! text-xs! whitespace-nowrap shrink-0"
          onClick={onBack}
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">
            {from === 'brief' ? 'Back to brief' : 'Back to questions'}
          </span>
          <span className="sm:hidden">Back</span>
        </Button>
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
              aria-current={isCurrent ? 'step' : undefined}
              onClick={() => onSelectStep(s)}
              className={`min-h-9 sm:min-h-11 rounded-xl px-2.5 sm:px-3 text-[11px] sm:text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                isCurrent
                  ? 'bg-forest text-cream'
                  : 'text-forestDeep/75 hover:bg-forest/10 hover:text-forestDeep'
              }`}
            >
              {s}. {STEP_LABELS[s]}
            </button>
          );
        })}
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
          <Button
            variant="ghost"
            aria-label="Help tour"
            title="Help tour"
            aria-expanded={helpOpen}
            className="min-h-11! px-2.5! py-1.5!"
            onClick={() => {
              setMoreOpen(false);
              setHelpOpen((v) => !v);
            }}
          >
            <HelpCircle className="h-4 w-4" aria-hidden="true" />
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
          <Button
            variant="ghost"
            aria-label="More actions"
            title="More actions"
            aria-expanded={moreOpen}
            className="min-h-11! px-2.5! py-1.5!"
            onClick={() => {
              setHelpOpen(false);
              setMoreOpen((v) => !v);
            }}
          >
            <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
          </Button>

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
          <Button
            variant="primary"
            data-tour="save-share"
            className="min-h-11! px-3.5! py-1.5! text-xs! whitespace-nowrap"
            onClick={onSaveDesign}
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            Save my design
          </Button>
        ) : null}
      </div>
    </header>
  );
}
