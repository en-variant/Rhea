'use client';

import { useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  CheckCircle2,
  Puzzle,
  Sparkles,
  TriangleAlert,
} from 'lucide-react';
import { BackgroundMedia } from '@/components/background/BackgroundMedia';
import { SplitText } from '@/components/anim/SplitText';
import { ThreeDecisionOrb } from '@/components/anim/ThreeDecisionOrb';
import { BriefActionBar } from '@/components/brief/BriefActionBar';
import { BriefCard, BriefPoint } from '@/components/brief/BriefKit';
import { BriefPackCard } from '@/components/brief/BriefPackCard';
import { ChangeRequestPanel } from '@/components/ChangeRequestPanel';
import { YourSiteSoFar } from '@/components/stage/YourSiteSoFar';
import { DeliveryCheck } from '@/components/DeliveryCheck';
import { EMPTY_STATES, ERROR_STATES, STEP_INTROS, pickCopy } from '@/lib/copy';
import { briefToMarkdown, buildBrief, getQuestion, hasDraftEstimates as hasDraftEstimatesForAnswers, questionsToText } from '@/lib/engine';
import type { Brief, BriefSection, Question } from '@/lib/schemas';
import { encodeShareState } from '@/lib/share';
import { createBriefArchive, createBriefDocument, type BriefPreviewImage } from '@/lib/brief-document';
import { useRheaStore } from '@/lib/store';
import { useDesignStore } from '@/lib/studio/store';
import { VisualDirectionSection } from '@/components/studio/VisualDirectionSection';
import { appendOpenedAiBriefSections } from './aiBrief';

