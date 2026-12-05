'use client';

import { useEffect, useMemo } from 'react';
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
import { StatusBadge } from '@/components/StatusBadge';
import { EMPTY_STATES, STEP_INTROS, pickCopy } from '@/lib/copy';
import { getQuestion } from '@/lib/engine';
import type { Answer, Item, Question } from '@/lib/schemas';
import { useRheaStore } from '@/lib/store';

export function StepDecide() {
  const prefersReduced = useReducedMotion();
  const analysis = useRheaStore((s) => s.analysis);
  const answers = useRheaStore((s) => s.answers);
  const rewordedQuestions = useRheaStore((s) => s.rewordedQuestions);
  const saveAnswer = useRheaStore((s) => s.saveAnswer);
  const clearAnswer = useRheaStore((s) => s.clearAnswer);
  const setRewordedQuestion = useRheaStore((s) => s.setRewordedQuestion);
  const setCurrentStep = useRheaStore((s) => s.setCurrentStep);

  const openItems = useMemo(() => {
    if (!analysis) return [];
    return analysis.items.filter((item) => item.label !== 'confirmed');
  }, [analysis]);

  const index = useRheaStore((s) => s.questionIndex);
  const setIndex = useRheaStore((s) => s.setQuestionIndex);
  const customDrafts = useRheaStore((s) => s.customDrafts);
  const setCustomDraft = useRheaStore((s) => s.setCustomDraft);
  const revision = useRheaStore((s) => s.revision);

  const safeIndex = Math.min(index, Math.max(0, openItems.length - 1));
  const currentItem: Item | undefined = openItems[safeIndex];

  const baseQuestion: Question | null = useMemo(() => {
    if (!analysis || !currentItem) return null;
    return getQuestion(currentItem, analysis.projectType);
  }, [analysis, currentItem]);

  const cachedQuestion = baseQuestion ? rewordedQuestions[baseQuestion.itemId] : undefined;
  const displayQuestion = cachedQuestion ?? baseQuestion;

  const existingAnswer = currentItem
    ? answers.find((a) => a.topicId === currentItem.topicId)
    : undefined;

  const customDraft = currentItem
    ? customDrafts[currentItem.topicId] ??
      (existingAnswer?.choice === 'custom' ? existingAnswer.value : '')
    : '';

  // Non-blocking optional Claude rewording (uses engine wording immediately; swaps within 2s if available)
  useEffect(() => {
    if (!baseQuestion || cachedQuestion || existingAnswer) return;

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
        if (!controller.signal.aborted && data?.question && data.source === 'claude') {
          setRewordedQuestion(baseQuestion.itemId, data.question, revision);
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
  }, [baseQuestion, cachedQuestion, existingAnswer, revision, setRewordedQuestion]);

  if (!analysis) return null;

  if (openItems.length === 0 || !currentItem || !displayQuestion) {
    return (
      <section className="mx-auto w-full max-w-3xl px-4 py-12 text-center">
        <div className="paper-card rounded-3xl border border-forest/15 p-8">
          <p className="font-hand text-2xl text-coral mb-2">All clear!</p>
          <h2 className="font-display text-3xl font-semibold text-forestDeep mb-3">
            {EMPTY_STATES[2]}
          </h2>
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

  const confirmedAnswersCount = answers.filter((a) => a.status === 'confirmed').length;
  const progressRatio = openItems.length > 0 ? confirmedAnswersCount / openItems.length : 1;

  function goNextOrFinish() {
    if (safeIndex < openItems.length - 1) {
      setIndex(safeIndex + 1);
    } else {
      setCurrentStep(4);
    }
  }

  function handleSelectOption(optId: 'A' | 'B') {
    if (!displayQuestion || !currentItem) return;
    const option = displayQuestion.options.find((o) => o.id === optId);
    if (!option) return;

    const answer: Answer = {
      itemId: currentItem.id,
      topicId: currentItem.topicId,
      choice: optId,
      value: option.title,
      status: 'confirmed',
      at: new Date().toISOString(),
    };
    saveAnswer(answer);
    goNextOrFinish();
  }

  function handleSaveCustom() {
    if (!currentItem || !customDraft.trim()) return;
    saveAnswer({
      itemId: currentItem.id,
      topicId: currentItem.topicId,
      choice: 'custom',
      value: customDraft.trim(),
      status: 'confirmed',
      at: new Date().toISOString(),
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
      value: recOption.title,
      status: 'suggested',
      at: new Date().toISOString(),
    });
  }

  function handleAcceptSuggestion() {
    if (!currentItem || existingAnswer?.status !== 'suggested') return;
    const acceptedOption = displayQuestion?.options.find((option) =>
      option.id === displayQuestion?.recommended && option.title === existingAnswer.value
    );
    saveAnswer({
      ...existingAnswer,
      choice: acceptedOption?.id ?? 'suggested',
      status: 'confirmed',
      at: new Date().toISOString(),
    });
    goNextOrFinish();
  }

  function handleDecideLater() {
    if (!currentItem) return;
    goNextOrFinish();
  }

  return (
    <motion.section
      initial={prefersReduced ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="mx-auto w-full max-w-4xl px-4 py-8"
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
              aria-current={isCurrent ? 'step' : undefined}
              title={`${item.topic}${ans ? ` (${ans.status})` : ''}`}
              aria-label={`Jump to question ${i + 1}: ${item.topic}${ans ? `, ${ans.status}` : ''}`}
              className={`h-3 rounded-full transition-all motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer ${
                isCurrent ? 'w-8 bg-forest' : 'w-3'
              } ${
                !isCurrent && ans?.status === 'confirmed'
                  ? 'bg-forest/75'
                  : !isCurrent && ans?.status === 'suggested'
                  ? 'bg-gold'
                  : !isCurrent
                  ? 'bg-forest/25 hover:bg-forest/45'
                  : ''
              }`}
            />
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
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs uppercase tracking-wider text-forestDeep/80">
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

        <p className="font-hand text-xl text-coralInk mb-6">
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
    </motion.section>
  );
}
