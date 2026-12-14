'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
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
  CircleCheck,
  Info,
  LoaderCircle,
} from 'lucide-react';
import { StatusBadge } from '@/components/StatusBadge';
import { EMPTY_STATES } from '@/lib/copy';
import { getQuestion, getTopicsForProject } from '@/lib/engine';
import { getDecisionProgress } from '@/lib/progress';
import type { Answer, ChecklistOption, Item, OptionId, Question } from '@/lib/schemas';
import { useRheaStore } from '@/lib/store';
import { OptionStage } from '@/components/stage/OptionStage';
import { describeOption } from '@/lib/preview/describe';
import { DecideWorkspace } from '@/components/layout/DecideWorkspace';
import { aiRequestHash as createAiRequestHash } from '@/lib/ai/requestHash';

const FRIENDLY_AI_LINES = ['Finding useful follow-ups…', 'Checking what your brief may have missed…', 'Grounding each question in your words…'];

type CardNavDirection = 'forward' | 'fast-forward' | 'backward';

const RECOMMEND_REVEAL_MS = 380;
const PUZZLE_SOLVE_REDIRECT_MS = 850;
const CHOOSE_CONFIRM_MS = 420;

const JIGSAW_PIECES = [
  {
    id: 'tl',
    d: 'M12 12 H60 V22 C68 22 68 38 60 38 V60 H38 C38 68 22 68 22 60 H12 Z',
    fill: '#1F4D3A',
    from: { x: -34, y: -28, rotate: -14 },
    delay: 0,
  },
  {
    id: 'tr',
    d: 'M60 12 H108 V60 H92 C92 68 76 68 76 60 H60 V38 C68 38 68 22 60 22 Z',
    fill: '#E5A93C',
    from: { x: 34, y: -24, rotate: 12 },
    delay: 0.1,
  },
  {
    id: 'bl',
    d: 'M12 60 H22 C22 68 38 68 38 60 H60 V76 C68 76 68 92 60 92 V108 H12 Z',
    fill: '#D4654A',
    from: { x: -30, y: 30, rotate: 10 },
    delay: 0.2,
  },
  {
    id: 'br',
    d: 'M60 60 H76 C76 68 92 68 92 60 H108 V108 H60 V92 C68 92 68 76 60 76 Z',
    fill: '#2E6B52',
    from: { x: 32, y: 28, rotate: -12 },
    delay: 0.3,
  },
] as const;

const questionCardVariants = {
  initial: (dir: CardNavDirection) => ({
    opacity: 0,
    x: dir === 'backward' ? -64 : dir === 'fast-forward' ? 56 : 24,
    rotate: dir === 'backward' ? -1.4 : dir === 'fast-forward' ? 1.4 : 0,
    scale: dir === 'forward' ? 0.99 : 0.965,
  }),
  animate: {
    opacity: 1,
    x: 0,
    rotate: 0,
    scale: 1,
  },
  exit: (dir: CardNavDirection) => ({
    opacity: 0,
    x: dir === 'backward' ? 64 : dir === 'fast-forward' ? -72 : -24,
    rotate: dir === 'backward' ? 1.4 : dir === 'fast-forward' ? -1.8 : 0,
    scale: dir === 'forward' ? 0.99 : 0.96,
  }),
};

