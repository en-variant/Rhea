'use client';

import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { CheckCircle2, CircleDashed, Eye, Lightbulb, X } from 'lucide-react';
import type { ChecklistOption, ChecklistTopic, OptionId } from '@/lib/schemas';
import { describeOption } from '@/lib/preview/describe';
import { selectedPreviewIds } from '@/lib/preview/selection';
import { useRheaStore } from '@/lib/store';
import { deriveSpec } from '@/lib/preview/deriveSpec';
import { OptionContent } from './OptionContent';
import { previewRegistry } from './registry';
import { CompareView } from './CompareView';
import { RateControl } from './CostPanel';
import { DevFPSCounter } from '@/components/anim/DevFPSCounter';
import { computeCamera } from '@/components/studio/camera';

interface OptionStageProps {
  topic: ChecklistTopic;
  onClose?: () => void;
  onOpenTopic?: (topicId: string) => void;
  onChooseOption?: (option: ChecklistOption) => void;
  onAcceptSuggestion?: () => void;
  onCompare?: () => void;
}

export function OptionStage({ topic, onClose, onOpenTopic, onChooseOption, onAcceptSuggestion, onCompare }: OptionStageProps) {
  const stage = useRheaStore((state) => state.stage);
  const analysis = useRheaStore((state) => state.analysis);
  const answers = useRheaStore((state) => state.answers);
  const ui = useRheaStore((state) => state.ui);
  const openDecideStage = useRheaStore((state) => state.openDecideStage);
  const setStageWidthPercent = useRheaStore((state) => state.setStageWidthPercent);
  const clear = useRheaStore((state) => state.clear);
  const suggestedAnswer = useRheaStore((state) => state.answers.find((answer) => answer.topicId === topic.id && answer.status === 'suggested'));
  const confirmedAnswer = useRheaStore((state) => state.answers.find((answer) => answer.topicId === topic.id && answer.status === 'confirmed'));
  const suggestedOption = suggestedAnswer
    ? topic.options.find((option) => option.preview
      ? describeOption(option.preview) === suggestedAnswer.value
      : option.title === suggestedAnswer.value)
    : undefined;
  const finishZoom = useRheaStore((state) => state.finishZoom);
  const unpinOption = useRheaStore((state) => state.unpinOption);
  const reducedMotion = useReducedMotion() ?? false;
  const stageRef = useRef<HTMLElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [smallScreen, setSmallScreen] = useState(false);
  const [viewportHeight, setViewportHeight] = useState(0);
  const [snapPercent, setSnapPercent] = useState(35);
  const [tab, setTab] = useState<'preview' | 'site'>('preview');
  const pointerStartX = useRef(0);
  const pointerStartWidth = useRef(45);
  const spec = useMemo(() => analysis ? deriveSpec(analysis, answers) : null, [analysis, answers]);
  const blocks = useMemo(() => spec?.pages.flatMap((page) => page.blocks) ?? [], [spec]);
  const legacyOpen = !ui.sessionTopicIds.length && stage.activeTopicId === topic.id;
  // The legacy topic state can remain populated after dismissing the stage.
  // Respect the explicit dismissal until another action opens it again.
  const open = ui.stageOpen || (legacyOpen && !ui.stageDismissed);
  const width = ui.stageWidthPercent;
  const stageCamera = useMemo(
    () =>
      computeCamera(
        { left: 0, top: 0, width: Math.max(240, width * 6), height: 320 },
        { left: 0, top: 0, width: 1000, height: 600 },
        { reducedMotion },
      ),
    [width, reducedMotion],
  );
  void stageCamera;
  const maxWidth = 60;

  useEffect(() => {
    const media = window.matchMedia?.('(max-width: 899px)');
    const update = () => {
      setSmallScreen(media?.matches ?? false);
      setViewportHeight(window.innerHeight);
    };
    update();
    media?.addEventListener('change', update);
    window.addEventListener('resize', update);
    return () => {
      media?.removeEventListener('change', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  const closeStage = () => {
    if (onClose) onClose();
    else clear();
    openerRef.current?.focus();
  };

  useEffect(() => {
    if (!legacyOpen) return;
    openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  }, [legacyOpen]);

  useEffect(() => {
    if (!legacyOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      clear();
      openerRef.current?.focus();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [clear, legacyOpen]);

  useEffect(() => {
    if (!open || !smallScreen || !viewportHeight) return;
    const maxDrag = Math.round(viewportHeight * 0.65);
    stageRef.current?.style.setProperty('--stage-drag-max', `${maxDrag}px`);
  }, [open, smallScreen, viewportHeight]);

  useEffect(() => {
    if (topic.kind !== 'visual') finishZoom();
  }, [finishZoom, topic.kind, topic.id]);

  const pinned = stage.pinned.filter((id): id is OptionId => id !== null);
  const selected = selectedPreviewIds(stage);
  const visibleOptions = selected.length
    ? selected.flatMap((id) => {
      const option = topic.options.find((item) => item.id === id);
      return option ? [option] : [];
    })
    : topic.kind === 'visual'
      ? topic.options.filter((option) => option.id === (suggestedOption?.id ?? topic.options[0]?.id))
      : topic.options;
  const contentKey = stage.mode === 'comparing' && pinned.length === 2
    ? `compare-${pinned.join('-')}`
    : visibleOptions.map((option) => option.id).join('-') || 'empty';
  const initialX = reducedMotion ? 0 : visibleOptions[0]?.id === 'A' ? -16 : 16;
  const announcement = stage.mode === 'comparing' && pinned.length === 2
    ? `Comparing option ${pinned[0]} and option ${pinned[1]}`
    : stage.hoverOptionId
      ? `Previewing option ${stage.hoverOptionId}`
      : pinned[0]
        ? `Pinned option ${pinned[0]}`
        : `Next topic: ${topic.topic} options.`;

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => {
            openDecideStage();
            requestAnimationFrame(() => headingRef.current?.focus());
          }}
          className="decide-edge-tab absolute right-0 top-1/2 z-20 -translate-y-1/2 rounded-l-xl border border-r-0 border-forest/20 bg-cream px-2 py-4 font-mono text-xs font-medium text-forestDeep shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
          aria-label="Reopen preview stage"
          aria-expanded={false}
        >
          <span className="inline-flex items-center gap-2 [writing-mode:vertical-rl]">
            <Eye className="h-4 w-4" aria-hidden="true" />
            Preview
          </span>
        </button>
      )}
      <motion.aside
      ref={stageRef}
      role="region"
      aria-label="Option stage"
      aria-hidden={!open}
      inert={!open}
      initial={false}
      animate={smallScreen
        ? { x: 0, y: open ? `${100 - snapPercent}%` : '100%', opacity: 1 }
        : { x: open ? 0 : '100%', y: 0, opacity: open ? 1 : 0 }}
      transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 30 }}
      drag={smallScreen && open ? 'y' : false}
      dragConstraints={smallScreen ? { top: 0, bottom: Math.round(viewportHeight * 0.65) } : undefined}
      dragElastic={0.05}
      onDragEnd={(_, info) => {
        if (!smallScreen || !viewportHeight) return;
        const currentY = ((100 - snapPercent) / 100) * viewportHeight + info.offset.y;
        const snaps = [0, 30, 65];
        const next = snaps.reduce((nearest, point) => (
          Math.abs(point * viewportHeight / 100 - currentY) < Math.abs(nearest * viewportHeight / 100 - currentY)
            ? point
            : nearest
        ), snaps[0]);
        setSnapPercent(100 - next);
      }}
      style={{ '--stage-w': `${width}%`, pointerEvents: open ? 'auto' : 'none' } as CSSProperties}
      className={`decide-stage-panel absolute z-20 flex min-h-0 flex-col overflow-hidden border-[var(--preview-border)] bg-[var(--preview-paper)] ${
        smallScreen
          ? 'inset-x-0 bottom-0 h-full w-full border-t shadow-[0_-8px_24px_rgba(20,53,42,0.16)]'
          : 'inset-y-0 right-0 w-[var(--stage-w)] border-l shadow-[-12px_0_28px_rgba(20,53,42,0.14)]'
      }`}
      data-stage-mode={stage.mode}
      data-stage-open={open}
    >
      {smallScreen && (
        <button
          type="button"
          onClick={() => setSnapPercent((value) => value === 35 ? 70 : value === 70 ? 100 : 35)}
          className="mx-auto mt-2 h-7 w-16 shrink-0 rounded-full border border-forest/25 bg-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14352A]"
          aria-label={`Expand preview sheet; current height ${snapPercent} percent`}
        >
          <span className="mx-auto block h-1 w-8 rounded-full bg-neutral-500" aria-hidden="true" />
        </button>
      )}
      <header className="sticky top-0 z-10 shrink-0 border-b border-[var(--preview-border)] bg-[var(--preview-header)] px-4 pb-3 pt-2">
        <div className="flex items-center justify-between gap-3">
          <h2 ref={headingRef} id="option-stage-heading" tabIndex={-1} className="min-w-0 truncate font-display text-lg font-semibold text-[#14352A] focus-visible:outline-2 focus-visible:outline-[#14352A]">
            Preview: {topic.topic}
          </h2>
          <div className="hidden items-center gap-1 min-[900px]:flex" role="group" aria-label="Preview width">
            {[30, 45, 60].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setStageWidthPercent(Math.min(preset, maxWidth))}
                aria-pressed={width === preset}
                className="rounded-md border border-forest/25 bg-cream px-2 py-1 font-mono text-[11px] text-[#14352A] aria-pressed:bg-forest aria-pressed:text-cream aria-pressed:border-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14352A]"
              >
                {preset}%
              </button>
            ))}
          </div>
          <button type="button" onClick={closeStage} aria-label="Close preview stage" className="rounded-md border border-forest/25 bg-cream p-2 text-[#14352A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14352A]">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="mt-3 flex gap-2" role="tablist" aria-label="Preview panel">
          <button type="button" role="tab" id="preview-tab" aria-selected={tab === 'preview'} aria-controls="preview-panel" onClick={() => setTab('preview')} className={`rounded-full border px-3 py-1.5 text-xs font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14352A] ${tab === 'preview' ? 'border-[#14352A] bg-[#14352A] text-white' : 'border-forest/25 bg-cream text-[#14352A]'}`}>
            Preview
          </button>
          <button type="button" role="tab" id="site-status-tab" aria-selected={tab === 'site'} aria-controls="site-status-panel" onClick={() => setTab('site')} className={`rounded-full border px-3 py-1.5 text-xs font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14352A] ${tab === 'site' ? 'border-[#14352A] bg-[#14352A] text-white' : 'border-forest/25 bg-cream text-[#14352A]'}`}>
            Site so far
          </button>
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
        <div id="preview-panel" role="tabpanel" aria-labelledby="preview-tab" hidden={tab !== 'preview'}>
          {pinned.length === 1 && (
            <p className="mb-3 text-xs text-neutral-700">Option {pinned[0]} preview locked. Click the same option again to unlock, or another option to switch.</p>
          )}
          {visibleOptions.length ? (() => {
            const options = visibleOptions;
            return (
              <div className="space-y-3">
                {options.map((option) => suggestedOption?.id === option.id && (
                  <div key={`suggested-${option.id}`} className="flex flex-wrap items-center justify-between gap-2 border border-[#D9A441] bg-[#FFF8E7] p-3 text-sm text-[#14352A]">
                    <span>Suggested, not yet confirmed</span>
                    <button type="button" onClick={onAcceptSuggestion} className="rounded-lg border border-[#1F4D3A] bg-[#1F4D3A] px-3 py-2 font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4D3A]">Accept</button>
                  </div>
                ))}
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={contentKey}
                    data-preview-example=""
                    initial={{ opacity: 0, x: initialX }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -initialX }}
                    transition={{ duration: reducedMotion ? 0 : 0.25 }}
                  >
                    {stage.mode === 'comparing' && pinned.length === 2 && topic.kind === 'visual' ? (
                      <CompareView
                        options={[options[0], options[1]]}
                        topic={topic}
                        seenZoom={stage.seenZoom}
                        onZoomComplete={finishZoom}
                        onUnpin={unpinOption}
                        onChoose={onChooseOption ? (option) => onChooseOption(option) : () => undefined}
                      />
                    ) : <OptionContent topic={topic} options={options} seenZoom={stage.seenZoom} onZoomComplete={finishZoom} />}
                  </motion.div>
                </AnimatePresence>
                {options.map((option) => pinned.length === 1 && pinned[0] === option.id && suggestedOption?.id !== option.id && confirmedAnswer?.choice !== option.id && (
                  <button key={`choose-${option.id}`} type="button" onClick={() => onChooseOption?.(option)} className="rounded-lg border border-[#1F4D3A] bg-[#1F4D3A] px-3 py-2 text-sm font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4D3A]">
                    {options.length === 1 ? 'Choose this' : `Choose option ${option.id}`}
                  </button>
                ))}
              </div>
            );
          })() : (
            <p className="text-sm text-neutral-700">Hover or focus an option to explore its example.</p>
          )}
          {onCompare && pinned.length !== 2 && (
            <button type="button" onClick={onCompare} className="mt-3 rounded-md border border-forest/25 bg-cream px-3 py-2 text-xs font-medium text-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14352A]">Compare options</button>
          )}
          {!topic.options.some((option) => option.aiDrafted) && <RateControl />}
        </div>
        <div id="site-status-panel" role="tabpanel" aria-labelledby="site-status-tab" hidden={tab !== 'site'}>
          <h3 className="font-display text-xl font-semibold text-[#14352A]">Your site so far</h3>
          <p className="mt-1 text-sm text-neutral-700">Status only. Not a design.</p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {blocks.map((block) => {
              const status = block.state === 'confirmed'
                ? { label: 'Confirmed', Icon: CheckCircle2, style: 'border-[#1F4D3A] bg-[#E8F0E9]' }
                : block.state === 'suggested'
                  ? { label: 'Suggested, not yet confirmed', Icon: Lightbulb, style: 'border-[#D9A441] bg-[#FFF8E7]' }
                  : block.state === 'previewing'
                    ? { label: 'Previewing', Icon: Eye, style: 'border-forest/25 bg-cream' }
                    : { label: 'To be confirmed', Icon: CircleDashed, style: 'border-dashed border-neutral-500 bg-white' };
              const Icon = status.Icon;
              return (
                <button
                  key={block.id}
                  type="button"
                  onClick={() => onOpenTopic?.(block.topicIds[0] ?? '')}
                  className={`flex min-h-16 flex-col justify-center gap-1 border px-2 py-2 text-center text-xs text-[#14352A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14352A] ${status.style}`}
                >
                  <span className="font-medium">{block.label}</span>
                  <span className="inline-flex items-center justify-center gap-1"><Icon className="h-4 w-4" aria-hidden="true" />{status.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
      {!smallScreen && (
        <div
          role="separator"
          aria-label="Resize preview stage"
          aria-orientation="vertical"
          aria-valuemin={28}
          aria-valuemax={60}
          aria-valuenow={Math.round(width)}
          tabIndex={0}
          onPointerDown={(event: ReactPointerEvent<HTMLDivElement>) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            pointerStartX.current = event.clientX;
            pointerStartWidth.current = width;
          }}
          onPointerMove={(event: ReactPointerEvent<HTMLDivElement>) => {
            if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
            const container = stageRef.current?.parentElement;
            if (!container) return;
            const bodyWidth = container.clientWidth;
            const deltaPercent = (pointerStartX.current - event.clientX) / bodyWidth * 100;
            const maximum = Math.min(60, (bodyWidth - 360) / bodyWidth * 100);
            setStageWidthPercent(Math.max(28, Math.min(maximum, pointerStartWidth.current + deltaPercent)));
          }}
          onPointerUp={(event: ReactPointerEvent<HTMLDivElement>) => {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
          }}
          onKeyDown={(event) => {
            if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
            event.preventDefault();
            const change = event.key === 'ArrowLeft' ? 2 : -2;
            setStageWidthPercent(Math.max(28, Math.min(maxWidth, width + change)));
          }}
          onDoubleClick={() => setStageWidthPercent(Math.min(45, maxWidth))}
          className="decide-stage-resize absolute bottom-0 left-0 top-0 z-20 w-[10px] cursor-col-resize touch-none focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#14352A]"
        />
      )}
      <p className="sr-only" aria-live="polite">{announcement}</p>
      {open && <DevFPSCounter />}
      </motion.aside>
    </>
  );
}

export function OptionExample({ option }: { option: ChecklistOption | undefined }) {
  if (!option) return null;
  const preview = option.preview;
  const Example = preview ? previewRegistry[preview.component] : null;
  const effortLabels = ['low', 'medium', 'high'] as const;
  return (
    <section className="min-w-0 space-y-3" aria-label={`Option ${option.id}: ${option.title}`}>
      {preview && Example ? <Example props={preview.props} compact optionId={option.id} /> : (
        <p className="border border-neutral-300 bg-[#f7f5ef] p-3 text-sm text-neutral-800">{option.work}</p>
      )}
      {preview && <p className="text-sm text-neutral-800">{describeOption(preview)}</p>}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-neutral-800">
        <span className="inline-flex items-center gap-2" aria-label={`Effort: ${effortLabels[option.effort - 1]}`}>
          <span className="flex gap-1" aria-hidden="true">{[1, 2, 3].map((dot) => <span key={dot} className={`h-2 w-2 rounded-full ${dot <= option.effort ? 'bg-[#14352A]' : 'border border-neutral-500'}`} />)}</span>
          Effort: {effortLabels[option.effort - 1]}
        </span>
        {option.typicalHours && <span>Typical {option.typicalHours[0]} to {option.typicalHours[1]} hours</span>}
        {!option.typicalHours && <span>No estimate yet. Ask your freelancer.</span>}
        {option.aiDrafted
          ? <span className="border border-[#D9A441] bg-[#FFF8E7] px-2 py-1 font-medium text-[#14352A]">AI-drafted effect</span>
          : option.hoursVerified === false && <span className="border border-[#D9A441] bg-[#FFF8E7] px-2 py-1 font-medium text-[#14352A]">Draft estimate</span>}
      </div>
    </section>
  );
}
