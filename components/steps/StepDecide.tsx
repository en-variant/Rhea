'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Coins,
  SkipForward,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { StatusBadge } from '@/components/StatusBadge';
import { EMPTY_STATES, STEP_INTROS, pickCopy } from '@/lib/copy';
import { getQuestion } from '@/lib/engine';
import { mergeRewordedQuestion } from '@/lib/llm/questionRewording';
import type { Answer, Item, Question } from '@/lib/schemas';
import { useRheaStore } from '@/lib/store';
import { verifiedQuote } from './reviewEvidence';
import { EMPTY_STATES } from '@/lib/copy';
import { getQuestion, getTopicsForProject } from '@/lib/engine';
import { getDecisionProgress } from '@/lib/progress';
import type { Answer, ChecklistOption, Item, OptionId, Question } from '@/lib/schemas';
import { useRheaStore } from '@/lib/store';
import { OptionStage } from '@/components/stage/OptionStage';
import { describeOption } from '@/lib/preview/describe';
import { DecideWorkspace } from '@/components/layout/DecideWorkspace';

export function StepDecide() {
  const prefersReduced = useReducedMotion();
  const analysis = useRheaStore((s) => s.analysis);
  const answers = useRheaStore((s) => s.answers);
  const rewordedQuestions = useRheaStore((s) => s.rewordedQuestions);
  const saveAnswer = useRheaStore((s) => s.saveAnswer);
  const clearAnswer = useRheaStore((s) => s.clearAnswer);
  const setRewordedQuestion = useRheaStore((s) => s.setRewordedQuestion);
  const appendBoardLog = useRheaStore((s) => s.appendBoardLog);
  const setCurrentStep = useRheaStore((s) => s.setCurrentStep);
  const stage = useRheaStore((s) => s.stage);
  const stageOpen = useRheaStore((s) => s.ui.stageOpen);
  const stageDismissed = useRheaStore((s) => s.ui.stageDismissed);
  const stageWidthPercent = useRheaStore((s) => s.ui.stageWidthPercent);
  const sessionTopicIds = useRheaStore((s) => s.ui.sessionTopicIds);
  const deferredTopicIds = useRheaStore((s) => s.ui.deferredTopicIds);
  const startDecisionSession = useRheaStore((s) => s.startDecisionSession);
  const deferDecisionTopic = useRheaStore((s) => s.deferDecisionTopic);
  const resolveDeferredDecisionTopic = useRheaStore((s) => s.resolveDeferredDecisionTopic);
  const openDecideStage = useRheaStore((s) => s.openDecideStage);
  const closeDecideStage = useRheaStore((s) => s.closeDecideStage);
  const openStageTopic = useRheaStore((s) => s.openTopic);
  const clearStage = useRheaStore((s) => s.clear);
  const hoverStageOption = useRheaStore((s) => s.hoverOption);
  const pinStageOption = useRheaStore((s) => s.pinOption);
  const stageOpenerRef = useRef<HTMLElement | null>(null);
  const suppressOptionFocusRef = useRef(false);

  const initialTopicIds = useMemo(() => {
    if (!analysis) return [];
    const confirmedTopics = new Set(answers.filter((answer) => answer.status === 'confirmed').map((answer) => answer.topicId));
    return analysis.items
      .filter((item) => item.label !== 'confirmed' && !confirmedTopics.has(item.topicId))
      .map((item) => item.topicId);
  }, [analysis, answers]);
  const openItems = useMemo(() => {
    if (!analysis) return [];
    const topicIds = sessionTopicIds.length ? sessionTopicIds : initialTopicIds;
    return topicIds.flatMap((topicId) => {
      const item = analysis.items.find((candidate) => candidate.topicId === topicId);
      return item ? [item] : [];
    });
  }, [analysis, initialTopicIds, sessionTopicIds]);
  const progress = useMemo(
    () => getDecisionProgress(sessionTopicIds.length ? sessionTopicIds : initialTopicIds, answers, deferredTopicIds),
    [answers, deferredTopicIds, initialTopicIds, sessionTopicIds],
  );
  const doneTopicIds = useMemo(() => new Set(progress.doneTopicIds), [progress.doneTopicIds]);

  const index = useRheaStore((s) => s.questionIndex);
  const setIndex = useRheaStore((s) => s.setQuestionIndex);
  const customDrafts = useRheaStore((s) => s.customDrafts);
  const setCustomDraft = useRheaStore((s) => s.setCustomDraft);
  const revision = useRheaStore((s) => s.revision);

  const safeIndex = Math.min(index, Math.max(0, openItems.length - 1));
  const currentItem: Item | undefined = openItems[safeIndex];
  const questionHeadingRef = useRef<HTMLHeadingElement>(null);
  const sourceQuote = analysis && currentItem ? verifiedQuote(analysis.text, currentItem) : undefined;

  useEffect(() => {
    const heading = questionHeadingRef.current;
    if (!heading) return;
    const frame = requestAnimationFrame(() => {
      // The header wraps on narrow screens; use its actual height, not a fixed guess.
      const header = document.querySelector('header');
      const top = (header?.getBoundingClientRect().bottom ?? 0) + 24;
      heading.focus({ preventScroll: true });
      const bounds = heading.getBoundingClientRect();
      if (bounds.top < top || bounds.bottom > window.innerHeight) {
        // Leave room for priority and topic labels above the heading.
        heading.style.scrollMarginTop = `${top + 64}px`;
        heading.scrollIntoView({ block: 'start', behavior: 'instant' });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [currentItem?.id]);
  const [index, setIndex] = useState(0);
  const [reviewTopicId, setReviewTopicId] = useState<string | null>(null);
  const [customDrafts, setCustomDrafts] = useState<Record<string, string>>({});

  const safeIndex = Math.min(index, Math.max(0, openItems.length - 1));
  const currentItem: Item | undefined = reviewTopicId
    ? analysis?.items.find((item) => item.topicId === reviewTopicId)
    : openItems[safeIndex];

  const baseQuestion: Question | null = useMemo(() => {
    if (!analysis || !currentItem) return null;
    return getQuestion(currentItem, analysis.projectType);
  }, [analysis, currentItem]);

  const cachedQuestion = baseQuestion ? rewordedQuestions[baseQuestion.itemId] : undefined;
  const displayQuestion = baseQuestion;
  const projectType = analysis?.projectType;

  const checklistTopic = currentItem && analysis
    ? getTopicsForProject(analysis.projectType).find((topic) => topic.id === currentItem.topicId)
    : undefined;

  const closeStage = useCallback(() => {
    closeDecideStage();
    const opener = stageOpenerRef.current;
    if (opener && document.activeElement !== opener) {
      suppressOptionFocusRef.current = true;
      opener.focus();
    } else {
      suppressOptionFocusRef.current = false;
    }
  }, [closeDecideStage]);

  useEffect(() => {
    startDecisionSession(initialTopicIds);
  }, [initialTopicIds, startDecisionSession]);

  useEffect(() => {
    if (!currentItem) return;
    openStageTopic(currentItem.topicId);
    if (window.matchMedia('(min-width: 1100px)').matches && !stageDismissed) openDecideStage();
  }, [currentItem, openDecideStage, openStageTopic, stageDismissed]);

  useEffect(() => {
    if (!stageOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      closeStage();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [closeStage, stageOpen]);

  const existingAnswer = currentItem
    ? answers.find((a) => a.topicId === currentItem.topicId)
    : undefined;

  const customDraft = currentItem
    ? customDrafts[currentItem.topicId] ??
      (existingAnswer?.choice === 'custom' ? existingAnswer.value : '')
    : '';

  // Optional AI wording is supplemental; the original question and choices always remain authoritative.
  useEffect(() => {
    if (!baseQuestion || !projectType || cachedQuestion || existingAnswer) return;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2000);

    fetch('/api/questions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projectType, topicId: baseQuestion.topicId }),
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: unknown) => {
        if (controller.signal.aborted) return;
        const reworded = mergeRewordedQuestion(baseQuestion, projectType, data);
        if (reworded) setRewordedQuestion(baseQuestion.itemId, reworded, revision);
      })
      .catch(() => {
        // Silent fallback — engine wording stays active
      })
      .finally(() => {
        clearTimeout(timer);
      });

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [baseQuestion, projectType, cachedQuestion, existingAnswer, revision, setRewordedQuestion]);

  if (!analysis) return null;

  if (openItems.length === 0 || !currentItem || !displayQuestion) {
    return (
      <section className="flex h-full min-h-0 items-center justify-center overflow-y-auto p-4 text-center">
        <div className="paper-card rounded-3xl border border-forest/15 p-8">
          <p className="font-hand text-2xl text-coral mb-2">
            {openItems.length === 0 ? 'All clear!' : 'Question unavailable'}
          </p>
          <p className="font-hand text-2xl text-coralText mb-2">All clear!</p>
          <h2 className="font-display text-3xl font-semibold text-forestDeep mb-3">
            {openItems.length === 0 ? EMPTY_STATES[2] : 'This decision remains unresolved.'}
          </h2>
          {openItems.length > 0 && (
            <button
              type="button"
              onClick={() => safeIndex + 1 < openItems.length ? setIndex(safeIndex + 1) : setCurrentStep(2)}
              className="mr-2 mt-4 rounded-xl border border-forest/20 px-4 py-3 text-sm font-medium text-forestDeep focus-visible:outline-2 focus-visible:outline-forest"
            >
              {safeIndex + 1 < openItems.length ? 'Next question' : 'Back to review'}
            </button>
          )}
          <button
            type="button"
            onClick={() => setCurrentStep(4)}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-forest px-5 py-3 text-sm font-medium text-cream hover:bg-forestDeep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer"
          >
            <span>Open brief &amp; checklist</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </section>
    );
  }

  const confirmedAnswersCount = openItems.filter((item) =>
    answers.some((answer) => answer.itemId === item.id && answer.status === 'confirmed')
  ).length;
  const progressRatio = openItems.length > 0 ? confirmedAnswersCount / openItems.length : 1;

  function goNextOrFinish() {
    if (reviewTopicId) {
      setReviewTopicId(null);
      return;
    }
    const nextIndex = safeIndex + 1;
    if (nextIndex < openItems.length) {
      setIndex(nextIndex);
    } else {
      clearStage();
      setCurrentStep(4);
    }
  }

  function openStageFromOption(opener?: HTMLElement) {
    if (opener) stageOpenerRef.current = opener;
    openDecideStage();
  }

  function openStatusTopic(topicId: string) {
    const topicIndex = openItems.findIndex((item) => item.topicId === topicId);
    if (topicIndex >= 0) {
      setReviewTopicId(null);
      setIndex(topicIndex);
    } else if (analysis?.items.some((item) => item.topicId === topicId)) {
      setReviewTopicId(topicId);
    }
    openStageTopic(topicId);
  }

  function handleSelectOption(optId: OptionId, opener: HTMLElement) {
    stageOpenerRef.current = opener;
    openDecideStage();
    pinStageOption(optId);
  }

  function handleSaveCustom() {
    if (!currentItem || !customDraft.trim()) return;
    const answer: Answer = {
      itemId: currentItem.id,
      topicId: currentItem.topicId,
      choice: 'custom',
      value: customDraft.trim(),
      status: 'confirmed',
      at: new Date().toISOString(),
    };
    saveAnswer(answer);
    resolveDeferredDecisionTopic(currentItem.topicId);
    appendBoardLog({
      topicId: currentItem.topicId,
      from: existingAnswer?.status === 'confirmed' ? 'confirmed' : existingAnswer?.status === 'suggested' || currentItem.label === 'unclear' ? 'half' : 'empty',
      to: 'confirmed',
      source: 'custom',
      at: answer.at,
    });
    goNextOrFinish();
  }

  function handleChooseOption(option: ChecklistOption) {
    if (!currentItem) return;
    const value = option.preview ? describeOption(option.preview) : option.title;
    const answer: Answer = {
      itemId: currentItem.id,
      topicId: currentItem.topicId,
      choice: option.id,
      value,
      status: 'confirmed',
      at: new Date().toISOString(),
    };
    saveAnswer(answer);
    resolveDeferredDecisionTopic(currentItem.topicId);
    appendBoardLog({
      topicId: currentItem.topicId,
      from: existingAnswer?.status === 'confirmed' ? 'confirmed' : existingAnswer?.status === 'suggested' || currentItem.label === 'unclear' ? 'half' : 'empty',
      to: 'confirmed',
      source: 'client',
      at: answer.at,
    });
    goNextOrFinish();
  }

  function handleRecommendForMe() {
    if (!displayQuestion || !currentItem || existingAnswer?.status === 'confirmed') return;
    const recOption = displayQuestion.options.find((o) => o.id === displayQuestion.recommended);
    if (!recOption) return;

    saveAnswer({
      itemId: currentItem.id,
      topicId: currentItem.topicId,
      choice: 'suggested',
      value: recOption.preview ? describeOption(recOption.preview) : recOption.title,
      status: 'suggested',
      at: new Date().toISOString(),
    });
    openStageTopic(currentItem.topicId);
    openDecideStage();
    pinStageOption(recOption.id);
  }

  function handleAcceptSuggestion() {
    if (!currentItem || existingAnswer?.status !== 'suggested') return;
    const acceptedOption = displayQuestion?.options.find((option) =>
      option.id === displayQuestion?.recommended && option.title === existingAnswer.value
    );
    saveAnswer({
      ...existingAnswer,
      choice: acceptedOption?.id ?? 'suggested',
    if (!currentItem || !existingAnswer || !displayQuestion) return;
    const option = displayQuestion.options.find((candidate) => candidate.preview
      ? describeOption(candidate.preview) === existingAnswer.value
      : candidate.title === existingAnswer.value) ?? displayQuestion.options.find((candidate) => candidate.id === displayQuestion.recommended);
    if (!option) return;
    const answer: Answer = {
      ...existingAnswer,
      choice: option.id,
      value: option.preview ? describeOption(option.preview) : option.title,
      status: 'confirmed',
      at: new Date().toISOString(),
    };
    saveAnswer(answer);
    resolveDeferredDecisionTopic(currentItem.topicId);
    appendBoardLog({
      topicId: currentItem.topicId,
      from: 'half',
      to: 'confirmed',
      source: 'accepted-suggestion',
      at: answer.at,
    });
    goNextOrFinish();
  }

  function handleDecideLater() {
    if (!currentItem) return;
    clearAnswer(currentItem.topicId);
    deferDecisionTopic(currentItem.topicId);
    goNextOrFinish();
  }

  return (
    <motion.section
      initial={prefersReduced ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="relative h-full min-h-0 w-full overflow-hidden"
    >
      {/* Header + Three.js Decision Orb */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-hand text-2xl text-coralInk mb-0.5">
            Step 3 — Question {safeIndex + 1} of {openItems.length}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-forestDeep">
            <SplitText text="Clear choices, honest consequences." />
          </h1>
          <p className="text-sm text-forestDeep/85 mt-1">{pickCopy(STEP_INTROS.decide, 0)}</p>
        </div>

        <div className="flex items-center gap-3">
          <ThreeDecisionOrb progress={progressRatio} size={74} />
          <div className="text-right">
            <p className="font-mono text-xs text-forestDeep/80">Confirmed</p>
            <p className="font-display text-xl font-semibold text-forest tabular-nums">
              {confirmedAnswersCount} / {openItems.length}
            </p>
            <p className="text-xs text-forestDeep/80">{openItems.length - confirmedAnswersCount} unresolved</p>
          </div>
        </div>
      </div>

      {/* Numbered progress: state is not communicated by colour alone. */}
      <nav className="mb-6" aria-label="Question progress">
        <div className="flex flex-wrap items-center gap-1.5">
          {openItems.map((item, i) => {
            const ans = answers.find((a) => a.itemId === item.id);
            const isCurrent = i === safeIndex;
            const status = ans?.status ?? 'unanswered';
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setIndex(i)}
                aria-current={isCurrent ? 'step' : undefined}
                title={`${item.topic} (${status})`}
                aria-label={`Jump to question ${i + 1}: ${item.topic}, ${status}`}
                className={`inline-flex min-h-10 min-w-10 items-center justify-center gap-1 rounded-xl border px-2 text-xs font-medium tabular-nums transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer ${
                  isCurrent ? 'border-forest ring-2 ring-forest/40 bg-forest text-cream'
                    : ans?.status === 'confirmed' ? 'bg-forest/15 border-forest/30 text-forestDeep'
                    : ans?.status === 'suggested' ? 'bg-gold/20 border-gold text-forestDeep'
                    : 'bg-cream border-forest/20 text-forestDeep'
                }`}
              >
                {i + 1}
                {ans?.status === 'confirmed' ? <Check className="h-3 w-3" aria-hidden="true" />
                  : ans?.status === 'suggested' ? <span aria-hidden="true">?</span> : null}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-forestDeep/80">Check = confirmed · ? = suggestion pending · number only = unanswered</p>
      </nav>
      <DecideWorkspace stageOpen={stageOpen} stageWidthPercent={stageWidthPercent}>
        <p className="sr-only" aria-live="polite">
          Preview stage {stageOpen ? 'open' : 'closed'}
        </p>
        <div className="decide-question-panel absolute inset-0 min-h-0 overflow-y-auto overscroll-contain">
          <div className="mx-auto w-full max-w-[720px] px-4 py-4 sm:px-6">
            <div className="mb-3" aria-label="Question progress">
              <p className="font-mono text-xs text-forestDeep/75" aria-live="polite">
                Question {safeIndex + 1} of {progress.total}
              </p>
            </div>
            <div className="mb-4 flex flex-wrap items-center gap-1.5" aria-label="Question progress">
              {openItems.map((item, i) => {
                const ans = answers.find((a) => a.topicId === item.topicId);
                const isCurrent = i === safeIndex;
                const isDeferred = deferredTopicIds.includes(item.topicId);
                const isDone = doneTopicIds.has(item.topicId);
                const status = isCurrent ? 'Current' : isDeferred ? 'Deferred' : ans?.status === 'confirmed' ? 'Answered' : 'Not answered';
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setIndex(i)}
                    title={`${status}: ${item.topic}`}
                    aria-label={`Jump to question ${i + 1}, ${item.topic}. ${status}`}
                    className="group flex h-6 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-forest"
                  >
                    <span
                      aria-hidden="true"
                      className={`h-3 rounded-full ${
                        isCurrent ? 'w-7 border-2 border-forest bg-cream' : isDone ? 'w-3 bg-forest' : 'w-3 border border-forest/45 bg-transparent'
                      }`}
                    />
                    <span className="sr-only">{status}</span>
                  </button>
                );
              })}
            </div>

      {/* Active Question Card */}
      <motion.div
        key={displayQuestion.itemId}
        initial={prefersReduced ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="paper-card rounded-3xl border border-forest/15 p-5 sm:p-8"
        className="paper-card rounded-3xl border border-forest/15 p-5 sm:p-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs uppercase tracking-wider text-forestDeep/80">
              {currentItem.topic}
            </span>
            <StatusBadge label={currentItem.label} compact />
          </div>
          <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium text-forestDeep ${
            currentItem.blocksWork ? 'bg-coral/15 border-coral/35' : 'bg-creamSoft border-forest/20'
          }`}>
            {currentItem.priority === 1 ? 'High priority' : currentItem.priority === 2 ? 'Medium priority' : 'Low priority'}
            {currentItem.blocksWork ? ' · Blocks work most' : ''}
          </span>
        </div>

        <h2 ref={questionHeadingRef} tabIndex={-1} className="scroll-mt-40 font-display text-2xl sm:text-3xl font-semibold text-forestDeep leading-snug mb-2 focus-visible:outline-2 focus-visible:outline-forest">
          {displayQuestion.text}
        </h2>

        {cachedQuestion && cachedQuestion.text !== displayQuestion.text && (
          <p className="mb-3 text-sm text-forestDeep break-words">
            <span className="font-medium">AI-assisted wording (optional): </span>
            {cachedQuestion.text}
          </p>
        )}

        <p className="mb-3 rounded-xl bg-creamSoft px-3 py-2 text-xs text-forestDeep break-words">
          {sourceQuote ? <>Original wording: &ldquo;{sourceQuote.text}&rdquo;</> :
            currentItem.label === 'missing' ? 'Not mentioned in the original request.' : 'Original source could not be verified.'}
        </p>
        <p className="font-hand text-xl text-coralInk mb-6">
        <p className="font-hand text-xl text-coralText mb-6">
          Why it matters: {displayQuestion.whyItMatters}
        </p>

        {/* Suggested Banner */}
        {existingAnswer?.status === 'suggested' && (
          <div
            role="status"
            className="mb-6 rounded-2xl border-2 border-gold bg-gold/15 p-4 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-5 h-5 text-forestDeep shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-xs font-mono uppercase tracking-wider font-semibold text-forestDeep">
                  Suggested, not yet confirmed
                </p>
                <p className="text-sm text-forestDeep mt-0.5">{existingAnswer.value}</p>
                <p className="mt-1 text-xs text-forestDeep/80">Only enters the brief if you explicitly accept it.</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleAcceptSuggestion}
                className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-3.5 py-2 text-xs font-medium text-cream hover:bg-forestDeep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Accept</span>
              </button>
              <button
                type="button"
                onClick={() => clearAnswer(currentItem.topicId)}
                className="rounded-xl border border-forest/25 bg-cream px-3.5 py-2 text-xs font-medium text-forestDeep hover:bg-creamSoft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer"
              >
                Dismiss suggestion
              </button>
            </div>
          </div>
        )}

        {existingAnswer?.status === 'confirmed' && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-forest/25 bg-forest/5 p-4">
            <div className="min-w-0">
              <p className="font-mono text-xs font-semibold text-forest">Confirmed answer</p>
              <p className="break-words text-sm text-forestDeep">{existingAnswer.value}</p>
            </div>
            <button
              type="button"
              onClick={() => clearAnswer(currentItem.topicId)}
              className="rounded-xl border border-forest/25 bg-cream px-3.5 py-2 text-xs font-medium text-forestDeep hover:bg-creamSoft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer"
            >
              Clear answer
            </button>
          </div>
        )}

        {/* Two Option Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
          {displayQuestion.options.map((opt) => {
            const isSelected =
              existingAnswer?.status === 'confirmed' && existingAnswer.choice === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => handleSelectOption(opt.id)}
                className={`text-left rounded-2xl border-2 p-5 transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer ${
                onClick={(event) => handleSelectOption(opt.id, event.currentTarget)}
                onMouseEnter={(event) => {
                  openStageFromOption(event.currentTarget);
                  hoverStageOption(opt.id);
                }}
                onMouseLeave={() => hoverStageOption(null)}
                onFocus={(event) => {
                  if (suppressOptionFocusRef.current) {
                    suppressOptionFocusRef.current = false;
                    return;
                  }
                  openStageFromOption(event.currentTarget);
                  hoverStageOption(opt.id);
                }}
                onBlur={() => hoverStageOption(null)}
                aria-pressed={stage.pinned.includes(opt.id)}
                className={`text-left rounded-2xl border-2 p-5 focus-visible:outline-2 focus-visible:outline-forest cursor-pointer ${
                  isSelected
                    ? 'border-forest bg-forest/10 shadow-md'
                    : 'border-forest/15 bg-cream hover:border-forest hover:shadow-sm'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-forest text-cream text-xs font-mono font-semibold">
                    {opt.id}
                  </span>
                  {displayQuestion.recommended === opt.id && (
                    <span className="font-mono text-[11px] text-forest">Common choice</span>
                    <span className="font-mono text-[11px] text-forestDeep">Common choice</span>
                  )}
                </div>

                <p className="font-display text-lg font-semibold text-forestDeep leading-snug mb-4">
                  {opt.title}
                </p>

                <div className="space-y-1.5 text-xs text-forestDeep/90">
                  <div className="flex items-center gap-2 rounded-lg bg-creamSoft/80 px-2.5 py-1.5">
                    <Clock className="w-3.5 h-3.5 text-forest shrink-0" aria-hidden="true" />
                    <span>
                      <strong className="font-medium">Time:</strong> {opt.time}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 rounded-lg bg-creamSoft/80 px-2.5 py-1.5">
                    <Wrench className="w-3.5 h-3.5 text-forest shrink-0" aria-hidden="true" />
                    <span>
                      <strong className="font-medium">Work:</strong> {opt.work}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 rounded-lg bg-creamSoft/80 px-2.5 py-1.5">
                    <Coins className="w-3.5 h-3.5 text-coralInk shrink-0" aria-hidden="true" />
                    <span>
                      <strong className="font-medium">Cost:</strong> {opt.cost}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <p className="text-[11px] font-mono text-forestDeep/80 mb-6">
          Rhea does not quote prices — cost lines are relative indications only, and the final price is agreed with the freelancer.
        </p>

        {/* Custom answer + Recommend + Decide later */}
        <div className="space-y-4 border-t border-forest/15 pt-5">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <label htmlFor="custom-answer" className="sr-only">
              Write your own answer
            </label>
            <input
              id="custom-answer"
              type="text"
              value={customDraft}
              onChange={(e) => setCustomDraft(currentItem.topicId, e.target.value)}
              placeholder="Or type your own answer…"
              className="flex-1 rounded-xl border border-forest/20 bg-cream px-3.5 py-2.5 text-sm text-forestDeep placeholder:text-forestDeep/60 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
            />
            <button
              type="button"
              disabled={!customDraft.trim()}
              onClick={handleSaveCustom}
              className="rounded-xl bg-forest px-4 py-2.5 text-xs font-medium text-cream hover:bg-forestDeep disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer"
            >
              Save custom
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleRecommendForMe}
                disabled={existingAnswer?.status === 'confirmed'}
                className="inline-flex items-center gap-1.5 rounded-xl border border-gold bg-gold/20 px-3.5 py-2 text-xs font-medium text-forestDeep hover:bg-gold/30 transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-forestDeep" aria-hidden="true" />
                <span>Recommend for me</span>
              </button>

              <button
                type="button"
                onClick={handleDecideLater}
                className="inline-flex items-center gap-1.5 rounded-xl border border-forest/20 bg-cream px-3.5 py-2 text-xs font-medium text-forestDeep/85 hover:bg-creamSoft transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer"
              >
                <SkipForward className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{existingAnswer ? 'Continue' : 'Decide later'}</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => (safeIndex > 0 ? setIndex(safeIndex - 1) : setCurrentStep(2))}
                className="inline-flex items-center gap-1 rounded-xl border border-forest/20 bg-cream px-3 py-2 text-xs font-medium text-forestDeep hover:bg-creamSoft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Back</span>
              </button>

              <button
                type="button"
                onClick={() => setCurrentStep(4)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-forestDeep px-4 py-2 text-xs font-medium text-cream hover:bg-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer"
              >
                <span>View brief</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </motion.div>
        </div>
      </div>
      {checklistTopic && (
        <OptionStage
          key={checklistTopic.id}
          topic={checklistTopic}
          onClose={closeStage}
          onOpenTopic={openStatusTopic}
          onChooseOption={handleChooseOption}
            onAcceptSuggestion={handleAcceptSuggestion}
          />
        )}
      </DecideWorkspace>
    </motion.section>
  );
}
