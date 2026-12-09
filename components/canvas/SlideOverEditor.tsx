'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, X } from 'lucide-react';
import { RightArrowIcon } from '@/components/RightArrowIcon';
import { getQuestion } from '@/lib/engine';
import type { Answer, OptionId } from '@/lib/schemas';
import { useRheaStore } from '@/lib/store';

interface SlideOverEditorProps {
  onAnnounce: (message: string) => void;
  onPulse: (topicId: string) => void;
}

export function SlideOverEditor({ onAnnounce, onPulse }: SlideOverEditorProps) {
  const prefersReduced = useReducedMotion();
  const analysis = useRheaStore((state) => state.analysis);
  const answers = useRheaStore((state) => state.answers);
  const rewordedQuestions = useRheaStore((state) => state.rewordedQuestions);
  const activeTopicId = useRheaStore((state) => state.activeTopicId);
  const setActiveTopicId = useRheaStore((state) => state.setActiveTopicId);
  const setPreviewOption = useRheaStore((state) => state.setPreviewOption);
  const clearPreviewOption = useRheaStore((state) => state.clearPreviewOption);
  const saveAnswer = useRheaStore((state) => state.saveAnswer);
  const clearAnswer = useRheaStore((state) => state.clearAnswer);
  const appendBoardLog = useRheaStore((state) => state.appendBoardLog);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const openItems = useMemo(() => {
    if (!analysis) return [];
    const confirmedTopics = new Set(
      answers.filter((answer) => answer.status === 'confirmed').map((answer) => answer.topicId)
    );
    return analysis.items.filter((item) => item.label !== 'confirmed' && !confirmedTopics.has(item.topicId));
  }, [analysis, answers]);

  const item = useMemo(
    () => analysis?.items.find((candidate) => candidate.topicId === activeTopicId) ?? null,
    [analysis, activeTopicId]
  );

  const question = useMemo(() => {
    if (!analysis || !item) return null;
    const base = getQuestion(item, analysis.projectType);
    if (!base) return null;
    return rewordedQuestions[base.itemId] ?? base;
  }, [analysis, item, rewordedQuestions]);

  const existingAnswer = answers.find((answer) => answer.topicId === activeTopicId);
  const currentIndex = openItems.findIndex((candidate) => candidate.topicId === activeTopicId);

  useEffect(() => {
    if (!activeTopicId) return;
    headingRef.current?.focus();
  }, [activeTopicId]);

  useEffect(() => {
    if (!activeTopicId) return;
    function handleEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      closeAndRestoreFocus();
    }
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  });

  if (!analysis || !item || !question) return null;

  function closeAndRestoreFocus() {
    const topicId = activeTopicId;
    clearPreviewOption(topicId ?? undefined);
    setActiveTopicId(null);
    window.requestAnimationFrame(() => {
      if (!topicId) return;
      const block = Array.from(document.querySelectorAll<HTMLElement>(`[data-topic~="${topicId}"]`))[0];
      block?.querySelector<HTMLElement>('button')?.focus();
    });
  }

  function moveTo(index: number) {
    if (index < 0 || index >= openItems.length) return;
    setActiveTopicId(openItems[index].topicId);
  }

  function nextAfter(index: number) {
    if (index >= 0 && index + 1 < openItems.length) {
      setActiveTopicId(openItems[index + 1].topicId);
    } else {
      setActiveTopicId(null);
    }
  }

  function appendDecision(source: 'client' | 'custom' | 'accepted-suggestion', from: 'confirmed' | 'half' | 'empty') {
    if (!item) return;
    appendBoardLog({
      topicId: item.topicId,
      from,
      to: 'confirmed',
      source,
      at: new Date().toISOString(),
    });
  }

  function confirmOption(optionId: OptionId) {
    if (!item || !question) return;
    const option = question.options.find((candidate) => candidate.id === optionId);
    if (!option) return;
    const answer: Answer = {
      itemId: item.id,
      topicId: item.topicId,
      choice: optionId,
      value: option.title,
      status: 'confirmed',
      at: new Date().toISOString(),
    };
    saveAnswer(answer);
    appendDecision('client', existingAnswer?.status === 'suggested' ? 'half' : item.label === 'missing' ? 'empty' : 'half');
    clearPreviewOption(item.topicId);
    onPulse(item.topicId);
    onAnnounce(`${item.topic}: decided`);
    window.setTimeout(() => nextAfter(currentIndex), 600);
  }

  function acceptSuggestion() {
    if (!item || !existingAnswer) return;
    const answer: Answer = { ...existingAnswer, status: 'confirmed', at: new Date().toISOString() };
    saveAnswer(answer);
    appendDecision('accepted-suggestion', 'half');
    clearPreviewOption(item.topicId);
    onPulse(item.topicId);
    onAnnounce(`${item.topic}: decided`);
    window.setTimeout(() => nextAfter(currentIndex), 600);
  }

  function recommendSuggestion() {
    if (!item || !question) return;
    const option = question.options.find((candidate) => candidate.id === question.recommended);
    if (!option) return;
    saveAnswer({
      itemId: item.id,
      topicId: item.topicId,
      choice: 'suggested',
      value: option.title,
      status: 'suggested',
      at: new Date().toISOString(),
    });
    onAnnounce(`${item.topic}: suggested, not yet confirmed`);
  }

  function saveCustom(value: string) {
    if (!item || !value.trim()) return;
    saveAnswer({
      itemId: item.id,
      topicId: item.topicId,
      choice: 'custom',
      value: value.trim(),
      status: 'confirmed',
      at: new Date().toISOString(),
    });
    appendDecision('custom', item.label === 'missing' ? 'empty' : 'half');
    clearPreviewOption(item.topicId);
    onPulse(item.topicId);
    onAnnounce(`${item.topic}: decided`);
    window.setTimeout(() => nextAfter(currentIndex), 600);
  }

  function decideLater() {
    if (!item) return;
    clearAnswer(item.topicId);
    clearPreviewOption(item.topicId);
    onAnnounce(`${item.topic}: decide later`);
    window.setTimeout(() => nextAfter(currentIndex), 250);
  }

  const quote = item.quote;
  const statusText = existingAnswer?.status === 'suggested'
    ? 'Suggested, not yet confirmed'
    : item.label === 'unclear'
      ? 'Unclear'
      : item.label === 'missing'
        ? 'To be confirmed'
        : 'Confirmed';

  return (
    <motion.aside
      role="region"
      aria-label={`Editor for ${item.topic}`}
      initial={prefersReduced ? false : { x: '100%' }}
      animate={{ x: 0 }}
      exit={prefersReduced ? undefined : { x: '100%' }}
      transition={prefersReduced ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 38 }}
      className="canvas-editor fixed bottom-0 right-0 top-0 z-[90] flex w-full flex-col border-l border-neutral-300 bg-white text-neutral-950 shadow-2xl"
    >
      <div className="flex items-start justify-between border-b border-neutral-300 px-5 py-4">
        <div>
          <p className="font-mono text-[10px] uppercase text-neutral-600">Decision editor</p>
          <h2 ref={headingRef} tabIndex={-1} className="mt-1 font-display text-xl font-semibold outline-none">{item.topic}</h2>
          <span className="mt-2 inline-block border border-neutral-400 px-2 py-1 text-xs">{statusText}</span>
        </div>
        <button type="button" onClick={closeAndRestoreFocus} aria-label="Close editor" className="border border-neutral-300 p-2"><X className="h-4 w-4" /></button>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-5">
        <section className="mb-5">
          <h3 className="mb-2 text-xs font-semibold uppercase text-neutral-600">Your words</h3>
          {quote ? (
            <p className="text-sm leading-7 text-neutral-950">
              {analysis.text.slice(0, quote.start)}
              <mark className="bg-neutral-200 px-1 underline decoration-neutral-700 decoration-wavy underline-offset-4">{analysis.text.slice(quote.start, quote.end)}</mark>
              {analysis.text.slice(quote.end)}
            </p>
          ) : (
            <p className="border border-dashed border-[#B8432F] bg-[#FFF8F5] px-3 py-2 text-sm text-[#B8432F]">Not mentioned</p>
          )}
        </section>

        <section className="mb-5">
          <h3 className="text-base font-semibold">{question.text}</h3>
          <p className="mt-1 text-sm text-neutral-600">{question.whyItMatters}</p>
        </section>

        {existingAnswer?.status === 'suggested' && (
          <button type="button" onClick={acceptSuggestion} className="mb-4 w-full border border-[#1F4D3A] bg-[#EEF4EF] px-3 py-2 text-sm font-semibold">Accept suggestion</button>
        )}

        <div className="grid gap-3">
          {question.options.map((option) => (
            <button
              key={option.id}
              type="button"
              onMouseEnter={() => setPreviewOption(item.topicId, option.id)}
              onMouseLeave={() => clearPreviewOption(item.topicId)}
              onFocus={() => setPreviewOption(item.topicId, option.id)}
              onBlur={() => clearPreviewOption(item.topicId)}
              onClick={() => confirmOption(option.id)}
              className="border border-neutral-400 bg-white p-4 text-left hover:border-neutral-950 focus-visible:outline-2 focus-visible:outline-neutral-950"
            >
              <span className="mb-3 flex items-center justify-between"><strong>Option {option.id}</strong><span className="text-[10px] text-neutral-600">Preview</span></span>
              <span className="block text-sm font-semibold">{option.title}</span>
              <span className="mt-3 block text-xs text-neutral-600">Time: {option.time}</span>
              <span className="block text-xs text-neutral-600">Work: {option.work}</span>
              <span className="block text-xs text-neutral-600">Cost: {option.cost}</span>
            </button>
          ))}
        </div>

        <CustomAnswer onSave={saveCustom} />

        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={recommendSuggestion} className="border border-[#D9A441] bg-[#FFF8E7] px-3 py-2 text-sm">Recommend for me</button>
          <button type="button" onClick={decideLater} className="border border-neutral-400 px-3 py-2 text-sm">Decide later</button>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-neutral-300 px-5 py-3">
        <button type="button" disabled={currentIndex <= 0} onClick={() => moveTo(currentIndex - 1)} className="flex items-center gap-1 border border-neutral-300 px-3 py-2 text-xs disabled:opacity-40"><ArrowLeft className="h-3.5 w-3.5" />Previous</button>
        <span className="font-mono text-[10px] text-neutral-600">{currentIndex >= 0 ? `${currentIndex + 1} of ${openItems.length}` : 'Decision complete'}</span>
        <button type="button" disabled={currentIndex < 0 || currentIndex >= openItems.length - 1} onClick={() => moveTo(currentIndex + 1)} className="rhea-right-arrow-target flex items-center justify-center gap-2 border border-neutral-300 px-4 py-2 text-xs disabled:opacity-40"><span>Next</span><RightArrowIcon /></button>
      </div>
    </motion.aside>
  );
}

function CustomAnswer({ onSave }: { onSave: (value: string) => void }) {
  const [value, setValue] = useState('');
  return (
    <div className="mt-4 flex gap-2 border-t border-neutral-300 pt-4">
      <label htmlFor="canvas-custom-answer" className="sr-only">Custom answer</label>
      <input id="canvas-custom-answer" value={value} onChange={(event) => setValue(event.target.value)} placeholder="Or type your own answer" className="min-w-0 flex-1 border border-neutral-400 px-3 py-2 text-sm" />
      <button type="button" disabled={!value.trim()} onClick={() => onSave(value)} className="border border-neutral-950 bg-neutral-950 px-3 py-2 text-xs text-white disabled:opacity-40">Save</button>
    </div>
  );
}
