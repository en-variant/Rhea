'use client';

import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { CheckCircle2, CircleDashed, Eye, Lightbulb, X } from 'lucide-react';
import type { ChecklistOption, ChecklistTopic, OptionId, RegionId } from '@/lib/schemas';
import { describeOption } from '@/lib/preview/describe';
import { useRheaStore } from '@/lib/store';
import { deriveSpec } from '@/lib/preview/deriveSpec';
import { MiniMap } from './MiniMap';
import { previewRegistry } from './registry';
import { CompareView } from './CompareView';
import { RateControl } from './CostPanel';

interface OptionStageProps {
  topic: ChecklistTopic;
  onClose?: () => void;
  onOpenTopic?: (topicId: string) => void;
  onChooseOption?: (option: ChecklistOption) => void;
  onAcceptSuggestion?: () => void;
}

export function OptionStage({ topic, onClose, onOpenTopic, onChooseOption, onAcceptSuggestion }: OptionStageProps) {
  const stage = useRheaStore((state) => state.stage);
  const analysis = useRheaStore((state) => state.analysis);
  const answers = useRheaStore((state) => state.answers);
  const ui = useRheaStore((state) => state.ui);
  const openDecideStage = useRheaStore((state) => state.openDecideStage);
  const setStageWidthPercent = useRheaStore((state) => state.setStageWidthPercent);
  const clear = useRheaStore((state) => state.clear);
  const suggestedAnswer = useRheaStore((state) => state.answers.find((answer) => answer.topicId === topic.id && answer.status === 'suggested'));
  const suggestedOption = suggestedAnswer
    ? topic.options.find((option) => option.preview
      ? describeOption(option.preview) === suggestedAnswer.value
      : option.title === suggestedAnswer.value)
    : undefined;
  const finishZoom = useRheaStore((state) => state.finishZoom);
  const skipZoom = useRheaStore((state) => state.skipZoom);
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
  const region = (topic.region ?? 'none') as RegionId | 'none';
  const spec = useMemo(() => analysis ? deriveSpec(analysis, answers) : null, [analysis, answers]);
  const blocks = useMemo(() => spec?.pages.flatMap((page) => page.blocks) ?? [], [spec]);
  const legacyOpen = !ui.sessionTopicIds.length && stage.activeTopicId === topic.id;
  const open = ui.stageOpen || legacyOpen;
  const width = ui.stageWidthPercent;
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
    if (stage.activeTopicId && (region === 'none' || reducedMotion)) finishZoom();
  }, [finishZoom, reducedMotion, region, stage.activeTopicId]);

  const pinned = stage.pinned.filter((id): id is OptionId => id !== null);
  const selected = stage.mode === 'comparing' && pinned.length === 2
    ? pinned
    : stage.hoverOptionId && pinned[0] && stage.hoverOptionId !== pinned[0]
      ? [pinned[0], stage.hoverOptionId]
      : stage.hoverOptionId
        ? [stage.hoverOptionId]
        : pinned.slice(0, 1);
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
      className={`decide-stage-panel absolute z-20 flex min-h-0 flex-col overflow-hidden border-neutral-300 bg-[#fbfaf6] ${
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
          className="mx-auto mt-2 h-7 w-16 shrink-0 rounded-full border border-neutral-400 bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14352A]"
          aria-label={`Expand preview sheet; current height ${snapPercent} percent`}
        >
          <span className="mx-auto block h-1 w-8 rounded-full bg-neutral-500" aria-hidden="true" />
        </button>
      )}
      <header className="sticky top-0 z-10 shrink-0 border-b border-neutral-300 bg-[#fbfaf6] px-4 pb-3 pt-2">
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
                className="rounded-md border border-neutral-400 bg-white px-2 py-1 font-mono text-[11px] text-[#14352A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14352A]"
              >
                {preset}%
              </button>
            ))}
          </div>
          <button type="button" onClick={closeStage} aria-label="Close preview stage" className="rounded-md border border-neutral-400 bg-white p-2 text-[#14352A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14352A]">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="mt-3 flex gap-2" role="tablist" aria-label="Preview panel">
          <button type="button" role="tab" id="preview-tab" aria-selected={tab === 'preview'} aria-controls="preview-panel" onClick={() => setTab('preview')} className={`rounded-full border px-3 py-1.5 text-xs font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14352A] ${tab === 'preview' ? 'border-[#14352A] bg-[#14352A] text-white' : 'border-neutral-400 bg-white text-[#14352A]'}`}>
            Preview
          </button>
          <button type="button" role="tab" id="site-status-tab" aria-selected={tab === 'site'} aria-controls="site-status-panel" onClick={() => setTab('site')} className={`rounded-full border px-3 py-1.5 text-xs font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14352A] ${tab === 'site' ? 'border-[#14352A] bg-[#14352A] text-white' : 'border-neutral-400 bg-white text-[#14352A]'}`}>
            Site so far
          </button>
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
        <div id="preview-panel" role="tabpanel" aria-labelledby="preview-tab" hidden={tab !== 'preview'}>
          {region !== 'none' && <MiniMap region={region} seenZoom={stage.seenZoom} onComplete={finishZoom} />}
          {stage.mode === 'zooming' && region !== 'none' && (
            <button type="button" onClick={skipZoom} className="mt-2 border border-[#1F4D3A] px-3 py-2 text-xs font-medium text-[#14352A] focus-visible:outline-2 focus-visible:outline-[#14352A]">
              Skip intro
            </button>
          )}
          <motion.div
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: stage.mode === 'zooming' ? 0 : 1 }}
            transition={reducedMotion ? { duration: 0 } : { duration: 0.25 }}
            className="mt-4"
          >
            <p className="border-l-2 border-neutral-400 bg-white p-3 text-sm text-neutral-800">{topic.whatIsThis || 'This part of the site will be decided with you.'}</p>
            <div className="mt-3 min-h-36 border border-dashed border-neutral-400 bg-white p-4" aria-label="Option example area">
          {stage.mode === 'comparing' && pinned.length === 2 && topic.options.find((item) => item.id === pinned[0]) && topic.options.find((item) => item.id === pinned[1]) ? (
            <CompareView
              options={[topic.options.find((item) => item.id === pinned[0])!, topic.options.find((item) => item.id === pinned[1])!]}
              onUnpin={unpinOption}
              onChoose={onChooseOption ? (option) => onChooseOption(option) : () => undefined}
            />
          ) : selected.length ? (
            <div className={selected.length > 1 ? 'grid gap-3 sm:grid-cols-2' : 'grid gap-3'}>
              {selected.map((optionId) => {
                const option = topic.options.find((item) => item.id === optionId);
                const isSuggested = suggestedOption?.id === optionId;
                const canChoose = pinned.length === 1 && pinned[0] === optionId && !stage.hoverOptionId;
                return (
                  <div key={optionId} className="min-w-0">
                    {isSuggested && (
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border border-[#D9A441] bg-[#FFF8E7] p-3 text-sm text-[#14352A]">
                        <span>Suggested, not yet confirmed</span>
                        <button type="button" onClick={onAcceptSuggestion} className="border border-[#1F4D3A] bg-[#1F4D3A] px-3 py-2 font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4D3A]">Accept</button>
                      </div>
                    )}
                    <OptionExample option={option} />
                    {canChoose && option && !isSuggested && (
                      <button type="button" onClick={() => onChooseOption?.(option)} className="mt-3 border border-[#1F4D3A] bg-[#1F4D3A] px-3 py-2 text-sm font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4D3A]">Choose this</button>
                    )}
                  </div>
                );
              })}
            </div>
          ) : <p className="text-sm text-neutral-700">Choose an option to preview an example.</p>}
            </div>
          </motion.div>
          <RateControl />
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
                    ? { label: 'Previewing', Icon: Eye, style: 'border-neutral-400 bg-white' }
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
      </motion.aside>
    </>
  );
}

export function OptionExample({ option }: { option: ChecklistOption | undefined }) {
  if (!option) return null;
  const preview = option.preview;
  const Example = preview ? previewRegistry[preview.component] : null;
  const effortLabels = ['low', 'medium', 'high'] as const;
  const [minimum, maximum] = option.typicalHours ?? [0, 0];
  return (
    <section className="min-w-0 space-y-3" aria-label={
      preview ? `Example for Option ${option.id}: ${describeOption(preview)}` : `Example for Option ${option.id}`
    }>
      {preview && Example ? <Example props={preview.props} compact /> : (
        <div className="flex min-h-24 flex-col justify-between border border-neutral-300 bg-[#f7f5ef] p-3 text-sm text-neutral-800">
          <span>Example for Option {option.id}</span>
          <span className="flex items-center gap-1 text-xs"><CircleDashed className="h-3 w-3" aria-hidden="true" /> Example only</span>
        </div>
      )}
      {preview && <p className="text-sm text-neutral-800">{describeOption(preview)}</p>}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-neutral-800">
        <span className="inline-flex items-center gap-2" aria-label={`Effort: ${effortLabels[option.effort - 1] ?? 'not set'}`}>
          <span className="flex gap-1" aria-hidden="true">{[1, 2, 3].map((dot) => <span key={dot} className={`h-2 w-2 rounded-full ${dot <= option.effort ? 'bg-[#14352A]' : 'border border-neutral-500'}`} />)}</span>
          Effort: {effortLabels[option.effort - 1] ?? 'not set'}
        </span>
        {option.typicalHours && <span>Typical {minimum} to {maximum} hours</span>}
        {option.hoursVerified === false && <span className="border border-[#D9A441] bg-[#FFF8E7] px-2 py-1 font-medium text-[#14352A]">Draft estimate</span>}
      </div>
    </section>
  );
}
