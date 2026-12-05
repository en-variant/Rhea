'use client';

import { useCallback, useEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { CircleDashed, X } from 'lucide-react';
import type { ChecklistOption, ChecklistTopic, OptionId, RegionId } from '@/lib/schemas';
import { describeOption } from '@/lib/preview/describe';
import { useRheaStore } from '@/lib/store';
import { MiniMap } from './MiniMap';
import { previewRegistry } from './registry';
import { CompareView } from './CompareView';
import { RateControl } from './CostPanel';

interface OptionStageProps {
  topic: ChecklistTopic;
  onClose?: () => void;
  onChooseOption?: (option: ChecklistOption) => void;
  onAcceptSuggestion?: () => void;
}

export function OptionStage({ topic, onClose, onChooseOption, onAcceptSuggestion }: OptionStageProps) {
  const stage = useRheaStore((state) => state.stage);
  const suggestedAnswer = useRheaStore((state) => state.answers.find((answer) => answer.topicId === topic.id && answer.status === 'suggested'));
  const suggestedOption = suggestedAnswer
    ? topic.options.find((option) => option.preview
      ? describeOption(option.preview) === suggestedAnswer.value
      : option.title === suggestedAnswer.value)
    : undefined;
  const finishZoom = useRheaStore((state) => state.finishZoom);
  const skipZoom = useRheaStore((state) => state.skipZoom);
  const clear = useRheaStore((state) => state.clear);
  const unpinOption = useRheaStore((state) => state.unpinOption);
  const reducedMotion = useReducedMotion() ?? false;
  const headingRef = useRef<HTMLHeadingElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);
  const region = (topic.region ?? 'none') as RegionId | 'none';

  const closeStage = useCallback(() => {
    clear();
    onClose?.();
  }, [clear, onClose]);

  useEffect(() => {
    if (!stage.activeTopicId) {
      if (wasOpenRef.current) openerRef.current?.focus();
      wasOpenRef.current = false;
      return;
    }
    if (!wasOpenRef.current) {
      openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      wasOpenRef.current = true;
    }
    headingRef.current?.focus();
  }, [stage.activeTopicId]);

  useEffect(() => {
    if (!stage.activeTopicId) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeStage();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [closeStage, stage.activeTopicId]);

  useEffect(() => {
    if (stage.activeTopicId && (region === 'none' || reducedMotion)) finishZoom();
  }, [finishZoom, reducedMotion, region, stage.activeTopicId]);

  if (!stage.activeTopicId || stage.activeTopicId !== topic.id) return null;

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
    <motion.aside
      role="region"
      aria-label="Option stage"
      initial={reducedMotion ? false : { x: '100%', opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 280, damping: 32 }}
      className="relative max-h-[85vh] w-full overflow-y-auto border border-neutral-300 bg-[#fbfaf6] p-4 shadow-sm lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:w-[clamp(420px,45vw,680px)] lg:overflow-y-auto"
      data-stage-mode={stage.mode}
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="mx-auto h-1 w-12 rounded-full bg-neutral-400 lg:hidden" aria-hidden="true" />
        <h2 ref={headingRef} tabIndex={-1} className="font-display text-xl font-semibold text-[#14352A] focus-visible:outline-2 focus-visible:outline-[#14352A]">
          Option stage: {topic.topic}
        </h2>
        <button type="button" onClick={closeStage} aria-label="Close option stage" className="rounded border border-neutral-400 p-2 text-[#14352A] focus-visible:outline-2 focus-visible:outline-[#14352A]">
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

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
      <p className="sr-only" aria-live="polite">{announcement}</p>
    </motion.aside>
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
