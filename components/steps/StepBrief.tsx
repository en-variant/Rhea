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
import { SplitText } from '@/components/anim/SplitText';
import { ThreeDecisionOrb } from '@/components/anim/ThreeDecisionOrb';
import { EMPTY_STATES, ERROR_STATES, STEP_INTROS, SUCCESS_TOASTS, pickCopy } from '@/lib/copy';
import { briefToMarkdown, buildBrief, getQuestion, questionsToText } from '@/lib/engine';
import type { Brief, BriefSection, Question } from '@/lib/schemas';
import { hasCurrentAnalysis, useRheaStore } from '@/lib/store';

export function StepBrief() {
  const prefersReduced = useReducedMotion();
  const analysis = useRheaStore((s) => s.analysis);
  const answers = useRheaStore((s) => s.answers);
  const revision = useRheaStore((s) => s.revision);
  const editedBriefValues = useRheaStore((s) => s.editedBriefValues);
  const setEditedBriefValue = useRheaStore((s) => s.setEditedBriefValue);
  const setCurrentStep = useRheaStore((s) => s.setCurrentStep);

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

  const baseBrief = useMemo(() => {
    if (!analysis) return null;
    return buildBrief(analysis, answers);
  }, [analysis, answers]);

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
      .filter((s) => s.value !== null)
      .map((s) => `${s.topic}: ${s.value}`);

    return {
      ...baseBrief,
      sections,
      checklist,
    };
  }, [baseBrief, editedBriefValues]);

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

  const confirmedSectionsCount = liveBrief.sections.filter((s) => s.value !== null).length;
  const totalSectionsCount = liveBrief.sections.length;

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

  function handleDownloadMarkdown() {
    if (!liveBrief || !canExport()) return;
    const md = briefToMarkdown(liveBrief);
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
            <SplitText text="Built strictly from confirmed facts." />
          </h1>
          <p className="text-sm text-forestDeep/85 mt-1">{pickCopy(STEP_INTROS.brief, 0)}</p>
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
        </div>
      </div>

      {/* Action Toolbar */}
      <div className="paper-card rounded-2xl border border-forest/15 p-4 mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-mono text-forestDeep/80 mr-1">Copy open questions:</span>
          <button
            type="button"
            onClick={() =>
              void copyToClipboard(questionsToText(openQuestions, 'email'), SUCCESS_TOASTS[2])
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-forest/20 bg-cream px-3 py-1.5 text-xs font-medium text-forestDeep hover:border-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer"
          >
            <Mail className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Email</span>
          </button>
          <button
            type="button"
            onClick={() =>
              void copyToClipboard(questionsToText(openQuestions, 'chat'), SUCCESS_TOASTS[2])
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-forest/20 bg-cream px-3 py-1.5 text-xs font-medium text-forestDeep hover:border-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Chat</span>
          </button>
          <button
            type="button"
            onClick={() =>
              void copyToClipboard(questionsToText(openQuestions, 'list'), SUCCESS_TOASTS[2])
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
            onClick={() => void copyToClipboard(briefToMarkdown(liveBrief), SUCCESS_TOASTS[1])}
            className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-4 py-2 text-xs font-medium text-cream hover:bg-forestDeep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer"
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

                  {isTbc && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-coral/15 border border-coral/40 px-2.5 py-0.5 font-mono text-[11px] text-forestDeep">
                      <CircleDashed className="w-3 h-3 text-coralInk" aria-hidden="true" />
                      <span>To be confirmed</span>
                    </span>
                  )}
                </div>

                <textarea
                  id={`brief-${section.topicId}`}
                  rows={2}
                  value={rawTextValue}
                  onChange={(e) => setEditedBriefValue(section.topicId, e.target.value)}
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm leading-relaxed focus:outline-none focus:ring-2 ${
                    isTbc
                      ? 'border-coral/45 bg-coral/10 text-forestDeep font-medium focus:border-coral focus:ring-coral/25'
                      : 'border-forest/15 bg-cream text-forestDeep focus:border-forest focus:ring-forest/20'
                  }`}
                />
              </div>
            );
          })}
        </div>

        {/* Deliverables Checklist */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 paper-card rounded-3xl border border-forest/20 p-5 sm:p-6">
          <h2 className="font-display text-xl font-semibold text-forestDeep mb-1">
            Deliverables checklist
          </h2>
          <p className="text-xs text-forestDeep/80 mb-4">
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
                  className="flex items-start gap-2 rounded-xl bg-cream px-3 py-2 text-xs text-forestDeep border border-forest/10 break-words"
                >
                  <CheckCircle2
                    className="w-4 h-4 text-forest shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span className="min-w-0 break-words">{item}</span>
                </li>
              ))}
            </ul>
          )}

          {openQuestions.length > 0 && (
            <div className="mt-5 border-t border-forest/15 pt-4">
              <p className="font-hand text-lg text-coralInk mb-1">
                {openQuestions.length} item{openQuestions.length === 1 ? '' : 's'} still open
              </p>
              <button
                type="button"
                onClick={() => setCurrentStep(3)}
                className="text-xs font-medium text-forest underline underline-offset-4 hover:text-forestDeep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer"
              >
                Answer remaining questions
              </button>
            </div>
          )}
        </aside>
      </div>
    </motion.section>
  );
}
