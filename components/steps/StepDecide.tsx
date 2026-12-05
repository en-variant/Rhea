'use client';

import { useEffect, useMemo, useState } from 'react';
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
import { SplitText } from '@/components/anim/SplitText';
import { ThreeDecisionOrb } from '@/components/anim/ThreeDecisionOrb';
import { YourSiteSoFar } from '@/components/stage/YourSiteSoFar';
import { StatusBadge } from '@/components/StatusBadge';
import { EMPTY_STATES, STEP_INTROS, pickCopy } from '@/lib/copy';
import { getQuestion, getTopicsForProject } from '@/lib/engine';
import type { Answer, ChecklistOption, Item, OptionId, Question } from '@/lib/schemas';
import { useRheaStore } from '@/lib/store';
import { OptionStage } from '@/components/stage/OptionStage';
import { describeOption } from '@/lib/preview/describe';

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
  const openStageTopic = useRheaStore((s) => s.openTopic);
  const clearStage = useRheaStore((s) => s.clear);
  const hoverStageOption = useRheaStore((s) => s.hoverOption);
  const pinStageOption = useRheaStore((s) => s.pinOption);

  const openItems = useMemo(() => {
    if (!analysis) return [];
    const confirmedTopics = new Set(answers.filter((answer) => answer.status === 'confirmed').map((answer) => answer.topicId));
    return analysis.items.filter((item) => item.label !== 'confirmed' && !confirmedTopics.has(item.topicId));
  }, [analysis, answers]);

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

  const displayQuestion: Question | null = baseQuestion
    ? rewordedQuestions[baseQuestion.itemId] ?? baseQuestion
    : null;

  const checklistTopic = currentItem && analysis
    ? getTopicsForProject(analysis.projectType).find((topic) => topic.id === currentItem.topicId)
    : undefined;

  useEffect(() => {
    if (currentItem) openStageTopic(currentItem.topicId);
  }, [currentItem, openStageTopic]);

  const existingAnswer = currentItem
    ? answers.find((a) => a.topicId === currentItem.topicId)
    : undefined;

  const customDraft = currentItem
    ? customDrafts[currentItem.topicId] ??
      (existingAnswer?.choice === 'custom' ? existingAnswer.value : '')
    : '';

  // Non-blocking optional Claude rewording (uses engine wording immediately; swaps within 2s if available)
  useEffect(() => {
    if (!baseQuestion || rewordedQuestions[baseQuestion.itemId]) return;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2000);

    fetch('/api/questions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: baseQuestion }),
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { question?: Question; source?: string } | null) => {
        if (data?.question && data.source === 'claude') {
          setRewordedQuestion(baseQuestion.itemId, data.question);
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
  }, [baseQuestion, rewordedQuestions, setRewordedQuestion]);

  if (!analysis) return null;

  if (openItems.length === 0 || !currentItem || !displayQuestion) {
    return (
      <section className="mx-auto w-full max-w-3xl px-4 py-12 text-center">
        <div className="paper-card rounded-3xl border border-forest/15 p-8">
          <p className="font-hand text-2xl text-coralText mb-2">All clear!</p>
          <h2 className="font-display text-3xl font-semibold text-forestDeep mb-3">
            {EMPTY_STATES[2]}
          </h2>
          <button
            type="button"
            onClick={() => setCurrentStep(4)}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-forest px-5 py-3 text-sm font-medium text-cream hover:bg-forestDeep cursor-pointer"
          >
            <span>Open brief &amp; checklist</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </section>
    );
  }

  const confirmedAnswersCount = answers.filter((a) => a.status === 'confirmed').length;
  const progressRatio = openItems.length > 0 ? confirmedAnswersCount / openItems.length : 1;

  function goNextOrFinish(topicClosed = false) {
    if (reviewTopicId) {
      setReviewTopicId(null);
      if (topicClosed && openItems.length === 0) {
        clearStage();
        setCurrentStep(4);
      } else if (!topicClosed) {
        setIndex(0);
      }
      return;
    }
    const nextIndex = topicClosed ? safeIndex : safeIndex + 1;
    const nextTopicExists = topicClosed ? safeIndex < openItems.length - 1 : nextIndex < openItems.length;
    if (nextTopicExists) {
      setIndex(nextIndex);
    } else {
      clearStage();
      setCurrentStep(4);
    }
  }

  function handleSelectOption(optId: OptionId) {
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
    appendBoardLog({
      topicId: currentItem.topicId,
      from: existingAnswer?.status === 'confirmed' ? 'confirmed' : existingAnswer?.status === 'suggested' || currentItem.label === 'unclear' ? 'half' : 'empty',
      to: 'confirmed',
      source: 'custom',
      at: answer.at,
    });
    goNextOrFinish(true);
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
    appendBoardLog({
      topicId: currentItem.topicId,
      from: existingAnswer?.status === 'confirmed' ? 'confirmed' : existingAnswer?.status === 'suggested' || currentItem.label === 'unclear' ? 'half' : 'empty',
      to: 'confirmed',
      source: 'client',
      at: answer.at,
    });
    goNextOrFinish(true);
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
    pinStageOption(recOption.id);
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
    appendBoardLog({
      topicId: currentItem.topicId,
      from: 'half',
      to: 'confirmed',
      source: 'accepted-suggestion',
      at: answer.at,
    });
    goNextOrFinish(true);
  }

  function handleDecideLater() {
    if (!currentItem) return;
    clearAnswer(currentItem.topicId);
    goNextOrFinish();
  }

  return (
    <motion.section
      initial={prefersReduced ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="mx-auto w-full max-w-[90rem] px-4 py-8"
    >
      {/* Header + Three.js Decision Orb */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-hand text-2xl text-coralText mb-0.5">
            {reviewTopicId ? 'Reviewing a decision' : `Step 3 — Question ${safeIndex + 1} of ${openItems.length}`}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-forestDeep">
            <SplitText text="Clear choices, honest consequences." />
          </h1>
          <p className="text-sm text-forestDeep/80 mt-1">{pickCopy(STEP_INTROS.decide, 0)}</p>
        </div>

        <div className="flex items-center gap-3">
          <ThreeDecisionOrb progress={progressRatio} size={74} />
          <div className="text-right">
            <p className="font-mono text-xs text-forestDeep/70">Confirmed</p>
            <p className="font-display text-xl font-semibold text-forest">
              {confirmedAnswersCount} / {openItems.length}
            </p>
          </div>
        </div>
      </div>

      {/* Vine / Dot Progress Path */}
      <div className="mb-6 flex flex-wrap items-center gap-1.5" aria-label="Question progress">
        {openItems.map((item, i) => {
          const ans = answers.find((a) => a.topicId === item.topicId);
          const isCurrent = i === safeIndex;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setIndex(i)}
              title={`${item.topic}${ans ? ` (${ans.status})` : ''}`}
              aria-label={`Jump to question ${i + 1}: ${item.topic}`}
              className={`h-3 rounded-full transition-all focus-visible:outline-2 focus-visible:outline-forest cursor-pointer ${
                isCurrent ? 'w-8 bg-forest' : 'w-3'
              } ${
                !isCurrent && ans?.status === 'confirmed'
                  ? 'bg-forest/70'
                  : !isCurrent && ans?.status === 'suggested'
                  ? 'bg-gold'
                  : !isCurrent
                  ? 'bg-forest/20 hover:bg-forest/40'
                  : ''
              }`}
            />
          );
        })}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(420px,45vw)]">
        <div className="min-w-0">
      <YourSiteSoFar
        onOpenTopic={(topicId) => {
          const topicIndex = openItems.findIndex((item) => item.topicId === topicId);
          if (topicIndex >= 0) {
            setReviewTopicId(null);
            setIndex(topicIndex);
          } else if (answers.some((answer) => answer.topicId === topicId && answer.status === 'confirmed')) {
            setReviewTopicId(topicId);
          }
        }}
      />

      {/* Active Question Card */}
      <motion.div
        key={displayQuestion.itemId}
        initial={prefersReduced ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="paper-card rounded-3xl border border-forest/15 p-6 sm:p-8"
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
                onClick={() => handleSelectOption(opt.id)}
                onMouseEnter={() => hoverStageOption(opt.id)}
                onMouseLeave={() => hoverStageOption(null)}
                onFocus={() => hoverStageOption(opt.id)}
                onBlur={() => hoverStageOption(null)}
                aria-pressed={stage.pinned.includes(opt.id)}
                className={`text-left rounded-2xl border-2 p-5 transition-all focus-visible:outline-2 focus-visible:outline-forest cursor-pointer ${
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
              <button
                type="button"
                onClick={handleRecommendForMe}
                className="inline-flex items-center gap-1.5 rounded-xl border border-gold bg-gold/20 px-3.5 py-2 text-xs font-medium text-forestDeep hover:bg-gold/30 transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-forestDeep" aria-hidden="true" />
                <span>Recommend for me</span>
              </button>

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
                className="inline-flex items-center gap-1.5 rounded-xl bg-forestDeep px-4 py-2 text-xs font-medium text-cream hover:bg-forest cursor-pointer"
              >
                <span>View brief</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </motion.div>
        </div>
        {checklistTopic && (
          <OptionStage
            topic={checklistTopic}
            onChooseOption={handleChooseOption}
            onAcceptSuggestion={handleAcceptSuggestion}
          />
        )}
      </div>
    </motion.section>
  );
}