function PuzzleButtonIcon({ reduced }: { reduced: boolean | null }) {
  return (
    <svg viewBox="0 0 120 120" className="h-4 w-4 shrink-0 overflow-visible" aria-hidden="true">
      {JIGSAW_PIECES.map((piece, idx) => (
        <motion.path
          key={piece.id}
          d={piece.d}
          fill={idx === 1 ? '#F2BE5C' : idx === 2 ? '#E87A5D' : '#FBF8F1'}
          stroke="#14352A"
          strokeWidth={3}
          strokeLinejoin="round"
          initial={reduced ? false : { x: piece.from.x * 0.14, y: piece.from.y * 0.14 }}
          animate={{ x: 0, y: 0 }}
          transition={{ duration: reduced ? 0 : 0.4, delay: reduced ? 0 : idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
        />
      ))}
    </svg>
  );
}

function PuzzleSolveOverlay({ open, reduced }: { open: boolean; reduced: boolean | null }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="status"
          aria-live="polite"
          initial={reduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduced ? 0 : 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-forestDeep/35 px-4 backdrop-blur-[2px]"
        >
          <motion.div
            initial={reduced ? false : { opacity: 0, scale: 0.92, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: reduced ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="paper-card flex w-full max-w-xs flex-col items-center rounded-3xl border border-forest/20 bg-cream p-6 text-center shadow-2xl"
          >
            <div className="relative mb-4 flex h-28 w-28 items-center justify-center rounded-2xl border border-forest/15 bg-creamSoft/80 p-2">
              <svg viewBox="0 0 120 120" className="h-24 w-24 overflow-visible" aria-hidden="true">
                <rect x="12" y="12" width="96" height="96" rx="4" fill="none" stroke="#214D3B" strokeOpacity="0.18" strokeDasharray="4 4" strokeWidth="2" />
                {JIGSAW_PIECES.map((piece) => (
                  <motion.path
                    key={piece.id}
                    d={piece.d}
                    fill={piece.fill}
                    stroke="#FBF8F1"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                    initial={reduced ? false : { ...piece.from, opacity: 0.35, scale: 0.9 }}
                    animate={{ x: 0, y: 0, rotate: 0, opacity: 1, scale: [1, 1.04, 1] }}
                    transition={{
                      duration: reduced ? 0 : 0.38,
                      delay: reduced ? 0 : piece.delay,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  />
                ))}
              </svg>
              <motion.span
                aria-hidden="true"
                initial={reduced ? false : { opacity: 0, scale: 0.7 }}
                animate={{ opacity: [0, 1, 0], scale: [0.8, 1.12, 1.2] }}
                transition={{ duration: reduced ? 0 : 0.4, delay: reduced ? 0 : 0.48 }}
                className="pointer-events-none absolute inset-0 rounded-2xl ring-2 ring-gold"
              />
            </div>
            <p className="font-display text-lg font-semibold text-forestDeep">Solving your Puzzle Board…</p>
            <p className="mt-1 text-xs text-forestDeep/70">Putting your decisions into place</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function StepDecide() {
  const router = useRouter();
  const prefersReduced = useReducedMotion();
  const analysis = useRheaStore((s) => s.analysis);
  const answers = useRheaStore((s) => s.answers);
  const rewordedQuestions = useRheaStore((s) => s.rewordedQuestions);
  const aiQuestionState = useRheaStore((s) => s.aiQuestions);
  const aiEnabled = useRheaStore((s) => s.aiEnabled);
  const markAiQuestionOpened = useRheaStore((s) => s.markAiQuestionOpened);
  const currentStep = useRheaStore((s) => s.currentStep);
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

  const aiGenerationHash = useMemo(() => analysis ? createAiRequestHash(analysis.text, analysis.projectType) : null, [analysis]);
  const aiQuestions = useMemo(() => aiEnabled && aiQuestionState.status === 'ready' && aiQuestionState.requestHash === aiGenerationHash
    ? aiQuestionState.questions
    : [], [aiEnabled, aiGenerationHash, aiQuestionState]);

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
        topic: aiQuestion.topic ?? aiQuestion.topicId.replace(/^ai-/, '').replace(/-/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()),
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
  const [waitingForAi, setWaitingForAi] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [friendlyLineIndex, setFriendlyLineIndex] = useState(0);
  const [showReceiptContext, setShowReceiptContext] = useState(false);
  const [navDirection, setNavDirection] = useState<CardNavDirection>('forward');
  const [twinklingTopicId, setTwinklingTopicId] = useState<string | null>(null);
  const [pendingSuggestTopicId, setPendingSuggestTopicId] = useState<string | null>(null);
  const [isFastForwarding, setIsFastForwarding] = useState(false);
  const [isRewinding, setIsRewinding] = useState(false);
  const [isSolvingPuzzle, setIsSolvingPuzzle] = useState(false);
  const [confirmingOptionId, setConfirmingOptionId] = useState<OptionId | null>(null);
  const recommendTimerRef = useRef<number | null>(null);
  const skipTimerRef = useRef<number | null>(null);
  const rewindTimerRef = useRef<number | null>(null);
  const puzzleTimerRef = useRef<number | null>(null);
  const puzzleResetTimerRef = useRef<number | null>(null);
  const chooseTimerRef = useRef<number | null>(null);
  const previousAiStatus = useRef(aiQuestionState.status);

  useEffect(() => {
    const clearPuzzleOverlay = () => {
      if (puzzleTimerRef.current) {
        window.clearTimeout(puzzleTimerRef.current);
        puzzleTimerRef.current = null;
      }
      if (puzzleResetTimerRef.current) {
        window.clearTimeout(puzzleResetTimerRef.current);
        puzzleResetTimerRef.current = null;
      }
      setIsSolvingPuzzle(false);
    };

    window.addEventListener('pageshow', clearPuzzleOverlay);
    window.addEventListener('popstate', clearPuzzleOverlay);

    return () => {
      window.removeEventListener('pageshow', clearPuzzleOverlay);
      window.removeEventListener('popstate', clearPuzzleOverlay);
      if (recommendTimerRef.current) window.clearTimeout(recommendTimerRef.current);
      if (skipTimerRef.current) window.clearTimeout(skipTimerRef.current);
      if (rewindTimerRef.current) window.clearTimeout(rewindTimerRef.current);
      if (chooseTimerRef.current) window.clearTimeout(chooseTimerRef.current);
      if (puzzleTimerRef.current) window.clearTimeout(puzzleTimerRef.current);
      if (puzzleResetTimerRef.current) window.clearTimeout(puzzleResetTimerRef.current);
    };
  }, []);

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

  useEffect(() => {
    if (currentItem && aiQuestions.some((question) => question.topicId === currentItem.topicId)) markAiQuestionOpened(currentItem.topicId);
  }, [aiQuestions, currentItem, markAiQuestionOpened]);

  useEffect(() => {
    if (!analysis || openItems.length === 0 || safeIndex < openItems.length - 1) return;
    const controller = new AbortController();
    void Promise.all([
      import('@/lib/studio/plan'),
      import('@/lib/studio/understand'),
    ]).then(([{ BUSINESS_TYPE_PLANS }, { understandRequest }]) => {
      if (controller.signal.aborted) return;
      const u = understandRequest(analysis.text, analysis, answers);
      const cat = BUSINESS_TYPE_PLANS[u.businessType.id]?.photos;
      if (cat) return fetch(`/api/studio/photos?category=${encodeURIComponent(cat)}`, { signal: controller.signal });
    }).catch(() => {});
    return () => controller.abort();
  }, [analysis, answers, openItems.length, safeIndex]);

  useEffect(() => {
    const wasLoading = previousAiStatus.current === 'loading';
    previousAiStatus.current = aiQuestionState.status;
    if (currentStep !== 3 || !wasLoading || aiQuestionState.status !== 'ready' || !aiQuestions.length) return;
    setToast(`Added ${aiQuestions.length} questions about your business`);
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [aiQuestionState.status, aiQuestions.length, currentStep]);

  useEffect(() => {
    if (prefersReduced || aiQuestionState.status !== 'loading') return;
    const timer = window.setInterval(() => setFriendlyLineIndex((index) => (index + 1) % FRIENDLY_AI_LINES.length), 2200);
    return () => window.clearInterval(timer);
  }, [aiQuestionState.status, prefersReduced]);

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

  const existingAnswer = currentItem
    ? answers.find((a) => a.topicId === currentItem.topicId)
    : undefined;
  const isLastQuestion = openItems.length > 0 && safeIndex === openItems.length - 1 && !reviewTopicId;
  const showSuggestedBanner =
    existingAnswer?.status === 'suggested' && pendingSuggestTopicId !== currentItem?.topicId;
  const pinnedSingleId = stage.pinned[0] && stage.pinned[1] === null ? stage.pinned[0] : null;
  const confirmedChoiceId =
    existingAnswer?.status === 'confirmed' &&
    (existingAnswer.choice === 'A' || existingAnswer.choice === 'B' || existingAnswer.choice === 'C')
      ? existingAnswer.choice
      : null;
  const isSwitchingConfirmedOption =
    Boolean(confirmedChoiceId && pinnedSingleId && pinnedSingleId !== confirmedChoiceId);
  const showPuzzleBoardCta =
    isLastQuestion && existingAnswer?.status === 'confirmed' && !isSwitchingConfirmedOption && !confirmingOptionId;
  const activeOptionId = pinnedSingleId ?? confirmedChoiceId;
  const activeCandidateOption =
    activeOptionId && displayQuestion
      ? displayQuestion.options.find((option) => option.id === activeOptionId) ?? null
      : null;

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

  if (waitingForAi && aiQuestionState.status === 'loading') {
    return (
      <section className="flex h-full min-h-0 items-center justify-center overflow-y-auto p-4">
        <div role="status" className="w-full max-w-xl rounded-3xl border border-forest/15 bg-cream p-7 text-center shadow-sm">
          <LoaderCircle className="mx-auto mb-3 h-6 w-6 text-forest motion-safe:animate-spin" aria-hidden="true" />
          <h2 className="font-display text-2xl font-semibold text-forestDeep">About your business</h2>
          <p className="mt-2 text-sm text-forestDeep/75">{FRIENDLY_AI_LINES[friendlyLineIndex]}</p>

        </div>
      </section>
    );
  }

  if (openItems.length === 0 || !currentItem || !displayQuestion) {
    return (
      <section className="flex h-full min-h-0 items-center justify-center overflow-y-auto p-4 text-center">
        <div className="paper-card rounded-3xl border border-forest/15 p-8">
          <p className="font-hand text-2xl text-coralText mb-2">All clear!</p>
          <h2 className="font-display text-3xl font-semibold text-forestDeep mb-3">
            {EMPTY_STATES[2]}
          </h2>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                const skipped = useRheaStore.getState().designSkipped;
                if (!skipped) router.push('/studio/gate');
                else setCurrentStep(4);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-forest px-5 py-3 text-sm font-medium text-cream hover:bg-forestDeep cursor-pointer"
            >
              <span>Continue to design studio</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setCurrentStep(4)}
              className="inline-flex items-center gap-2 rounded-xl border border-forest/20 bg-cream px-4 py-3 text-sm font-medium text-forestDeep hover:bg-creamSoft cursor-pointer"
            >
              <span>Open brief &amp; checklist</span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  function goNextOrFinish(direction: CardNavDirection = 'forward') {
    setNavDirection(direction);
    if (reviewTopicId) {
      setReviewTopicId(null);
      return;
    }
    const nextIndex = safeIndex + 1;
    if (nextIndex < openItems.length) {
      setIndex(nextIndex);
    } else if (aiQuestionState.status === 'loading' && aiEnabled) {
      setIndex(nextIndex);
      setWaitingForAi(true);
    } else {
      clearStage();
      let hasSavedDesign = false;
      try {
        const raw = window.localStorage.getItem('rhea-design-v1');
        hasSavedDesign = Boolean(raw && raw.includes('"savedAt"'));
      } catch {
        hasSavedDesign = false;
      }
      const skipped = useRheaStore.getState().designSkipped;
      if (!skipped || hasSavedDesign) {
        router.push('/studio/gate');
      } else {
        setCurrentStep(4);
      }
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
  }

  function handleSaveCustom() {
    if (!currentItem || !customDraft.trim()) return;
    const aiQuestion = displayQuestion?.origin === 'ai' ? displayQuestion : null;
    const answer: Answer = {
      itemId: currentItem.id,
      topicId: currentItem.topicId,
      choice: 'custom',
      value: customDraft.trim(),
      status: 'confirmed',
      at: new Date().toISOString(),
      ...(aiQuestion ? { origin: 'ai' as const, snapshot: { topic: currentItem.topic, question: aiQuestion.text, optionTitle: customDraft.trim(), quote: aiQuestion.basis?.quote ?? '' } } : {}),
    };
    saveAnswer(answer);
    resolveDeferredDecisionTopic(currentItem.topicId);
    appendBoardLog({
      topicId: currentItem.topicId,
      from: existingAnswer?.status === 'confirmed' ? 'confirmed' : existingAnswer?.status === 'suggested' || currentItem.label === 'unclear' ? 'half' : 'empty',
      to: 'confirmed',
      source: aiQuestion ? 'client' : 'custom',
      at: answer.at,
      ...(aiQuestion ? { origin: 'ai' as const } : {}),
    });
    goNextOrFinish();
  }

  function handleChooseOption(option: ChecklistOption) {
    if (!currentItem) return;
    const aiQuestion = displayQuestion?.origin === 'ai' ? displayQuestion : null;
    const value = option.preview ? describeOption(option.preview) : option.title;
    const answer: Answer = {
      itemId: currentItem.id,
      topicId: currentItem.topicId,
      choice: option.id,
      value,
      status: 'confirmed',
      at: new Date().toISOString(),
      ...(aiQuestion ? { origin: 'ai' as const, snapshot: { topic: currentItem.topic, question: aiQuestion.text, optionTitle: option.title, quote: aiQuestion.basis?.quote ?? '' } } : {}),
    };
    saveAnswer(answer);
    resolveDeferredDecisionTopic(currentItem.topicId);
    appendBoardLog({
      topicId: currentItem.topicId,
      from: existingAnswer?.status === 'confirmed' ? 'confirmed' : existingAnswer?.status === 'suggested' || currentItem.label === 'unclear' ? 'half' : 'empty',
      to: 'confirmed',
      source: 'client',
      at: answer.at,
      ...(aiQuestion ? { origin: 'ai' as const } : {}),
    });
    if (isLastQuestion) {
      return;
    }
    goNextOrFinish();
  }

  function handleConfirmBottomChoice() {
    if (!activeCandidateOption || confirmingOptionId) return;
    const chosen = activeCandidateOption;
    if (prefersReduced) {
      handleChooseOption(chosen);
      return;
    }
    setConfirmingOptionId(chosen.id);
    if (chooseTimerRef.current) window.clearTimeout(chooseTimerRef.current);
    chooseTimerRef.current = window.setTimeout(() => {
      setConfirmingOptionId(null);
      handleChooseOption(chosen);
    }, CHOOSE_CONFIRM_MS);
  }

  function handleRecommendForMe() {
    if (!displayQuestion || !currentItem) return;
    const recOption = displayQuestion.options.find((o) => o.id === displayQuestion.recommended);
    if (!recOption) return;

    const topicId = currentItem.topicId;
    saveAnswer({
      itemId: currentItem.id,
      topicId,
      choice: 'suggested',
      value: recOption.preview ? describeOption(recOption.preview) : recOption.title,
      status: 'suggested',
      at: new Date().toISOString(),
    });
    openStageTopic(topicId);
    lockDecideOption(recOption.id);

    if (recommendTimerRef.current) window.clearTimeout(recommendTimerRef.current);
    if (prefersReduced) {
      setTwinklingTopicId(null);
      setPendingSuggestTopicId(null);
      return;
    }

    setTwinklingTopicId(topicId);
    setPendingSuggestTopicId(topicId);
    recommendTimerRef.current = window.setTimeout(() => {
      setTwinklingTopicId((prev) => (prev === topicId ? null : prev));
      setPendingSuggestTopicId((prev) => (prev === topicId ? null : prev));
    }, RECOMMEND_REVEAL_MS);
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
    if (chooseTimerRef.current) window.clearTimeout(chooseTimerRef.current);
    setConfirmingOptionId(null);
    clearAnswer(currentItem.topicId);
    deferDecisionTopic(currentItem.topicId);
    if (!prefersReduced) {
      setIsFastForwarding(true);
      if (skipTimerRef.current) window.clearTimeout(skipTimerRef.current);
      skipTimerRef.current = window.setTimeout(() => setIsFastForwarding(false), 320);
    }
    goNextOrFinish('fast-forward');
  }

  function handleBack() {
    setNavDirection('backward');
    if (chooseTimerRef.current) window.clearTimeout(chooseTimerRef.current);
    setConfirmingOptionId(null);
    if (!prefersReduced) {
      setIsRewinding(true);
      if (rewindTimerRef.current) window.clearTimeout(rewindTimerRef.current);
      rewindTimerRef.current = window.setTimeout(() => setIsRewinding(false), 320);
    }
    if (reviewTopicId) {
      setReviewTopicId(null);
      return;
    }
    if (safeIndex > 0) setIndex(safeIndex - 1);
  }

  function handleSolveAndOpenPuzzleBoard() {
    if (chooseTimerRef.current) window.clearTimeout(chooseTimerRef.current);
    setConfirmingOptionId(null);
    clearStage();
    if (prefersReduced) {
      setIsSolvingPuzzle(false);
      router.push('/studio/gate');
      return;
    }

    router.prefetch('/studio/gate');
    setIsSolvingPuzzle(true);
    if (puzzleTimerRef.current) window.clearTimeout(puzzleTimerRef.current);
    if (puzzleResetTimerRef.current) window.clearTimeout(puzzleResetTimerRef.current);

    puzzleTimerRef.current = window.setTimeout(() => {
      puzzleTimerRef.current = null;
      router.push('/studio/gate');
      puzzleResetTimerRef.current = window.setTimeout(() => {
        puzzleResetTimerRef.current = null;
        setIsSolvingPuzzle(false);
      }, 250);
    }, PUZZLE_SOLVE_REDIRECT_MS);
  }

  return (
    <motion.section
      initial={prefersReduced ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="relative h-full min-h-0 w-full overflow-hidden"
    >
      <DecideWorkspace stageOpen={stageOpen} stageWidthPercent={stageWidthPercent}>
        <PuzzleSolveOverlay open={isSolvingPuzzle} reduced={prefersReduced} />
        {toast && <div role="status" aria-live="polite" className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-2xl border border-forest/20 bg-forestDeep px-4 py-3 text-sm text-cream shadow-xl"><CircleCheck className="h-4 w-4" aria-hidden="true" />{toast}</div>}
        <p className="sr-only" aria-live="polite">
          Preview stage {stageOpen ? 'open' : 'closed'}
        </p>
        <div className="decide-question-panel absolute inset-0 min-h-0 overflow-y-auto overscroll-contain">
          <div className="mx-auto w-full max-w-[720px] px-4 py-4 sm:px-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2" aria-label="Question progress">
              <p className="font-mono text-xs text-forestDeep/75" aria-live="polite">
                Question {safeIndex + 1} of {progress.total}
              </p>
              <div className="flex flex-wrap items-center gap-2" />
            </div>

            {displayQuestion.origin === 'ai' && currentItem.id === openItems.find((item) => item.id.startsWith('ai-'))?.id && (
              <div className="mb-4 flex items-center gap-2 border-y border-forest/15 py-2 text-sm font-semibold text-forestDeep">
                <Sparkles className="h-4 w-4 text-forest" aria-hidden="true" />
                <span>About your business</span>
              </div>
            )}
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
                        isCurrent ? 'w-7 border-2 border-forest bg-cream' : isDeferred ? 'w-3 border border-dashed border-gold bg-gold/15' : isDone ? 'w-3 bg-forest' : 'w-3 border border-forest/45 bg-transparent'
                      }`}
                    />
                    <span className="sr-only">{status}</span>
                  </button>
                );
              })}
            </div>

      {/* Active Question Card */}
      <AnimatePresence mode="wait" custom={navDirection} initial={false}>
        <motion.div
          key={displayQuestion.itemId}
          custom={navDirection}
          variants={questionCardVariants}
          initial={prefersReduced ? false : 'initial'}
          animate="animate"
          exit={prefersReduced ? undefined : 'exit'}
          transition={
            prefersReduced
              ? { duration: 0 }
              : navDirection === 'fast-forward'
                ? { duration: 0.22, ease: [0.32, 0, 0.2, 1] }
                : { type: 'spring', stiffness: 350, damping: 30, mass: 0.85 }
          }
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
          {displayQuestion.origin === 'ai' && (
            <details className="group relative">
              <summary className="inline-flex cursor-pointer list-none items-center gap-1 rounded-full border border-forest/20 bg-forest/5 px-2.5 py-1 text-[11px] font-medium text-forestDeep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                {displayQuestion.source === 'fallback' ? 'Offline suggestion' : 'AI-suggested'}
              </summary>
              <span className="absolute right-0 top-full z-30 mt-2 w-64 rounded-xl border border-forest/15 bg-cream p-3 text-xs font-normal leading-relaxed text-forestDeep shadow-lg">
                {displayQuestion.source === 'fallback'
                  ? 'A rules-based suggestion based on details that are missing or unclear in your request.'
                  : 'Written by an AI from your own words. Effects are general. Your freelancer confirms them.'}
              </span>
            </details>
          )}
        </div>

        <h2 className="font-display text-2xl sm:text-3xl font-semibold text-forestDeep leading-snug mb-2">
          {displayQuestion.text}
        </h2>

        <p className="font-hand text-xl text-coralText mb-6">
          Why it matters: {displayQuestion.whyItMatters}
        </p>
        {displayQuestion.basis?.kind === 'missing-topic' ? (
          <p className="mb-6 rounded-xl border-l-4 border-gold bg-gold/10 px-4 py-3 text-sm text-forestDeep">
            This topic is not mentioned in your request yet.
          </p>
        ) : displayQuestion.basis?.quote ? (
          <div className="relative mb-6">
            <button type="button" aria-expanded={showReceiptContext} onMouseEnter={() => setShowReceiptContext(true)} onMouseLeave={(event) => { if (!event.currentTarget.matches(':focus')) setShowReceiptContext(false); }} onFocus={() => setShowReceiptContext(true)} onBlur={() => setShowReceiptContext(false)} onClick={() => setShowReceiptContext((value) => !value)} className="w-full rounded-xl border-l-4 border-gold bg-gold/10 px-4 py-3 text-left text-sm text-forestDeep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest">
              Because you wrote: “{displayQuestion.basis.quote}”
            </button>
            {showReceiptContext && (
              <div className="absolute left-0 right-0 top-full z-30 mt-2 max-h-40 overflow-y-auto rounded-xl border border-forest/15 bg-cream p-3 text-xs leading-relaxed text-forestDeep shadow-lg">
                <p className="mb-1 font-semibold">Original request</p>
                {(() => {
                  const quote = displayQuestion.basis?.quote ?? '';
                  const offset = analysis.text.toLocaleLowerCase().indexOf(quote.toLocaleLowerCase());
                  return offset < 0 ? analysis.text : <>{analysis.text.slice(0, offset)}<mark className="rounded bg-gold/70 px-0.5">{analysis.text.slice(offset, offset + quote.length)}</mark>{analysis.text.slice(offset + quote.length)}</>;
                })()}
              </div>
            )}
          </div>
        ) : null}

        {/* Suggested Banner */}
        <AnimatePresence>
          {showSuggestedBanner && existingAnswer?.status === 'suggested' && (
            <motion.div
              role="status"
              initial={prefersReduced ? false : { opacity: 0, y: -8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={prefersReduced ? undefined : { opacity: 0, y: -6, scale: 0.98 }}
              transition={prefersReduced ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 26 }}
              className="mb-6 rounded-2xl border-2 border-gold bg-gold/15 p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm"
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
            </motion.div>
          )}
        </AnimatePresence>

        {/* Two Option Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
          {displayQuestion.options.map((opt) => {
            const isSelected =
              existingAnswer?.status === 'confirmed' && existingAnswer.choice === opt.id;
            const isPinned = stage.pinned[0] === opt.id && stage.pinned[1] === null;
            const isConfirmingThis = confirmingOptionId === opt.id;
            const showTopRightTick = isConfirmingThis || isSelected;
            const isTwinkleTarget =
              !prefersReduced && twinklingTopicId === currentItem.topicId && displayQuestion.recommended === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={(event) => handleSelectOption(opt.id, event.currentTarget)}
                onMouseEnter={(event) => previewOptionFromCard(opt.id, event.currentTarget)}
                onFocus={(event) => previewOptionFromCard(opt.id, event.currentTarget)}
                aria-pressed={stage.pinned.includes(opt.id)}
                className={`relative text-left rounded-2xl border-2 p-5 focus-visible:outline-2 focus-visible:outline-forest cursor-pointer transition-colors ${
                  isSelected || isConfirmingThis
                    ? 'border-forest bg-forest/10 shadow-md'
                    : isPinned
                      ? 'border-forest/70 bg-cream shadow-sm'
                      : 'border-forest/15 bg-cream hover:border-forest hover:shadow-sm'
                } ${isTwinkleTarget ? 'ring-2 ring-gold/80 border-gold bg-gold/10' : ''}`}
              >
                <AnimatePresence>
                  {showTopRightTick && (
                    <motion.span
                      key={`card-tick-${opt.id}`}
                      aria-hidden="true"
                      initial={prefersReduced ? false : { scale: 0, opacity: 0, rotate: -20 }}
                      animate={{ scale: 1, opacity: 1, rotate: 0 }}
                      exit={prefersReduced ? undefined : { scale: 0, opacity: 0 }}
                      transition={prefersReduced ? { duration: 0 } : { type: 'spring', stiffness: 460, damping: 22 }}
                      className="absolute top-3 right-3 inline-flex h-6 w-6 items-center justify-center rounded-full bg-forest text-cream shadow-sm"
                    >
                      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
                        <motion.path
                          d="M3.5 8.5 6.5 11.5 12.5 4.5"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          initial={prefersReduced ? false : { pathLength: 0 }}
                          animate={{ pathLength: 1 }}
                          transition={{ duration: prefersReduced ? 0 : 0.24, delay: prefersReduced ? 0 : 0.05 }}
                        />
                      </svg>
                    </motion.span>
                  )}
                </AnimatePresence>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-forest text-cream text-xs font-mono font-semibold">
                    {opt.id}
                  </span>
                  {displayQuestion.recommended === opt.id && (
                    <span className={`font-mono text-[11px] text-forestDeep ${showTopRightTick ? 'pr-8' : ''}`}>
                      Common choice
                    </span>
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

        {aiQuestionState.status === 'loading' && aiEnabled && !aiQuestions.length && displayQuestion.origin !== 'ai' && safeIndex === openItems.length - 1 && (
          <div role="status" className="mb-5 border-y border-forest/15 py-3">
            <p className="inline-flex items-center gap-2 text-sm font-medium text-forestDeep"><Sparkles className="h-4 w-4" aria-hidden="true" />About your business</p>
            <div className="mt-2 flex items-center gap-2 text-xs text-forestDeep/70"><LoaderCircle className="h-3.5 w-3.5 motion-safe:animate-spin" aria-hidden="true" />{FRIENDLY_AI_LINES[friendlyLineIndex]}</div>
          </div>
        )}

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
        </div>

        <div className="mt-4 bg-creamSoft py-2 min-[1100px]:sticky min-[1100px]:bottom-0 min-[1100px]:z-10">
          <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              {displayQuestion.recommended && (
                <motion.button
                  type="button"
                  onClick={handleRecommendForMe}
                  whileTap={prefersReduced ? undefined : { scale: 0.96 }}
                  animate={
                    !prefersReduced && twinklingTopicId === currentItem.topicId
                      ? { scale: [1, 1.05, 0.98, 1.03, 1] }
                      : { scale: 1 }
                  }
                  transition={{ duration: 0.36 }}
                  className="relative inline-flex items-center gap-1.5 overflow-visible rounded-xl border border-gold bg-gold/20 px-3.5 py-2 text-xs font-medium text-forestDeep hover:bg-gold/30 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <motion.span
                    animate={
                      !prefersReduced && twinklingTopicId === currentItem.topicId
                        ? { rotate: [0, -22, 24, -12, 0], scale: [1, 1.4, 0.95, 1.25, 1] }
                        : { rotate: 0, scale: 1 }
                    }
                    transition={{ duration: 0.36 }}
                    className="inline-flex"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-forestDeep" aria-hidden="true" />
                  </motion.span>
                  <span>Recommend for me</span>
                  <AnimatePresence>
                    {!prefersReduced && twinklingTopicId === currentItem.topicId && (
                      <>
                        <motion.span
                          aria-hidden="true"
                          initial={{ opacity: 0, scale: 0.5 }}
                          animate={{ opacity: [0, 1, 0], scale: [0.7, 1.25, 1.4], y: [0, -6, -9] }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.36 }}
                          className="pointer-events-none absolute -top-1.5 right-1 text-xs text-gold"
                        >
                          ✦
                        </motion.span>
                        <motion.span
                          aria-hidden="true"
                          initial={{ opacity: 0, scale: 0.4 }}
                          animate={{ opacity: [0, 1, 0], scale: [0.6, 1.15, 1.3], x: [0, -4, -6], y: [0, -4, -7] }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.34, delay: 0.05 }}
                          className="pointer-events-none absolute -top-1 left-2 text-[10px] text-forest"
                        >
                          ✦
                        </motion.span>
                      </>
                    )}
                  </AnimatePresence>
                </motion.button>
              )}

              {displayQuestion.origin === 'ai' && (
                <button
                  type="button"
                  aria-disabled="true"
                  aria-label="Recommend for me is unavailable"
                  title="Not available for AI-suggested questions"
                  className="group relative inline-flex cursor-not-allowed items-center gap-1 rounded-xl px-2 py-2 text-xs text-forestDeep/65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
                >
                  <Info className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="pointer-events-none absolute bottom-full left-0 mb-2 hidden w-56 rounded-lg bg-forestDeep px-3 py-2 text-left text-xs text-cream shadow group-hover:block group-focus-visible:block">
                    Not available for AI-suggested questions
                  </span>
                </button>
              )}

              <motion.button
                type="button"
                onClick={handleDecideLater}
                whileTap={prefersReduced ? undefined : { scale: 0.97, x: 3 }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-forest/20 bg-cream px-3.5 py-2 text-xs font-medium text-forestDeep/80 hover:bg-creamSoft transition-colors cursor-pointer whitespace-nowrap"
              >
                <motion.span
                  animate={!prefersReduced && isFastForwarding ? { x: [0, 6, 0], scale: [1, 1.15, 1] } : { x: 0, scale: 1 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="inline-flex"
                >
                  <SkipForward className="w-3.5 h-3.5" aria-hidden="true" />
                </motion.span>
                <span>Decide later</span>
              </motion.button>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {(safeIndex > 0 || Boolean(reviewTopicId)) && (
                <motion.button
                  type="button"
                  onClick={handleBack}
                  whileTap={prefersReduced ? undefined : { scale: 0.97, x: -3 }}
                  className="inline-flex items-center gap-1 rounded-xl border border-forest/20 bg-cream px-3 py-2 text-xs font-medium text-forestDeep hover:bg-creamSoft cursor-pointer whitespace-nowrap"
                >
                  <motion.span
                    animate={!prefersReduced && isRewinding ? { x: [0, -5, 0] } : { x: 0 }}
                    transition={{ duration: 0.28 }}
                    className="inline-flex"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  </motion.span>
                  <span>Back</span>
                </motion.button>
              )}

              <AnimatePresence mode="wait" initial={false}>
                {showPuzzleBoardCta ? (
                  <motion.button
                    key="puzzle-board-cta"
                    type="button"
                    onClick={handleSolveAndOpenPuzzleBoard}
                    onMouseEnter={() => router.prefetch('/studio/gate')}
                    onFocus={() => router.prefetch('/studio/gate')}
                    initial={prefersReduced ? false : { opacity: 0, scale: 0.92, y: 4 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={prefersReduced ? undefined : { opacity: 0, scale: 0.94 }}
                    transition={prefersReduced ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 26 }}
                    whileHover={prefersReduced ? undefined : { scale: 1.02 }}
                    whileTap={prefersReduced ? undefined : { scale: 0.97 }}
                    className="inline-flex items-center gap-2 rounded-xl bg-forestDeep px-4 py-2 text-xs font-medium text-cream hover:bg-forest transition-colors cursor-pointer whitespace-nowrap shadow-sm"
                  >
                    <PuzzleButtonIcon reduced={prefersReduced} />
                    <span>Puzzle Board</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </motion.button>
                ) : (
                  <motion.button
                    key="choose-this-cta"
                    type="button"
                    disabled={!activeCandidateOption || Boolean(confirmingOptionId)}
                    onClick={handleConfirmBottomChoice}
                    initial={prefersReduced ? false : { opacity: 0, scale: 0.96 }}
                    animate={
                      confirmingOptionId
                        ? { opacity: 1, scale: [1, 1.04, 1] }
                        : { opacity: 1, scale: 1 }
                    }
                    exit={prefersReduced ? undefined : { opacity: 0, scale: 0.92 }}
                    transition={{ duration: prefersReduced ? 0 : 0.24 }}
                    whileTap={!prefersReduced && activeCandidateOption ? { scale: 0.96 } : undefined}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-medium transition-colors duration-300 whitespace-nowrap ${
                      confirmingOptionId
                        ? 'border-forest bg-forest text-cream shadow-sm cursor-default'
                        : activeCandidateOption
                          ? 'border-forest/35 bg-white text-forestDeep hover:border-forest cursor-pointer shadow-xs'
                          : 'border-forest/20 bg-white text-forestDeep/45 cursor-not-allowed'
                    }`}
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      {confirmingOptionId ? (
                        <motion.span
                          key="chosen-tick"
                          initial={prefersReduced ? false : { scale: 0, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={prefersReduced ? { duration: 0 } : { type: 'spring', stiffness: 500, damping: 24 }}
                          className="inline-flex items-center"
                        >
                          <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" aria-hidden="true">
                            <motion.path
                              d="M3.5 8.5 6.5 11.5 12.5 4.5"
                              stroke="currentColor"
                              strokeWidth="2.2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              initial={prefersReduced ? false : { pathLength: 0 }}
                              animate={{ pathLength: 1 }}
                              transition={{ duration: prefersReduced ? 0 : 0.22 }}
                            />
                          </svg>
                        </motion.span>
                      ) : null}
                    </AnimatePresence>
                    <span>Choose this</span>
                  </motion.button>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div className="mt-2 flex justify-end">
            <button
              type="button"
              onClick={() => setCurrentStep(4)}
              className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-forestDeep/65 hover:text-forestDeep hover:underline underline-offset-4 transition-colors cursor-pointer"
            >
              <span>View brief</span>
              <ArrowRight className="w-3 h-3" aria-hidden="true" />
            </button>
          </div>
        </div>
        </motion.div>
      </AnimatePresence>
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
