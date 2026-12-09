'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { gsap } from 'gsap';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Clock,
  Coins,
  SkipForward,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { StatusBadge } from '@/components/StatusBadge';
import { RightArrowIcon } from '@/components/RightArrowIcon';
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
  const aiQuestions = useRheaStore((s) => s.aiQuestions);
  const aiRequestHash = useRheaStore((s) => s.aiRequestHash);
  const setAiQuestions = useRheaStore((s) => s.setAiQuestions);
  const saveAnswer = useRheaStore((s) => s.saveAnswer);
  const clearAnswer = useRheaStore((s) => s.clearAnswer);
  const setRewordedQuestion = useRheaStore((s) => s.setRewordedQuestion);
  const revision = useRheaStore((s) => s.revision);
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
  const previewDecideOption = useRheaStore((s) => s.previewDecideOption);
  const lockDecideOption = useRheaStore((s) => s.lockDecideOption);
  const toggleDecideOptionLock = useRheaStore((s) => s.toggleDecideOptionLock);
  const compareDecideOptions = useRheaStore((s) => s.compareDecideOptions);
  const stageOpenerRef = useRef<HTMLElement | null>(null);
  const decideSectionRef = useRef<HTMLElement | null>(null);
  const previousIndexRef = useRef(0);

  const initialTopicIds = useMemo(() => {
    if (!analysis) return [];
    const confirmedTopics = new Set(answers.filter((answer) => answer.status === 'confirmed').map((answer) => answer.topicId));
    return [...analysis.items
      .filter((item) => item.label !== 'confirmed' && !confirmedTopics.has(item.topicId))
      .map((item) => item.topicId), ...aiQuestions
      .filter((question) => !confirmedTopics.has(question.topicId))
      .map((question) => question.topicId)];
  }, [analysis, answers, aiQuestions]);
  const openItems = useMemo(() => {
    if (!analysis) return [];
    const topicIds = sessionTopicIds.length ? sessionTopicIds : initialTopicIds;
    return topicIds.flatMap((topicId) => {
      const item = analysis.items.find((candidate) => candidate.topicId === topicId);
      if (item) return [item];
      const aiQuestion = aiQuestions.find((question) => question.topicId === topicId);
      return aiQuestion ? [{
        id: aiQuestion.itemId, topicId: aiQuestion.topicId,
        topic: aiQuestion.topicId.replace(/^ai-/, '').replace(/-/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()),
        label: 'missing' as const, reason: aiQuestion.whyItMatters, priority: 2 as const, blocksWork: false,
      }] : [];
    });
  }, [analysis, aiQuestions, initialTopicIds, sessionTopicIds]);
  const progress = useMemo(
    () => getDecisionProgress(sessionTopicIds.length ? sessionTopicIds : initialTopicIds, answers, deferredTopicIds),
    [answers, deferredTopicIds, initialTopicIds, sessionTopicIds],
  );
  const doneTopicIds = useMemo(() => new Set(progress.doneTopicIds), [progress.doneTopicIds]);

  const [index, setIndex] = useState(0);
  const [reviewTopicId, setReviewTopicId] = useState<string | null>(null);
  const [customDrafts, setCustomDrafts] = useState<Record<string, string>>({});

  const safeIndex = Math.min(index, Math.max(0, openItems.length - 1));
  const currentItem: Item | undefined = reviewTopicId
    ? analysis?.items.find((item) => item.topicId === reviewTopicId)
    : openItems[safeIndex];

  const baseQuestion: Question | null = useMemo(() => {
    if (!analysis || !currentItem) return null;
    return getQuestion(currentItem, analysis.projectType) ?? aiQuestions.find((question) => question.itemId === currentItem.id) ?? null;
  }, [analysis, aiQuestions, currentItem]);

  const displayQuestion: Question | null = baseQuestion
    ? rewordedQuestions[baseQuestion.itemId] ?? baseQuestion
    : null;

  const checklistTopic = currentItem && analysis
    ? getTopicsForProject(analysis.projectType).find((topic) => topic.id === currentItem.topicId) ?? (() => {
      const question = aiQuestions.find((entry) => entry.topicId === currentItem.topicId);
      if (!question) return undefined;
      const kind = question.options.some((option) => option.preview) ? 'visual' : question.options.some((option) => option.process) ? 'process' : 'tradeoff';
      return {
        id: question.topicId, topic: currentItem.topic, whatIsThis: question.whyItMatters,
        region: 'none' as const, priority: 2 as const, patterns: [], negations: [],
        question: question.text, whyItMatters: question.whyItMatters, options: question.options,
        kind, recommended: question.recommended ?? 'A', verified: false,
      };
    })()
    : undefined;

  const closeStage = useCallback(() => {
    closeDecideStage();
    const opener = stageOpenerRef.current;
    if (opener?.isConnected && document.activeElement !== opener) opener.focus();
  }, [closeDecideStage]);

  useEffect(() => {
    startDecisionSession(initialTopicIds);
  }, [initialTopicIds, startDecisionSession]);

  const aiGenerationHash = useMemo(() => {
    const value = `${analysis?.projectType ?? ''}:${analysis?.text ?? ''}`;
    let hash = 2166136261;
    for (let index = 0; index < value.length; index += 1) hash = Math.imul(hash ^ value.charCodeAt(index), 16777619);
    return `rhea-${(hash >>> 0).toString(16)}`;
  }, [analysis?.projectType, analysis?.text]);

  useEffect(() => {
    if (!analysis || aiRequestHash === aiGenerationHash) return;
    const controller = new AbortController();
    fetch('/api/ai/questions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: analysis.text,
        projectType: analysis.projectType,
        requestHash: aiGenerationHash,
        existingTopics: getTopicsForProject(analysis.projectType).map(({ id, topic, question }) => ({ id, topic, question })),
      }),
      signal: controller.signal,
    }).then((response) => response.ok ? response.json() : null)
      .then((data: { questions?: Question[] } | null) => {
        if (data) setAiQuestions(data.questions ?? [], aiGenerationHash, revision);
      }).catch(() => {});
    return () => controller.abort();
  }, [aiGenerationHash, aiRequestHash, analysis, revision, setAiQuestions]);

  const currentTopicId = currentItem?.topicId;
  useEffect(() => {
    if (!currentTopicId) return;
    openStageTopic(currentTopicId);
    stageOpenerRef.current = null;
  }, [currentTopicId, openStageTopic]);

  useEffect(() => {
    if (currentTopicId && window.matchMedia('(min-width: 1100px)').matches && !stageDismissed) {
      openDecideStage();
    }
  }, [currentTopicId, openDecideStage, stageDismissed]);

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

  useEffect(() => {
    const root = decideSectionRef.current;
    if (!root || prefersReduced) return;
    const direction = safeIndex >= previousIndexRef.current ? 1 : -1;
    previousIndexRef.current = safeIndex;

    const context = gsap.context(() => {
      gsap.fromTo(
        root.querySelector('[data-decision-question]'),
        { x: 60 * direction, opacity: 0 },
        { x: 0, opacity: 1, duration: 0.5, ease: 'power3.out' },
      );
      gsap.fromTo(
        root.querySelectorAll('[data-decision-dot]'),
        { scale: 0.4, opacity: 0 },
        { scale: 1, opacity: 1, duration: 0.5, stagger: 0.05, ease: 'back.out(1.7)' },
      );
    }, root);

    return () => context.revert();
  }, [safeIndex, prefersReduced]);

  useEffect(() => {
    const root = decideSectionRef.current;
    if (!root || prefersReduced) return;
    const context = gsap.context(() => {
      root.querySelectorAll<HTMLElement>('[data-option-card][aria-pressed="true"]').forEach((card) => {
        const border = card.querySelector<HTMLElement>('[data-option-border]');
        const check = card.querySelector<HTMLElement>('[data-option-check]');
        if (border) gsap.fromTo(border, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)', duration: 0.5, ease: 'power2.out' });
        if (check) gsap.fromTo(check, { scale: 0 }, { scale: 1, duration: 0.4, ease: 'back.out(1.7)' });
      });
    }, root);
    return () => context.revert();
  }, [stage.pinned, prefersReduced]);

  const existingAnswer = currentItem
    ? answers.find((a) => a.topicId === currentItem.topicId)
    : undefined;

  const customDraft = currentItem
    ? customDrafts[currentItem.topicId] ??
      (existingAnswer?.choice === 'custom' ? existingAnswer.value : '')
    : '';

  // Non-blocking optional Claude rewording (uses engine wording immediately; swaps within 2s if available)
  useEffect(() => {
    if (!baseQuestion || baseQuestion.origin === 'ai' || rewordedQuestions[baseQuestion.itemId]) return;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2000);

    fetch('/api/questions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projectType: analysis?.projectType, topicId: baseQuestion.topicId }),
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { text?: string; source?: string } | null) => {
        if (data?.text && data.source === 'claude') {
          setRewordedQuestion(baseQuestion.itemId, { ...baseQuestion, text: data.text }, revision);
        }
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
  }, [analysis?.projectType, baseQuestion, rewordedQuestions, revision, setRewordedQuestion]);

  if (!analysis) return null;

  if (openItems.length === 0 || !currentItem || !displayQuestion) {
    return (
      <section className="flex h-full min-h-0 items-center justify-center overflow-y-auto p-4 text-center">
        <div className="paper-card rounded-3xl border border-forest/15 p-8">
          <p className="font-hand text-2xl text-coralText mb-2">All clear!</p>
          <h2 className="font-display text-3xl font-semibold text-forestDeep mb-3">
            {EMPTY_STATES[2]}
          </h2>
          <button
            type="button"
            onClick={() => setCurrentStep(4)}
            data-magnetic
            data-focus-style="ink"
            className="rhea-right-arrow-target mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-forest px-5 py-3 text-sm font-medium text-cream hover:bg-forestDeep cursor-pointer"
          >
            <span>Open brief &amp; checklist</span>
            <RightArrowIcon />
          </button>
        </div>
      </section>
    );
  }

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

  function previewOptionFromCard(optionId: OptionId, opener: HTMLElement) {
    if (previewDecideOption(optionId)) stageOpenerRef.current = opener;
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
    toggleDecideOptionLock(optId);
    if (!prefersReduced) {
      const border = opener.querySelector<HTMLElement>('[data-option-border]');
      const check = opener.querySelector<HTMLElement>('[data-option-check]');
      if (border) gsap.fromTo(border, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)', duration: 0.5, ease: 'power2.out' });
      if (check) gsap.fromTo(check, { scale: 0 }, { scale: 1, duration: 0.4, ease: 'back.out(1.7)' });
    }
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
    if (!displayQuestion || !currentItem) return;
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
    lockDecideOption(recOption.id);
  }

  function handleAcceptSuggestion() {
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
      ref={(section) => {
        decideSectionRef.current = section;
      }}
      initial={prefersReduced ? false : { opacity: 0, clipPath: 'inset(100% 0 0 0)' }}
      animate={{ opacity: 1, clipPath: 'inset(0 0 0 0)' }}
      transition={{ duration: 0.5, ease: [0.33, 1, 0.68, 1] }}
      className="relative h-full min-h-0 w-full overflow-hidden"
    >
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
                    data-decision-dot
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
        data-decision-question
        key={displayQuestion.itemId}
        initial={prefersReduced ? false : { opacity: 0, x: 60 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5, ease: [0.33, 1, 0.68, 1] }}
        className="paper-card rounded-3xl border border-forest/15 p-5 sm:p-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs uppercase tracking-wider text-forestDeep/70">
              {currentItem.topic}
            </span>
            <StatusBadge label={currentItem.label} compact />
          </div>
          {currentItem.blocksWork && (
            <span className="rounded-full bg-coral/15 border border-coral/35 px-2.5 py-0.5 text-[11px] font-medium text-forestDeep">
              Blocks work most
            </span>
          )}
        </div>

        <h2 className="font-display text-2xl sm:text-3xl font-semibold text-forestDeep leading-snug mb-2">
          {displayQuestion.text}
        </h2>

        <p className="font-hand text-xl text-coralText mb-6">
          Why it matters: {displayQuestion.whyItMatters}
        </p>
        {displayQuestion.basis && (
          <blockquote className="mb-6 rounded-xl border-l-4 border-gold bg-gold/10 px-4 py-3 text-sm text-forestDeep">
            From your request: “{displayQuestion.basis.quote}”
          </blockquote>
        )}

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
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleAcceptSuggestion}
                className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-3.5 py-2 text-xs font-medium text-cream hover:bg-forestDeep cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Accept</span>
              </button>
              <button
                type="button"
                onClick={() => clearAnswer(currentItem.topicId)}
                className="rounded-xl border border-forest/25 bg-cream px-3.5 py-2 text-xs font-medium text-forestDeep hover:bg-creamSoft cursor-pointer"
              >
                Change
              </button>
            </div>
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
                data-option-card
                onClick={(event) => handleSelectOption(opt.id, event.currentTarget)}
                onMouseEnter={(event) => previewOptionFromCard(opt.id, event.currentTarget)}
                onFocus={(event) => previewOptionFromCard(opt.id, event.currentTarget)}
                aria-pressed={stage.pinned.includes(opt.id)}
                className={`relative overflow-hidden text-left rounded-2xl border-2 p-5 focus-visible:outline-2 focus-visible:outline-forest cursor-pointer ${
                  isSelected
                    ? 'border-forest bg-forest/10 shadow-md'
                    : 'border-forest/15 bg-cream hover:border-forest hover:shadow-sm'
                }`}
              >
                <span
                  aria-hidden="true"
                  data-option-border
                  className="pointer-events-none absolute inset-0 rounded-2xl border-2 border-forest"
                  style={{ clipPath: 'inset(0 100% 0 0)' }}
                />
                {(isSelected || stage.pinned.includes(opt.id)) && (
                  <span data-option-check className="absolute right-3 top-3 flex h-6 w-6 items-center justify-center rounded-full bg-forest text-cream">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                )}
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-forest text-cream text-xs font-mono font-semibold">
                    {opt.id}
                  </span>
                  {displayQuestion.recommended === opt.id && (
                    <span className="font-mono text-[11px] text-forestDeep">Common choice</span>
                  )}
                </div>

                <p className="font-display text-lg font-semibold text-forestDeep leading-snug mb-4">
                  {opt.title}
                </p>

                <div className="space-y-1.5 text-xs text-forestDeep/85">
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
                    <Coins className="w-3.5 h-3.5 text-coral shrink-0" aria-hidden="true" />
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
              onChange={(e) => {
                const value = e.target.value;
                setCustomDrafts((prev) => ({
                  ...prev,
                  [currentItem.topicId]: value,
                }));
              }}
              placeholder="Or type your own answer…"
              className="flex-1 rounded-xl border border-forest/20 bg-cream px-3.5 py-2.5 text-sm text-forestDeep placeholder:text-forestDeep/45 focus:border-forest focus:outline-none"
            />
            <button
              type="button"
              disabled={!customDraft.trim()}
              onClick={handleSaveCustom}
              className="rounded-xl bg-forest px-4 py-2.5 text-xs font-medium text-cream hover:bg-forestDeep disabled:opacity-45 cursor-pointer"
            >
              Save custom
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {displayQuestion.recommended && <button
                type="button"
                onClick={handleRecommendForMe}
                className="inline-flex items-center gap-1.5 rounded-xl border border-gold bg-gold/20 px-3.5 py-2 text-xs font-medium text-forestDeep hover:bg-gold/30 transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-forestDeep" aria-hidden="true" />
                <span>Recommend for me</span>
              </button>}

              <button
                type="button"
                onClick={handleDecideLater}
                className="inline-flex items-center gap-1.5 rounded-xl border border-forest/20 bg-cream px-3.5 py-2 text-xs font-medium text-forestDeep/80 hover:bg-creamSoft transition-colors cursor-pointer"
              >
                <SkipForward className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Decide later</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => (safeIndex > 0 ? setIndex(safeIndex - 1) : setCurrentStep(2))}
                className="inline-flex items-center gap-1 rounded-xl border border-forest/20 bg-cream px-3 py-2 text-xs font-medium text-forestDeep hover:bg-creamSoft cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Back</span>
              </button>

              <button
                type="button"
                onClick={() => setCurrentStep(4)}
                data-magnetic
                data-focus-style="ink"
                className="rhea-right-arrow-target inline-flex items-center justify-center gap-2 rounded-xl bg-forestDeep px-5 py-2 text-xs font-medium text-cream hover:bg-forest cursor-pointer"
              >
                <span>View brief</span>
                <RightArrowIcon />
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
          onCompare={displayQuestion.options.length === 2 ? () => compareDecideOptions(displayQuestion.options[0].id, displayQuestion.options[1].id) : undefined}
            onAcceptSuggestion={handleAcceptSuggestion}
          />
        )}
      </DecideWorkspace>
    </motion.section>
  );
}