export function StepBrief() {
  const router = useRouter();
  const prefersReduced = useReducedMotion();
  const analysis = useRheaStore((s) => s.analysis);
  const answers = useRheaStore((s) => s.answers);
  const designSkipped = useRheaStore((s) => s.designSkipped);
  const designDoc = useDesignStore((s) => s.doc);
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

  const [exportingWord, setExportingWord] = useState(false);
  const [editingDesign, setEditingDesign] = useState(false);
  const [goingBack, setGoingBack] = useState(false);
  const wordPending = useRef(false);
  const [inspectedStamp, setInspectedStamp] = useState<{ topicId: string; seq: number } | null>(null);
  const [toast, setToast] = useState<{ message: string; error: boolean } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const editTimer = useRef<number | null>(null);
  const backTimer = useRef<number | null>(null);
  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    if (editTimer.current !== null) window.clearTimeout(editTimer.current);
    if (backTimer.current !== null) window.clearTimeout(backTimer.current);
  }, []);

  const baseBrief = useMemo(() => {
    if (!analysis) return null;
    const brief = buildBrief(analysis, answers);
    return appendOpenedAiBriefSections(brief, openedAiQuestionIds, aiQuestions, answers);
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
      liveBrief.sections.filter((section) => section.value === null).map((section) => section.topicId),
    );
    const checklistQuestions = analysis.items
      .filter((item) => unresolvedTopics.has(item.topicId))
      .map((item) => getQuestion(item, analysis.projectType))
      .filter((question): question is Question => question !== null);
    const aiOpenQuestions = aiQuestions.filter((question) =>
      openedAiQuestionIds.includes(question.topicId)
      && !answers.some((answer) => answer.topicId === question.topicId && answer.status === 'confirmed'),
    );
    return [...checklistQuestions, ...aiOpenQuestions];
  }, [analysis, answers, aiQuestions, openedAiQuestionIds, liveBrief]);
  if (!analysis || !liveBrief) return null;

  const confirmedSectionsCount = liveBrief.sections.filter((s) => s.value !== null).length;
  const totalSectionsCount = liveBrief.sections.length;

  function showToastMessage(message: string, error = false) {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ message, error });
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  }

  const designHref = designDoc?.savedAt ? '/studio?from=brief' : '/studio/gate';
  function handleEditDesign(event: ReactMouseEvent<HTMLAnchorElement>) {
    if (
      prefersReduced ||
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    event.preventDefault();
    if (editingDesign) return;
    setEditingDesign(true);
    editTimer.current = window.setTimeout(() => {
      editTimer.current = null;
      router.push(designHref);
    }, 480);
  }

  function handleBackToReview() {
    if (goingBack) return;
    if (prefersReduced) {
      setCurrentStep(2);
      return;
    }

    setGoingBack(true);
    backTimer.current = window.setTimeout(() => {
      backTimer.current = null;
      setCurrentStep(2);
    }, 300);
  }

  async function copyToClipboard(content: string) {
    try {
      await navigator.clipboard.writeText(content);
      return true;
    } catch {
      showToastMessage(ERROR_STATES[3], true);
      return false;
    }
  }

  function briefPayload() {
    return {
      v: 4 as const,
      projectType,
      text,
      answers: answers.filter((answer) => answer.origin !== 'ai'),
      aiAnswers: answers.filter((answer): answer is typeof answer & { origin: 'ai'; status: 'confirmed'; snapshot: NonNullable<typeof answer.snapshot>; choice: 'A' | 'B' | 'C' | 'custom' } => answer.origin === 'ai' && answer.status === 'confirmed' && answer.snapshot !== undefined && answer.choice !== 'suggested').map((answer) => ({ ...answer, origin: 'ai' as const })),
      briefEdits: editedBriefValues,
      changeRequests,
      decisionLog,
    };
  }

  async function handleCopyLink() {
    const basePayload = briefPayload();
    let encoded = encodeShareState(
      designDoc && !designSkipped ? { ...basePayload, design: designDoc } : basePayload,
    );

    const omittedDesign = encoded.length > 6000 && !!designDoc && !designSkipped;
    if (omittedDesign) {
      encoded = encodeShareState(basePayload);
    }

    if (encoded.length > 6000) {
      showToastMessage('This brief is too long for a chat link—download the Word or JSON brief.', true);
      return false;
    }

    const url = `${window.location.origin}/b#d=${encoded}`;
    const msg = omittedDesign
      ? 'The design is too large for a link. Download the Word or JSON brief to include it.'
      : 'Share link copied—this URL contains the request text.';
    const success = await copyToClipboard(url);
    if (success) showToastMessage(msg);
    return success;
  }

  function handleDownloadJson(): boolean {
    try {
      const state = createBriefArchive({ ...briefPayload(), ...(designDoc && !designSkipped ? { design: designDoc } : {}) }).state;
      const payload = JSON.stringify(state);
      if (new TextEncoder().encode(payload).byteLength > 500_000) throw new Error('The brief is too large to export.');

      const url = URL.createObjectURL(new Blob([payload], { type: 'application/json' }));
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `rhea-${projectType}-brief.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      showToastMessage('JSON download started.');
      return true;
    } catch (error) {
      showToastMessage(error instanceof Error ? error.message : 'Could not export brief.', true);
      return false;
    }
  }

  async function handleDownloadDocx(): Promise<boolean> {
    if (!liveBrief || wordPending.current) return false;
    wordPending.current = true;
    setExportingWord(true);
    try {
      const snapshot = createBriefArchive({ ...briefPayload(), ...(designDoc && !designSkipped ? { design: designDoc } : {}) }).state;
      const markdown = briefToMarkdown(liveBrief, { hasDraftEstimates }) + '\n## Questions to clarify before work\n' + (openQuestions.length ? questionsToText(openQuestions,'list') : 'No open checklist questions.');
      let previews: BriefPreviewImage[] = [];
      let previewWarning = false;
      if (snapshot.v === 4 && snapshot.design) {
        try { previews = await (await import('@/components/studio/captureBriefDesign')).captureBriefDesign(snapshot.design); }
        catch { previewWarning = true; }
      }
      let blob: Blob;
      try { blob = await createBriefDocument(snapshot, markdown, previews); }
      catch (error) {
        if (!previews.length) throw error;
        previewWarning = true;
        blob = await createBriefDocument(snapshot, markdown);
      }
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `rhea-${projectType}-brief.docx`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      showToastMessage(previewWarning ? 'Word brief saved without rendered images. The design specification and interactive Rhea data are included.' : 'Word brief download started.', previewWarning);
      return true;
    } catch (error) {
      showToastMessage(error instanceof Error ? error.message : 'Could not export Word brief.', true);
      return false;
    } finally {
      wordPending.current = false;
      setExportingWord(false);
    }
  }

  async function handleCopyBrief(): Promise<boolean> {
    if (!liveBrief) return false;
    const success = await copyToClipboard(briefToMarkdown(liveBrief, { hasDraftEstimates }));
    if (success) showToastMessage('Brief copied as clean Markdown.');
    return success;
  }

  function handleDownloadMarkdown(): boolean {
    if (!liveBrief) return false;
    try {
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
      showToastMessage(`Downloading rhea-${liveBrief.projectType}-brief.md.`);
      return true;
    } catch (error) {
      showToastMessage(error instanceof Error ? error.message : 'Could not export brief.', true);
      return false;
    }
  }

  return (
    <motion.section
      initial={prefersReduced ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="mx-auto w-full max-w-6xl px-4 py-8"
    >
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.message}
            role="status"
            aria-live="polite"
            initial={prefersReduced ? false : { opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-2xl border border-forest/30 bg-forestDeep px-4 py-3 text-xs font-medium text-cream shadow-xl"
          >
            {toast.error ? <TriangleAlert className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" /> : <CheckCircle2 className="h-4 w-4 shrink-0 text-coral" aria-hidden="true" />}
            <span>{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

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
            <Link
              href={designHref}
              onClick={handleEditDesign}
              aria-busy={editingDesign || undefined}
              aria-disabled={editingDesign || undefined}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-forest/25 bg-cream px-3.5 py-2 text-xs font-medium text-forestDeep hover:border-forest hover:bg-creamSoft/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
            >
              <span className="inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center">
                <Puzzle
                  className={`h-3.5 w-3.5 ${
                    editingDesign ? 'animate-brief-puzzle-jump text-[#1A3C2B]' : ''
                  }`}
                  aria-hidden="true"
                />
              </span>
              {designDoc?.savedAt ? 'Edit my design' : 'Design your layout'}
            </Link>
            <button
              type="button"
              onClick={handleBackToReview}
              disabled={goingBack}
              aria-busy={goingBack || undefined}
              className="inline-flex items-center gap-1.5 rounded-xl border border-forest/20 bg-cream px-3.5 py-2.5 text-xs font-medium text-forestDeep hover:bg-creamSoft transition-colors disabled:cursor-wait"
            >
              <span className="inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center">
                <ArrowLeft
                  className={`h-3.5 w-3.5 ${
                    goingBack ? 'animate-brief-back-glide' : ''
                  }`}
                  aria-hidden="true"
                />
              </span>
              <span className={goingBack ? 'animate-brief-back-glide' : ''}>
                Back to review
              </span>
            </button>
          </div>
        </div>
      </div>

      <BriefActionBar
        onCopyLink={handleCopyLink}
        onCopyBrief={handleCopyBrief}
        onDownloadMarkdown={handleDownloadMarkdown}
        onDownloadDocx={handleDownloadDocx}
        onDownloadJson={handleDownloadJson}
        exportingWord={exportingWord}
      />

      <div className="mb-6">
        <BriefPackCard />
      </div>

      {/* Main Layout: Editable Brief Sections + Deliverables Checklist */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-4">
          {liveBrief.sections.map((section, index) => {
            const hasOverride = Object.prototype.hasOwnProperty.call(
              editedBriefValues,
              section.topicId
            );
            const rawTextValue = hasOverride
              ? editedBriefValues[section.topicId]
              : section.value ?? 'To be confirmed';
            const isTbc = section.value === null;

            const reviewItem = analysis.items.find((item) => item.topicId === section.topicId);
            const pointKind = section.source !== 'tbc'
              ? 'confirmed'
              : reviewItem?.label === 'missing'
                ? 'missing'
                : 'tbc';
            const pointText = pointKind === 'confirmed'
              ? section.source === 'answer'
                ? 'Confirmed through your explicit choice.'
                : 'Supported by the original wording.'
              : pointKind === 'missing'
                ? 'Not mentioned in the original request.'
                : 'This wording still needs clarification.';
            const cardNote = pointKind === 'confirmed'
              ? section.source === 'answer'
                ? 'your confirmed choice'
                : 'this is what you told me'
              : pointKind === 'missing'
                ? 'not mentioned yet'
                : 'still need your answer';

            const isInspected = inspectedStamp?.topicId === section.topicId;

            return (
              <motion.div
                key={section.topicId}
                animate={
                  !prefersReduced && isInspected && isTbc
                    ? { x: [0, -6, 6, -4, 4, 0] }
                    : !prefersReduced && isInspected && !isTbc
                      ? { scale: [1, 1.015, 1] }
                      : undefined
                }
                transition={{ duration: 0.36, ease: 'easeOut' }}
                onClick={(event) => {
                  const target = event.target as HTMLElement;
                  if (target.closest('textarea, button, a')) return;
                  setInspectedStamp((prev) => ({
                    topicId: section.topicId,
                    seq: (prev?.seq ?? 0) + 1,
                  }));
                }}
                className="cursor-pointer"
              >
                <BriefCard
                  title={section.topic}
                  note={cardNote}
                  tone={pointKind === 'confirmed' ? 'cream' : 'coral'}
                  tilt={index % 2 === 0 ? -0.8 : 0.8}
                  order={index}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <BriefPoint kind={pointKind} showLabel order={index}>
                        {pointText}
                      </BriefPoint>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setInspectedStamp((prev) => ({
                          topicId: section.topicId,
                          seq: (prev?.seq ?? 0) + 1,
                        }))
                      }
                      aria-label={isTbc ? `Check unconfirmed status for ${section.topic}` : `Verify confirmed receipt for ${section.topic}`}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider transition-colors cursor-pointer ${
                        isTbc
                          ? 'border-coral/45 bg-coral/15 text-coralInk hover:bg-coral/25'
                          : 'border-forest/30 bg-forest/12 text-forest hover:bg-forest/20'
                      }`}
                    >
                      {isTbc ? 'Unconfirmed · ×' : 'Verified · ✓'}
                    </button>
                  </div>

                  <AnimatePresence mode="wait">
                    {isInspected && (
                      <motion.div
                        key={`${section.topicId}-${inspectedStamp?.seq}`}
                        initial={prefersReduced ? false : { opacity: 0, y: -6, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={prefersReduced ? undefined : { opacity: 0, y: -4 }}
                        transition={{ duration: prefersReduced ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
                        className={`mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 ${
                          isTbc
                            ? 'border-coral/50 bg-coral/15 text-coralInk'
                            : 'border-forest/30 bg-forest/10 text-forestDeep'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          {isTbc ? (
                            <svg viewBox="0 0 28 28" className="h-7 w-7 shrink-0" aria-hidden="true">
                              <motion.circle
                                cx="14"
                                cy="14"
                                r="12"
                                fill="#FF6F59"
                                fillOpacity="0.18"
                                stroke="#B43B29"
                                strokeWidth="1.8"
                                initial={prefersReduced ? false : { scale: 0.5, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                transition={{ type: 'spring', stiffness: 360, damping: 18 }}
                              />
                              <motion.path
                                d="M9.5 9.5 L18.5 18.5"
                                fill="none"
                                stroke="#B43B29"
                                strokeWidth="2.4"
                                strokeLinecap="round"
                                initial={prefersReduced ? false : { pathLength: 0 }}
                                animate={{ pathLength: 1 }}
                                transition={{ duration: 0.22, delay: 0.06 }}
                              />
                              <motion.path
                                d="M18.5 9.5 L9.5 18.5"
                                fill="none"
                                stroke="#B43B29"
                                strokeWidth="2.4"
                                strokeLinecap="round"
                                initial={prefersReduced ? false : { pathLength: 0 }}
                                animate={{ pathLength: 1 }}
                                transition={{ duration: 0.22, delay: 0.2 }}
                              />
                            </svg>
                          ) : (
                            <svg viewBox="0 0 28 28" className="h-7 w-7 shrink-0" aria-hidden="true">
                              <motion.circle
                                cx="14"
                                cy="14"
                                r="12"
                                fill="#1F4D3A"
                                initial={prefersReduced ? false : { scale: 0.4, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                transition={{ type: 'spring', stiffness: 360, damping: 16 }}
                              />
                              <motion.circle
                                cx="14"
                                cy="14"
                                r="9.5"
                                fill="none"
                                stroke="#D9A441"
                                strokeWidth="1.2"
                                strokeDasharray="2 2"
                                initial={prefersReduced ? false : { rotate: -30, opacity: 0 }}
                                animate={{ rotate: 0, opacity: 1 }}
                                transition={{ duration: 0.35, delay: 0.1 }}
                              />
                              <motion.path
                                d="M8.5 14.5 L12.2 18.2 L19.8 10.5"
                                fill="none"
                                stroke="#FFF8E9"
                                strokeWidth="2.4"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                initial={prefersReduced ? false : { pathLength: 0 }}
                                animate={{ pathLength: 1 }}
                                transition={{ duration: 0.28, delay: 0.14 }}
                              />
                            </svg>
                          )}
                          <div className="text-xs">
                            <p className="font-semibold">
                              {isTbc ? 'Not confirmed yet' : 'Confirmed receipt locked'}
                            </p>
                            <p className="opacity-85">
                              {isTbc
                                ? 'Needs a decision in Step 3 or a typed value below.'
                                : section.quote
                                  ? `Quoted directly: “${section.quote}”`
                                  : 'Backed by your confirmed selection.'}
                            </p>
                          </div>
                        </div>

                        {isTbc && (
                          <button
                            type="button"
                            onClick={() => setCurrentStep(3)}
                            className="rounded-lg bg-coralInk px-3 py-1.5 text-[11px] font-medium text-cream hover:bg-forestDeep transition-colors cursor-pointer"
                          >
                            Decide now →
                          </button>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>

                {section.origin === 'ai' && (
                  <p className="mb-2 inline-flex items-center gap-1.5 font-mono text-[11px] text-forestDeep/75">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    From an AI-suggested question
                  </p>
                )}

                <label htmlFor={`brief-${section.topicId}`} className="sr-only">
                  Edit {section.topic}
                </label>
                <textarea
                  id={`brief-${section.topicId}`}
                  rows={2}
                  value={rawTextValue}
                  spellCheck={false}
                  data-gramm="false"
                  data-enable-grammarly="false"
                  readOnly={section.origin === 'ai'}
                  onChange={(e) => setEditedBriefValue(section.topicId, e.target.value)}
                  className={`mt-2 w-full rounded-xl border px-3.5 py-2.5 text-sm leading-relaxed focus:outline-none focus:ring-2 ${
                    isTbc
                      ? 'border-coral/45 bg-coral/10 text-forestDeep font-medium focus:border-coral focus:ring-coral/25'
                      : 'border-forest/15 bg-cream text-forestDeep focus:border-forest focus:ring-forest/20'
                  }`}
                />
                {section.origin === 'ai' && section.receiptQuote && (
                  <p className="mt-2 font-mono text-xs text-forestDeep/70">
                    Because you wrote: “{section.receiptQuote}”
                  </p>
                )}
              </BriefCard>
              </motion.div>
            );
          })}
        </div>

        {/* Deliverables Checklist */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto space-y-4">
          <BriefCard
            title="Deliverables checklist"
            note="items currently in your checklist"
            tone="forest"
            tilt={0}
            order={liveBrief.sections.length}
          >
            <p className="mb-4 text-xs text-cream/80">
              {liveBrief.checklist.length} of {totalSectionsCount} brief items are included.
            </p>

            {liveBrief.checklist.length === 0 ? (
              <p className="rounded-xl border border-cream/25 bg-cream/10 p-4 text-xs leading-relaxed text-cream">
                {EMPTY_STATES[3]}
              </p>
            ) : (
              <ul className="space-y-2">
                {liveBrief.checklist.map((item, idx) => {
                  const section = liveBrief.sections.find((entry) => item.startsWith(`${entry.topic}: `));
                  const reviewItem = section && analysis.items.find((entry) => entry.topicId === section.topicId);
                  const kind = !section || section.source !== 'tbc'
                    ? 'confirmed'
                    : reviewItem?.label === 'missing'
                      ? 'missing'
                      : 'tbc';
                  return (
                    <li key={`${item}-${idx}`} className="rounded-lg border border-cream/20 bg-cream/10 px-3 py-2 text-sm text-cream">
                      <BriefPoint kind={kind} order={liveBrief.sections.length + idx}>
                        {item}
                      </BriefPoint>
                    </li>
                  );
                })}
              </ul>
            )}
          </BriefCard>

          {openQuestions.length > 0 && (
            <BriefCard
              title="Questions to resolve"
              note={`${openQuestions.length} item${openQuestions.length === 1 ? '' : 's'} still open`}
              tone="gold"
              tilt={0.8}
              order={liveBrief.sections.length + 1}
            >
              <ul className="space-y-2">
                {openQuestions.map((question, index) => {
                  const reviewItem = analysis.items.find((item) => item.topicId === question.topicId);
                  return (
                    <li key={`${question.topicId}-${index}`}>
                      <BriefPoint
                        kind={reviewItem?.label === 'missing' ? 'missing' : 'tbc'}
                        order={liveBrief.sections.length + index + 1}
                      >
                        {question.text}
                      </BriefPoint>
                    </li>
                  );
                })}
              </ul>
              <button
                type="button"
                onClick={() => setCurrentStep(3)}
                className="mt-4 text-xs font-medium text-forest underline underline-offset-4 hover:text-forestDeep cursor-pointer"
              >
                Answer remaining questions
              </button>
            </BriefCard>
          )}
        </aside>
      </div>

      <YourSiteSoFar analysis={analysis} answers={answers} readOnly />
      {designDoc?.savedAt ? (
        <VisualDirectionSection doc={designDoc} answers={answers} requestText={text} briefEdits={editedBriefValues} />
      ) : designSkipped ? (
        <section className="mt-6 rounded-2xl border border-forest/15 bg-creamSoft/50 p-5 space-y-3">
          <h2 className="font-display text-lg font-semibold text-forestDeep">
            Visual direction
          </h2>
          <p className="text-sm text-forestDeep/80">
            The client skipped this part. Your freelancer will propose a look.
          </p>
          <Link
            href="/studio/gate"
            className="inline-flex min-h-10 items-center justify-center rounded-xl border border-forest/25 bg-cream px-3.5 py-2 text-xs font-medium text-forestDeep hover:border-forest"
          >
            Design your layout
          </Link>
        </section>
      ) : designDoc ? (
        <VisualDirectionSection doc={designDoc} answers={answers} requestText={text} briefEdits={editedBriefValues} />
      ) : null}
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
