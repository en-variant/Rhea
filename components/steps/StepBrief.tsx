'use client';

import { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  CheckCircle2,
  CircleDashed,
  Copy,
  Download,
  Mail,
  MessageSquare,
  ListOrdered,
  Quote as QuoteIcon,
  Sparkles,
} from 'lucide-react';
import { BackgroundMedia } from '@/components/background/BackgroundMedia';
import { SplitText } from '@/components/anim/SplitText';
import { ThreeDecisionOrb } from '@/components/anim/ThreeDecisionOrb';
import { ChangeRequestPanel } from '@/components/ChangeRequestPanel';
import { YourSiteSoFar } from '@/components/stage/YourSiteSoFar';
import { DeliveryCheck } from '@/components/DeliveryCheck';
import { EMPTY_STATES, ERROR_STATES, STEP_INTROS, SUCCESS_TOASTS, pickCopy } from '@/lib/copy';
import { briefToMarkdown, buildBrief, getQuestion, hasDraftEstimates as hasDraftEstimatesForAnswers, questionsToText } from '@/lib/engine';
import type { Brief, BriefSection, Question } from '@/lib/schemas';
import { encodeShareState } from '@/lib/share';
import { useRheaStore } from '@/lib/store';

export function StepBrief() {
  const prefersReduced = useReducedMotion();
  const analysis = useRheaStore((s) => s.analysis);
  const answers = useRheaStore((s) => s.answers);
  const aiQuestionsState = useRheaStore((s) => s.aiQuestions);
  const aiQuestions = useMemo(() => aiQuestionsState.status === 'ready' ? aiQuestionsState.questions : [], [aiQuestionsState]);
  const openedAiQuestionIds = useRheaStore((s) => s.openedAiQuestionIds);
  const editedBriefValues = useRheaStore((s) => s.editedBriefValues);
  const setEditedBriefValue = useRheaStore((s) => s.setEditedBriefValue);
  const setCurrentStep = useRheaStore((s) => s.setCurrentStep);
  const text = useRheaStore((s) => s.text);
  const projectType = useRheaStore((s) => s.projectType);
  const changeRequests = useRheaStore((s) => s.changeRequests);
  const decisionLog = useRheaStore((s) => s.boardLog);

  const [toast, setToast] = useState<string | null>(null);

  const baseBrief = useMemo(() => {
    if (!analysis) return null;
    const brief = buildBrief(analysis, answers);
    const aiSections: BriefSection[] = openedAiQuestionIds.map((topicId) => {
      const question = aiQuestions.find((entry) => entry.topicId === topicId);
      const answer = answers.find((entry) => entry.topicId === topicId && entry.status === 'confirmed' && entry.origin === 'ai');
      const topic = answer?.snapshot?.topic ?? question?.topicId.replace(/^ai-/, '').replace(/-/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()) ?? 'Business question';
      return { topicId, topic, value: answer?.snapshot?.optionTitle ?? null, source: answer ? 'answer' : 'tbc', origin: 'ai', receiptQuote: answer?.snapshot?.quote ?? question?.basis?.quote };
    });
    return { ...brief, sections: [...brief.sections, ...aiSections] };
  }, [analysis, answers, aiQuestions, openedAiQuestionIds]);

  const liveBrief: Brief | null = useMemo(() => {
    if (!baseBrief) return null;
    const sections: BriefSection[] = baseBrief.sections.map((sec) => {
      const hasOverride = Object.prototype.hasOwnProperty.call(editedBriefValues, sec.topicId);
      if (!hasOverride) return sec;
      const edited = editedBriefValues[sec.topicId].trim();
      if (!edited || edited.toLowerCase() === 'to be confirmed') {
        return { ...sec, value: null, source: 'tbc', quote: undefined };
      }
      return { ...sec, value: edited };
    });

    const checklist = sections
      .filter((s) => s.value !== null && s.origin !== 'ai')
      .map((s) => `${s.topic}: ${s.value}`);

    return {
      ...baseBrief,
      sections,
      checklist,
    };
  }, [baseBrief, editedBriefValues]);

  const hasDraftEstimates = useMemo(
    () => hasDraftEstimatesForAnswers(projectType, answers),
    [answers, projectType],
  );
  const openQuestions: Question[] = useMemo(() => {
    if (!analysis || !liveBrief) return [];
    const unresolvedTopics = new Set(
      liveBrief.sections.filter((s) => s.value === null).map((s) => s.topicId)
    );
    const checklistQuestions = analysis.items
      .filter((item) => unresolvedTopics.has(item.topicId))
      .map((item) => getQuestion(item, analysis.projectType))
      .filter((q): q is Question => q !== null);
    const aiOpenQuestions = aiQuestions.filter((question) => openedAiQuestionIds.includes(question.topicId) &&
      !answers.some((answer) => answer.topicId === question.topicId && answer.status === 'confirmed'));
    return [...checklistQuestions, ...aiOpenQuestions];
  }, [analysis, answers, aiQuestions, openedAiQuestionIds, liveBrief]);

  if (!analysis || !liveBrief) return null;

  const confirmedSectionsCount = liveBrief.sections.filter((s) => s.value !== null).length;
  const totalSectionsCount = liveBrief.sections.length;

  function showToastMessage(msg: string) {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2600);
  }

  async function copyToClipboard(content: string, successMessage: string) {
    try {
      await navigator.clipboard.writeText(content);
      showToastMessage(successMessage);
    } catch {
      showToastMessage(ERROR_STATES[3]);
    }
  }

  function handleCopyLink() {
    const encoded = encodeShareState({
      v: 3,
      projectType,
      text,
      answers: answers.filter((answer) => answer.origin !== 'ai'),
      aiAnswers: answers.filter((answer): answer is typeof answer & { origin: 'ai'; status: 'confirmed'; snapshot: NonNullable<typeof answer.snapshot>; choice: 'A' | 'B' | 'C' | 'custom' } => answer.origin === 'ai' && answer.status === 'confirmed' && answer.snapshot !== undefined && answer.choice !== 'suggested').map((answer) => ({ ...answer, origin: 'ai' as const })),
      briefEdits: editedBriefValues,
      changeRequests,
      decisionLog,
    });
    if (encoded.length > 6000) {
      showToastMessage('This brief is too long for a chat link—use Download .json.');
      return;
    }
    const url = `${window.location.origin}/b#d=${encoded}`;
    void copyToClipboard(url, 'Share link copied—this URL contains the request text.');
  }

  function handleDownloadJson() {
    const payload = JSON.stringify({
      v: 3,
      projectType,
      text,
      answers: answers.filter((answer) => answer.origin !== 'ai'),
      aiAnswers: answers.filter((answer): answer is typeof answer & { origin: 'ai'; status: 'confirmed'; snapshot: NonNullable<typeof answer.snapshot>; choice: 'A' | 'B' | 'C' | 'custom' } => answer.origin === 'ai' && answer.status === 'confirmed' && answer.snapshot !== undefined && answer.choice !== 'suggested').map((answer) => ({ ...answer, origin: 'ai' as const })),
      briefEdits: editedBriefValues,
      changeRequests,
      decisionLog,
    }, null, 2);
    const url = URL.createObjectURL(new Blob([payload], { type: 'application/json' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `rhea-${projectType}-brief.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  function handleDownloadMarkdown() {
    if (!liveBrief) return;
    const md = briefToMarkdown(liveBrief, { hasDraftEstimates });
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rhea-${liveBrief.projectType}-brief.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToastMessage(SUCCESS_TOASTS[3]);
  }

  return (
    <motion.section
      initial={prefersReduced ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="mx-auto w-full max-w-6xl px-4 py-8"
    >
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-50 rounded-2xl bg-forestDeep text-cream px-4 py-3 text-xs font-medium shadow-xl border border-forest/30 flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 text-coral shrink-0" aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}

      <div className="background-media-scope mb-6 rounded-2xl p-4">
        <BackgroundMedia />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-hand text-2xl text-coralText mb-0.5">Step 4 — Editable Brief &amp; Checklist</p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-forestDeep">
              <SplitText text="Built strictly from confirmed facts." />
            </h1>
            <p className="text-sm text-forestDeep/80 mt-1">{pickCopy(STEP_INTROS.brief, 0)}</p>
          </div>

          <div className="flex items-center gap-3">
            <ThreeDecisionOrb
              progress={totalSectionsCount > 0 ? confirmedSectionsCount / totalSectionsCount : 1}
              size={68}
            />
            <button
              type="button"
              onClick={() => setCurrentStep(2)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-forest/20 bg-cream px-3.5 py-2.5 text-xs font-medium text-forestDeep hover:bg-creamSoft transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Back to review</span>
            </button>
          </div>
        </div>
      </div>

      {/* Action Toolbar */}
      <div className="paper-card rounded-2xl border border-forest/15 p-4 mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-mono text-forestDeep/70 mr-1">Copy open questions:</span>
          <button
            type="button"
            onClick={() =>
              void copyToClipboard(questionsToText(openQuestions, 'email'), SUCCESS_TOASTS[2])
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-forest/20 bg-cream px-3 py-1.5 text-xs font-medium text-forestDeep hover:border-forest cursor-pointer"
          >
            <Mail className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Email</span>
          </button>
          <button
            type="button"
            onClick={() =>
              void copyToClipboard(questionsToText(openQuestions, 'chat'), SUCCESS_TOASTS[2])
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-forest/20 bg-cream px-3 py-1.5 text-xs font-medium text-forestDeep hover:border-forest cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Chat</span>
          </button>
          <button
            type="button"
            onClick={() =>
              void copyToClipboard(questionsToText(openQuestions, 'list'), SUCCESS_TOASTS[2])
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-forest/20 bg-cream px-3 py-1.5 text-xs font-medium text-forestDeep hover:border-forest cursor-pointer"
          >
            <ListOrdered className="w-3.5 h-3.5" aria-hidden="true" />
            <span>List</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 rounded-xl border border-forest/20 bg-cream px-3 py-1.5 text-xs font-medium text-forestDeep"
          >
            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Copy link</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadJson}
            className="inline-flex items-center gap-1.5 rounded-xl border border-forest/20 bg-cream px-3 py-1.5 text-xs font-medium text-forestDeep"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Download .json</span>
          </button>
          <button
            type="button"
            onClick={() => void copyToClipboard(briefToMarkdown(liveBrief, { hasDraftEstimates }), SUCCESS_TOASTS[1])}
            className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-4 py-2 text-xs font-medium text-cream hover:bg-forestDeep cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Copy brief</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="inline-flex items-center gap-1.5 rounded-xl bg-coral px-4 py-2 text-xs font-medium text-white hover:bg-coral/90 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Download .md</span>
          </button>
        </div>
      </div>

      {/* Main Layout: Editable Brief Sections + Deliverables Checklist */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-4">
          {liveBrief.sections.map((section) => {
            const hasOverride = Object.prototype.hasOwnProperty.call(
              editedBriefValues,
              section.topicId
            );
            const rawTextValue = hasOverride
              ? editedBriefValues[section.topicId]
              : section.value ?? 'To be confirmed';
            const isTbc = section.value === null;

            return (
              <div key={section.topicId}>
              {section.origin === 'ai' && liveBrief.sections.find((entry) => entry.origin === 'ai')?.topicId === section.topicId && <h2 className="mb-1 border-t border-forest/15 pt-4 font-display text-xl font-semibold text-forestDeep">About your business</h2>}
              <div
                className={`paper-card rounded-2xl border p-5 ${
                  isTbc ? 'border-coral/50' : 'border-forest/15'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <label
                    htmlFor={`brief-${section.topicId}`}
                    className="font-display text-lg font-semibold text-forestDeep"
                  >
                    {section.topic}
                  </label>

                  {section.source === 'client-quote' && section.quote && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-forest/12 border border-forest/25 px-2.5 py-0.5 font-mono text-[11px] text-forest">
                      <QuoteIcon className="w-3 h-3" aria-hidden="true" />
                      <span>from your words</span>
                    </span>
                  )}

                  {section.source === 'answer' && section.value !== null && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-forest/12 border border-forest/25 px-2.5 py-0.5 font-mono text-[11px] text-forest">
                      <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                      <span>confirmed choice</span>
                    </span>
                  )}

                  {section.origin === 'ai' && section.value !== null && <span className="inline-flex items-center gap-1.5 rounded-full bg-gold/20 border border-gold/50 px-2.5 py-0.5 font-mono text-[11px] text-forestDeep"><Sparkles className="h-3 w-3" aria-hidden="true" />From an AI-suggested question</span>}

                  {isTbc && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-coral/15 border border-coral/40 px-2.5 py-0.5 font-mono text-[11px] text-forestDeep">
                      <CircleDashed className="w-3 h-3 text-coral" aria-hidden="true" />
                      <span>To be confirmed</span>
                    </span>
                  )}
                </div>

                <textarea
                  id={`brief-${section.topicId}`}
                  rows={2}
                  value={rawTextValue}
                  readOnly={section.origin === 'ai'}
                  onChange={(e) => setEditedBriefValue(section.topicId, e.target.value)}
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm leading-relaxed focus:outline-none focus:ring-2 ${
                    isTbc
                      ? 'border-coral/45 bg-coral/10 text-forestDeep font-medium focus:border-coral focus:ring-coral/25'
                      : 'border-forest/15 bg-cream text-forestDeep focus:border-forest focus:ring-forest/20'
                  }`}
                />
                {section.origin === 'ai' && section.receiptQuote && <p className="mt-2 font-mono text-xs text-forestDeep/70">Because you wrote: “{section.receiptQuote}”</p>}
              </div>
              </div>
            );
          })}
        </div>

        {/* Deliverables Checklist */}
        <aside className="lg:col-span-4 lg:sticky lg:top-20 paper-card rounded-3xl border border-forest/20 p-6">
          <h2 className="font-display text-xl font-semibold text-forestDeep mb-1">
            Deliverables checklist
          </h2>
          <p className="text-xs text-forestDeep/70 mb-4">
            Built only from confirmed items ({liveBrief.checklist.length} of {totalSectionsCount}).
          </p>

          {liveBrief.checklist.length === 0 ? (
            <p className="rounded-2xl border border-coral/35 bg-coral/10 p-4 text-xs text-forestDeep leading-relaxed">
              {EMPTY_STATES[3]}
            </p>
          ) : (
            <ul className="space-y-2.5">
              {liveBrief.checklist.map((item, idx) => (
                <li
                  key={`${item}-${idx}`}
                  className="flex items-start gap-2 rounded-xl bg-cream px-3 py-2 text-xs text-forestDeep border border-forest/10"
                >
                  <CheckCircle2
                    className="w-4 h-4 text-forest shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          )}

          {openQuestions.length > 0 && (
            <div className="mt-5 border-t border-forest/15 pt-4">
              <p className="font-hand text-lg text-coralText mb-1">
                {openQuestions.length} item{openQuestions.length === 1 ? '' : 's'} still open
              </p>
              <button
                type="button"
                onClick={() => setCurrentStep(3)}
                className="text-xs font-medium text-forest underline underline-offset-4 hover:text-forestDeep cursor-pointer"
              >
                Answer remaining questions
              </button>
            </div>
          )}
        </aside>
      </div>

      <YourSiteSoFar analysis={analysis} answers={answers} readOnly />
      {hasDraftEstimates && (
        <p className="mt-4 text-xs text-forestDeep/70">Some estimates are drafts.</p>
      )}

      <div className="mt-6">
        <ChangeRequestPanel />
      </div>

      {process.env.NEXT_PUBLIC_ENABLE_DELIVERY === 'true' && (
        <DeliveryCheck />
      )}
    </motion.section>
  );
}
