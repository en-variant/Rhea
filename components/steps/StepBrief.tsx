'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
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
} from 'lucide-react';
import { BackgroundMedia } from '@/components/background/BackgroundMedia';
import { SplitText } from '@/components/anim/SplitText';
import { ThreeDecisionOrb } from '@/components/anim/ThreeDecisionOrb';
import { ERROR_STATES, STEP_INTROS, SUCCESS_TOASTS, pickCopy } from '@/lib/copy';
import { presentBrief, presentedBriefToMarkdown, presentedQuestionsToText, priorityLabel } from './briefPresentation';
import { questionIndexForItem } from './reviewEvidence';
import { hasCurrentAnalysis, useRheaStore } from '@/lib/store';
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
  const revision = useRheaStore((s) => s.revision);
  const editedBriefValues = useRheaStore((s) => s.editedBriefValues);
  const setEditedBriefValue = useRheaStore((s) => s.setEditedBriefValue);
  const setCurrentStep = useRheaStore((s) => s.setCurrentStep);
  const clearEditedBriefValue = useRheaStore((s) => s.clearEditedBriefValue);
  const setQuestionIndex = useRheaStore((s) => s.setQuestionIndex);
  const text = useRheaStore((s) => s.text);
  const projectType = useRheaStore((s) => s.projectType);
  const changeRequests = useRheaStore((s) => s.changeRequests);
  const decisionLog = useRheaStore((s) => s.boardLog);

  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (toastTimer.current !== null) clearTimeout(toastTimer.current);
    };
  }, []);

  const liveBrief = useMemo(() => analysis ? presentBrief(analysis, answers, editedBriefValues) : null,
    [analysis, answers, editedBriefValues]);
  const hasDraftEstimates = useMemo(
    () => hasDraftEstimatesForAnswers(projectType, answers),
    [answers, projectType],
  );
  const openQuestions: Question[] = useMemo(() => {
    if (!analysis || !liveBrief) return [];
    const unresolvedTopics = new Set(
      liveBrief.sections.filter((s) => s.value === null).map((s) => s.topicId)
    );
    return analysis.items
      .filter((item) => unresolvedTopics.has(item.topicId))
      .map((item) => getQuestion(item, analysis.projectType))
      .filter((q): q is Question => q !== null);
  }, [analysis, liveBrief]);

  if (!analysis || !liveBrief) return null;

  const openQuestions = liveBrief.questions;
  const confirmedSectionsCount = liveBrief.sections.filter((s) => s.value !== null).length;
  const totalSectionsCount = liveBrief.sections.length;
  const draftCount = liveBrief.sections.filter((section) => section.hasDraft).length;
  const markdown = presentedBriefToMarkdown(liveBrief);

  function canExport() {
    const state = useRheaStore.getState();
    return state.user !== null && state.currentStep === 4 && state.revision === revision &&
      state.analysis === analysis && hasCurrentAnalysis(state) &&
      state.answers === answers && state.editedBriefValues === editedBriefValues;
  }

  function showToastMessage(msg: string) {
    if (!mounted.current || !canExport()) return;
    if (toastTimer.current !== null) clearTimeout(toastTimer.current);
    setToast(msg);
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  }

  async function copyToClipboard(content: string, successMessage: string) {
    if (!canExport()) return;
    try {
      await navigator.clipboard.writeText(content);
      showToastMessage(successMessage);
    } catch {
      showToastMessage(ERROR_STATES[3]);
    }
  }

  function handleCopyLink() {
    const encoded = encodeShareState({
      v: 2,
      projectType,
      text,
      answers,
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
      v: 2,
      projectType,
      text,
      answers,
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
    if (!liveBrief || !canExport()) return;
    const md = markdown;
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

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-hand text-2xl text-coralInk mb-0.5">Step 4 — Editable Brief &amp; Checklist</p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-forestDeep">
            <SplitText text="Your editable, evidence-backed draft." />
          </h1>
          <p className="text-sm text-forestDeep/85 mt-1">{pickCopy(STEP_INTROS.brief, 0)}</p>
          <p className="mt-2 text-sm font-medium text-forestDeep" aria-live="polite">
            {confirmedSectionsCount} / {totalSectionsCount} confirmed · {totalSectionsCount - confirmedSectionsCount} to be confirmed
            {draftCount > 0 && ` · ${draftCount} draft edit${draftCount === 1 ? '' : 's'}`}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <ThreeDecisionOrb
            progress={totalSectionsCount > 0 ? confirmedSectionsCount / totalSectionsCount : 1}
            size={68}
          />
          <button
            type="button"
            onClick={() => setCurrentStep(2)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-forest/20 bg-cream px-3.5 py-2.5 text-xs font-medium text-forestDeep hover:bg-creamSoft transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to review</span>
          </button>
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
          <span className="text-xs font-mono text-forestDeep/80 mr-1">Copy open questions ({openQuestions.length}):</span>
          <button
            type="button"
            onClick={() =>
              void copyToClipboard(presentedQuestionsToText(openQuestions, 'email'), SUCCESS_TOASTS[2])
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-forest/20 bg-cream px-3 py-1.5 text-xs font-medium text-forestDeep hover:border-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer"
          >
            <Mail className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Email</span>
          </button>
          <button
            type="button"
            onClick={() =>
              void copyToClipboard(presentedQuestionsToText(openQuestions, 'chat'), SUCCESS_TOASTS[2])
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-forest/20 bg-cream px-3 py-1.5 text-xs font-medium text-forestDeep hover:border-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Chat</span>
          </button>
          <button
            type="button"
            onClick={() =>
              void copyToClipboard(presentedQuestionsToText(openQuestions, 'list'), SUCCESS_TOASTS[2])
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-forest/20 bg-cream px-3 py-1.5 text-xs font-medium text-forestDeep hover:border-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer"
          >
            <ListOrdered className="w-3.5 h-3.5" aria-hidden="true" />
            <span>List</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void copyToClipboard(markdown, SUCCESS_TOASTS[1])}
            className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-4 py-2 text-xs font-medium text-cream hover:bg-forestDeep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer"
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
            className="inline-flex items-center gap-1.5 rounded-xl border border-coral bg-coral/20 px-4 py-2 text-xs font-semibold text-forestDeep hover:bg-coral/35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-coralInk" aria-hidden="true" />
            <span>Download .md</span>
          </button>
        </div>
      </div>

      <p className="mb-4 rounded-xl border border-forest/20 bg-creamSoft p-3 text-sm text-forestDeep">
        Edit any field. Changed text stays a draft until clarified with the client; it never inherits an original quote or enters the confirmed checklist.
        Copy and download include these drafts separately. Record agreed answers in Decide, or review a revised client request for changes to original wording.
      </p>
      {/* Main Layout: Editable Brief Sections + Deliverables Checklist */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-4">
          {liveBrief.sections.map((section) => {
            const hasOverride = Object.prototype.hasOwnProperty.call(editedBriefValues, section.topicId);
            const isTbc = section.value === null;

            return (
              <div
                key={section.topicId}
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

                  {isTbc && !section.hasDraft && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-coral/15 border border-coral/40 px-2.5 py-0.5 font-mono text-[11px] text-forestDeep">
                      <CircleDashed className="w-3 h-3 text-coralInk" aria-hidden="true" />
                      <span>To be confirmed</span>
                    </span>
                  )}
                  {section.hasDraft && (
                    <span className="rounded-full bg-gold/20 border border-gold px-2.5 py-0.5 font-mono text-[11px] text-forestDeep">
                      Draft edit · not confirmed
                    </span>
                  )}
                </div>

                <textarea
                  id={`brief-${section.topicId}`}
                  rows={2}
                  value={section.editorValue}
                  aria-describedby={`brief-source-${section.topicId}`}
                  onChange={(e) => setEditedBriefValue(section.topicId, e.target.value)}
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm leading-relaxed focus:outline-none focus:ring-2 ${
                    isTbc
                      ? 'border-coral/45 bg-coral/10 text-forestDeep font-medium focus:border-coral focus:ring-coral/25'
                      : 'border-forest/15 bg-cream text-forestDeep focus:border-forest focus:ring-forest/20'
                  }`}
                />
                <div id={`brief-source-${section.topicId}`} className="mt-2 space-y-1 text-xs text-forestDeep/85 break-words">
                  {section.hasDraft ? (
                    <>
                      <p>Current confirmed scope: To be confirmed.</p>
                      {section.previousValue !== null && (
                        <p>Previous {section.previousSource === 'client-quote' ? 'original wording' : 'confirmed choice'}: &ldquo;{section.previousValue}&rdquo;</p>
                      )}
                    </>
                  ) : section.quote ? (
                    <p>Original wording: &ldquo;{section.quote.text}&rdquo;</p>
                  ) : section.source === 'answer' ? (
                    <p>Source: explicitly confirmed choice.</p>
                  ) : <p>Awaiting clarification.</p>}
                </div>
                {hasOverride && (
                  <button type="button" onClick={() => clearEditedBriefValue(section.topicId)}
                    className="mt-2 text-xs font-medium text-forest underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer">
                    Restore generated value
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Deliverables Checklist */}
        <aside className="lg:col-span-4 paper-card rounded-3xl border border-forest/20 p-5 sm:p-6">
          <h2 className="font-display text-xl font-semibold text-forestDeep mb-1">
            Deliverables checklist
          </h2>
          <p className="text-xs text-forestDeep/80 mb-4">
            {liveBrief.checklist.length} confirmed scope item{liveBrief.checklist.length === 1 ? '' : 's'}, including explicit exclusions. Budget and other project terms stay in the brief.
          </p>

          {liveBrief.checklist.length === 0 ? (
            <p className="rounded-2xl border border-coral/35 bg-coral/10 p-4 text-xs text-forestDeep leading-relaxed">
              No deliverables confirmed yet. Resolve scope questions before work begins.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {liveBrief.checklist.map((item, idx) => (
                <li
                  key={`${item}-${idx}`}
                  className="flex items-start gap-2 rounded-xl bg-cream px-3 py-2 text-xs text-forestDeep border border-forest/10 break-words"
                >
                  <CircleDashed
                    className="w-4 h-4 text-forest shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span className="min-w-0 break-words">{item}</span>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-5 border-t border-forest/15 pt-4">
            <h2 className="font-display text-xl font-semibold text-forestDeep mb-1">Questions for your client</h2>
            <p className="text-xs text-forestDeep/85 mb-3">
              {openQuestions.length ? `${openQuestions.length} unresolved · highest priority first` : 'No open questions.'}
            </p>
            <ol className="space-y-3">
              {openQuestions.map((question) => (
                <li key={question.topicId} className="rounded-xl border border-forest/15 bg-cream p-3 break-words">
                  <span className="text-[11px] font-mono text-forestDeep/85">{priorityLabel(question.priority)} priority</span>
                  <p className="mt-1 text-sm text-forestDeep">{question.text}</p>
                  {question.itemId && (
                    <button type="button" onClick={() => {
                      const state = useRheaStore.getState();
                      if (!canExport() || !state.analysis) return;
                      const index = question.itemId ? questionIndexForItem(state.analysis.items, question.itemId) : -1;
                      if (index >= 0) {
                        setQuestionIndex(index);
                        setCurrentStep(3);
                      }
                    }} className="mt-2 text-xs underline underline-offset-4 text-forest font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer">
                      Clarify
                    </button>
                  )}
                </li>
              ))}
            </ol>
          </div>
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
