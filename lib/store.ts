'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AuthUser } from '@/lib/auth';
import { analyze } from '@/lib/engine';
import { getQuestion } from '@/lib/engine';
import { validRewordedText } from '@/lib/llm/questionRewording';
import { validateRate, type FreelancerRate } from '@/lib/cost';
import type {
  Analysis,
  Answer,
  BoardLogEntry,
  ChangeRequest,
  ProjectType,
  OptionId,
  Question,
} from '@/lib/schemas';

export type WorkflowStep = 1 | 2 | 3 | 4;
export type StageMode = 'idle' | 'zooming' | 'explaining' | 'previewing' | 'comparing';

export interface OptionStageState {
  activeTopicId: string | null;
  mode: StageMode;
  hoverOptionId: OptionId | null;
  pinned: [OptionId | null, OptionId | null];
  seenZoom: boolean;
}

export interface DecideUiState {
  stageWidthPercent: number;
  stageOpen: boolean;
  stageDismissed: boolean;
  sessionTopicIds: string[];
  deferredTopicIds: string[];
}

export type AiQuestionStatus = 'idle' | 'loading' | 'ready' | 'failed' | 'disabled';
export type AiQuestionSource = 'ai' | 'fallback';
export interface AiQuestionsState {
  status: AiQuestionStatus;
  questions: Question[];
  requestHash: string | null;
  source?: AiQuestionSource | null;
  message?: string | null;
}

interface RheaState {
  user: AuthUser | null;
  authChecked: boolean;
  text: string;
  projectType: ProjectType;
  analysis: Analysis | null;
  answers: Answer[];
  currentStep: WorkflowStep;
  hoveredItemId: string | null;
  editedBriefValues: Record<string, string>;
  rewordedQuestions: Record<string, Question>;
  aiQuestions: AiQuestionsState;
  aiConsent: 'unset' | 'accepted' | 'declined';
  aiEnabled: boolean;
  aiRegeneratedHash: string | null;
  aiTryCount?: number;
  openedAiQuestionIds: string[];
  questionIndex: number;
  customDrafts: Record<string, string>;
  revision: number;
  changeRequests: ChangeRequest[];
  boardLog: BoardLogEntry[];
  designSkipped: boolean;
  setDesignSkipped: (skipped: boolean) => void;
  activeTopicId: string | null;
  previewOption: { topicId: string; optionId: OptionId } | null;
  stage: OptionStageState;
  ui: DecideUiState;
  rate: FreelancerRate | null;

  setUser: (user: AuthUser | null) => void;
  setAuthChecked: (checked: boolean) => void;
  setText: (text: string) => void;
  setProjectType: (projectType: ProjectType) => void;
  runAnalysis: (replaceApproved?: boolean) => Analysis | null;
  setCurrentStep: (step: WorkflowStep) => void;
  setHoveredItemId: (itemId: string | null) => void;
  saveAnswer: (answer: Answer) => void;
  clearAnswer: (topicId: string) => void;
  setEditedBriefValue: (topicId: string, value: string) => void;
  clearEditedBriefValue: (topicId: string) => void;
  setRewordedQuestion: (itemId: string, question: Question, revision: number) => void;
  setAiConsent: (choice: 'accepted' | 'declined') => void;
  setAiEnabled: (enabled: boolean) => void;
  startAiQuestions: (requestHash: string, manual?: boolean) => boolean;
  completeAiQuestions: (requestHash: string, status: AiQuestionStatus, questions?: Question[], source?: AiQuestionSource | null, message?: string | null) => void;
  cancelAiQuestions: (requestHash: string) => void;
  markAiQuestionOpened: (topicId: string) => void;
  setQuestionIndex: (index: number) => void;
  setCustomDraft: (topicId: string, value: string) => void;
  addChangeRequest: (change: ChangeRequest) => void;
  updateChangeRequest: (id: string, patch: Partial<ChangeRequest>) => void;
  appendBoardLog: (entry: BoardLogEntry) => void;
  setActiveTopicId: (topicId: string | null) => void;
  setPreviewOption: (topicId: string, optionId: OptionId) => void;
  clearPreviewOption: (topicId?: string) => void;
  openTopic: (topicId: string) => void;
  hoverOption: (optionId: OptionId | null) => void;
  previewDecideOption: (optionId: OptionId) => boolean;
  lockDecideOption: (optionId: OptionId) => void;
  toggleDecideOptionLock: (optionId: OptionId) => void;
  compareDecideOptions: (first: OptionId, second: OptionId) => void;
  pinOption: (optionId: OptionId) => void;
  unpinOption: (optionId: OptionId) => void;
  setStageWidthPercent: (percent: number) => void;
  openDecideStage: () => void;
  closeDecideStage: () => void;
  startDecisionSession: (topicIds: string[]) => void;
  deferDecisionTopic: (topicId: string) => void;
  resolveDeferredDecisionTopic: (topicId: string) => void;
  finishZoom: () => void;
  skipZoom: () => void;
  clear: () => void;
  setRate: (rate: FreelancerRate) => void;
  clearRate: () => void;
  resetFlow: () => void;
}

export function hasCurrentAnalysis(state: Pick<RheaState, 'analysis' | 'text' | 'projectType'>): boolean {
  return state.analysis !== null && state.analysis.text === state.text && state.analysis.projectType === state.projectType;
}

export function hasDraftWork(state: Pick<RheaState, 'answers' | 'editedBriefValues' | 'customDrafts'>): boolean {
  return state.answers.length > 0 || Object.keys(state.editedBriefValues).length > 0 ||
    Object.values(state.customDrafts).some((value) => value.trim().length > 0);
}

function canEdit(state: RheaState) { return hasCurrentAnalysis(state); }
function openItem(state: RheaState, topicId: string) {
  return state.analysis?.items.find((item) => item.topicId === topicId && item.label !== 'confirmed') ??
    (state.aiQuestions.questions.some((question) => question.topicId === topicId) ? {
      id: state.aiQuestions.questions.find((question) => question.topicId === topicId)!.itemId,
      topicId, topic: state.aiQuestions.questions.find((question) => question.topicId === topicId)!.topic ?? state.aiQuestions.questions.find((question) => question.topicId === topicId)!.topicId,
      label: 'missing' as const, reason: 'AI generated follow-up question.', priority: 2 as const, blocksWork: false,
    } : undefined);
}

export const useRheaStore = create<RheaState>()(persist((set, get) => ({
  user: null,
  authChecked: false,
  text: '',
  projectType: 'website',
  analysis: null,
  answers: [],
  currentStep: 1,
  hoveredItemId: null,
  editedBriefValues: {},
  rewordedQuestions: {},
  aiQuestions: { status: 'idle', questions: [], requestHash: null },
  aiConsent: 'unset',
  aiEnabled: false,
  aiRegeneratedHash: null,
  aiTryCount: 0,
  openedAiQuestionIds: [],
  questionIndex: 0,
  customDrafts: {},
  revision: 0,
  changeRequests: [],
  boardLog: [],
  designSkipped: false,
  setDesignSkipped: (designSkipped) => set({ designSkipped }),
  activeTopicId: null,
  previewOption: null,
  stage: { activeTopicId: null, mode: 'idle', hoverOptionId: null, pinned: [null, null], seenZoom: false },
  ui: { stageWidthPercent: 45, stageOpen: false, stageDismissed: false, sessionTopicIds: [], deferredTopicIds: [] },
  rate: null,

  setUser: (user) => set((state) => {
    if (user && !state.user) return { user };
    if (user && state.user?.email === user.email && state.user.role === user.role) return { user };
    {
      return { ...state, user, text: '', projectType: 'website', analysis: null, answers: [], currentStep: 1, hoveredItemId: null,
        editedBriefValues: {}, rewordedQuestions: {}, aiQuestions: { status: 'idle', questions: [], requestHash: null }, aiConsent: 'unset', aiEnabled: false, aiRegeneratedHash: null, openedAiQuestionIds: [], questionIndex: 0, customDrafts: {}, revision: state.revision + 1 };
    }
  }),
  setAuthChecked: (authChecked) => set({ authChecked }),
  setText: (text) => set((s) => s.text === text ? s : { text, currentStep: 1, revision: s.revision + 1 }),
  setProjectType: (projectType) => set((s) => s.projectType === projectType ? s : { projectType, currentStep: 1, revision: s.revision + 1 }),

  runAnalysis: (replaceApproved = false) => {
    const state = get();
    if (!state.user || state.currentStep !== 1 || !state.text.trim()) return null;
    if (hasCurrentAnalysis(state)) { set({ currentStep: 2 }); return state.analysis; }
    if (hasDraftWork(state) && !replaceApproved) return null;
    const analysis = analyze(state.text, state.projectType);
    set({
      revision: state.revision + 1, questionIndex: 0, customDrafts: {},
      analysis,
      answers: [],
      hoveredItemId: null,
      editedBriefValues: {},
      rewordedQuestions: {},
      openedAiQuestionIds: [],
      activeTopicId: null,
      previewOption: null,
      currentStep: 2,
      ui: { ...get().ui, stageOpen: false, stageDismissed: false, sessionTopicIds: [], deferredTopicIds: [] },
    });
    return analysis;
  },

  setCurrentStep: (currentStep) => set((s) => !s.user || (currentStep !== 1 && !hasCurrentAnalysis(s)) ? s : { currentStep, hoveredItemId: null }),
  setHoveredItemId: (hoveredItemId) => set((s) => canEdit(s) ? { hoveredItemId } : s),

  saveAnswer: (answer) =>
    set((state) => {
      const item = openItem(state, answer.topicId);
      if (!canEdit(state) || !item || item.id !== answer.itemId || !answer.value.trim()) return state;
      const aiQuestion = state.aiQuestions.questions.find((question) => question.topicId === answer.topicId);
      if (aiQuestion && (answer.origin !== 'ai' || answer.status !== 'confirmed' || !answer.snapshot || answer.snapshot.quote !== aiQuestion.basis?.quote)) return state;
      if (answer.origin === 'ai' && (!aiQuestion || answer.status !== 'confirmed' || !answer.snapshot || answer.choice === 'suggested')) return state;
      if (state.answers.some((a) => a.topicId === answer.topicId && a.status === 'confirmed') && answer.status === 'suggested') return state;
      const filtered = state.answers.filter((a) => a.topicId !== answer.topicId);
      return { answers: [...filtered, answer] };
    }),

  clearAnswer: (topicId) => set((state) => !canEdit(state) || !openItem(state, topicId) ? state : ({ answers: state.answers.filter((a) => a.topicId !== topicId) })),

  setEditedBriefValue: (topicId, value) => set((state) => !canEdit(state) || !state.analysis?.items.some((i) => i.topicId === topicId) ? state : ({ editedBriefValues: { ...state.editedBriefValues, [topicId]: value } })),
  clearEditedBriefValue: (topicId) => set((state) => { const values = { ...state.editedBriefValues }; delete values[topicId]; return !canEdit(state) ? state : { editedBriefValues: values }; }),

  setRewordedQuestion: (itemId, question, revision) => set((state) => {
    const item = openItem(state, question.topicId);
    if (!canEdit(state) || state.currentStep !== 3 || state.revision !== revision || !item || item.id !== itemId || question.itemId !== itemId || state.answers.some((a) => a.itemId === itemId)) return state;
    const base = state.analysis && getQuestion(item, state.analysis.projectType);
    if (!base || !validRewordedText(question.text)) return state;
    return { rewordedQuestions: { ...state.rewordedQuestions, [itemId]: { ...base, text: question.text } } };
  }),
  setAiConsent: (choice) => set({
    aiConsent: choice,
    aiEnabled: choice === 'accepted',
    aiQuestions: { status: 'idle', questions: [], requestHash: null, source: null, message: null },
    aiRegeneratedHash: null,
    openedAiQuestionIds: [],
  }),
  setAiEnabled: (enabled) => set((state) => {
    if (state.aiConsent !== 'accepted' && enabled) return state;
    if (state.aiEnabled === enabled) return state;
    if (!enabled && state.aiQuestions.status === 'loading') {
      return {
        aiEnabled: false,
        aiQuestions: { status: 'idle', questions: [], requestHash: null, source: null, message: null },
        aiRegeneratedHash: null,
      };
    }
    if (enabled && (state.aiQuestions.status === 'failed' || state.aiQuestions.status === 'disabled')) {
      return {
        aiEnabled: true,
        aiQuestions: { status: 'idle', questions: [], requestHash: null, source: null, message: null },
        aiRegeneratedHash: null,
      };
    }
    return { aiEnabled: enabled };
  }),
  startAiQuestions: (requestHash, manual = false) => {
    const state = get();
    if (!state.analysis || state.aiConsent !== 'accepted' || !state.aiEnabled) return false;
    const sameHash = state.aiQuestions.requestHash === requestHash;
    const currentTries = sameHash ? (state.aiTryCount ?? 0) : 0;
    if (manual && (state.aiRegeneratedHash === requestHash || currentTries >= 3)) return false;
    if (sameHash && state.aiQuestions.status === 'loading') return false;
    if (!manual && sameHash && (state.aiQuestions.status === 'ready' || state.aiQuestions.status === 'disabled')) return false;
    if (!manual && sameHash && state.aiQuestions.status === 'failed') return false;
    const nextTries = manual ? currentTries + 1 : currentTries;
    set({
      aiQuestions: { status: 'loading', questions: [], requestHash, source: null, message: null },
      openedAiQuestionIds: sameHash ? state.openedAiQuestionIds : [],
      aiTryCount: nextTries,
      ...(manual && nextTries >= 3 ? { aiRegeneratedHash: requestHash } : {}),
    });
    return true;
  },
  completeAiQuestions: (requestHash, status, questions = [], source = 'ai', message = null) => set((state) => {
    if (state.aiQuestions.requestHash !== requestHash || state.aiQuestions.status !== 'loading') return state;
    const safeQuestions = status === 'ready' ? questions.filter((question) =>
      question.origin === 'ai' && question.itemId.startsWith('ai-') && question.options.length === 2
    ).slice(0, 5) : [];
    const finalStatus = status === 'ready' && safeQuestions.length < 3 ? 'failed' : status;
    const finalMessage = finalStatus === 'failed' && status === 'ready'
      ? 'The question service did not return enough usable suggestions. Please retry.'
      : message;
    return {
      aiQuestions: {
        status: finalStatus,
        questions: finalStatus === 'ready' ? safeQuestions : [],
        requestHash,
        source: finalStatus === 'ready' ? source : null,
        message: finalMessage,
      },
      ...(finalStatus !== 'ready' && state.aiRegeneratedHash === requestHash ? { aiRegeneratedHash: null } : {}),
    };
  }),
  cancelAiQuestions: (requestHash) => set((state) => state.aiQuestions.requestHash !== requestHash || state.aiQuestions.status !== 'loading'
    ? state : {
        aiQuestions: { status: 'idle', questions: [], requestHash: null, source: null, message: null },
        ...(state.aiRegeneratedHash === requestHash ? { aiRegeneratedHash: null } : {}),
      }),
  markAiQuestionOpened: (topicId) => set((state) => state.openedAiQuestionIds.includes(topicId)
    ? state : { openedAiQuestionIds: [...state.openedAiQuestionIds, topicId] }),
  setQuestionIndex: (questionIndex) => set((state) => { const count = state.analysis?.items.filter((i) => i.label !== 'confirmed').length ?? 0; return !canEdit(state) || !Number.isInteger(questionIndex) || questionIndex < 0 || questionIndex >= count ? state : { questionIndex }; }),
  setCustomDraft: (topicId, value) => set((state) => !canEdit(state) || !openItem(state, topicId) ? state : { customDrafts: { ...state.customDrafts, [topicId]: value } }),

  addChangeRequest: (change) =>
    set((state) => ({ changeRequests: [...state.changeRequests, change] })),

  updateChangeRequest: (id, patch) =>
    set((state) => ({
      changeRequests: state.changeRequests.map((change) =>
        change.id === id ? { ...change, ...patch } : change
      ),
    })),

  appendBoardLog: (entry) =>
    set((state) => ({ boardLog: [...state.boardLog, entry] })),

  setActiveTopicId: (activeTopicId) =>
    set({ activeTopicId, previewOption: null }),

  setPreviewOption: (topicId, optionId) =>
    set({ previewOption: { topicId, optionId } }),

  clearPreviewOption: (topicId) =>
    set((state) => {
      if (topicId && state.previewOption?.topicId !== topicId) return state;
      return { previewOption: null };
    }),

  openTopic: (activeTopicId) => set((state) => ({
    stage: { activeTopicId, mode: 'zooming', hoverOptionId: null, pinned: [null, null], seenZoom: state.stage.seenZoom },
  })),

  hoverOption: (hoverOptionId) => set((state) => ({
    stage: {
      ...state.stage,
      hoverOptionId,
      mode: hoverOptionId ? (state.stage.pinned[0] && state.stage.pinned[1] ? 'comparing' : 'previewing') : (state.stage.pinned[0] && state.stage.pinned[1] ? 'comparing' : 'explaining'),
    },
  })),

  // Passive exploration cannot reopen a dismissed panel or interrupt a lock.
  previewDecideOption: (optionId) => {
    const state = get();
    if (state.ui.stageDismissed && !state.ui.stageOpen) return false;
    if (state.stage.pinned.some((id) => id !== null)) return false;
    if (state.ui.stageOpen && state.stage.hoverOptionId === optionId) return true;
    set({
      ui: { ...state.ui, stageOpen: true },
      stage: { ...state.stage, hoverOptionId: optionId, mode: 'previewing' },
    });
    return true;
  },

  // Explicit programmatic locks (such as recommendations) are idempotent.
  lockDecideOption: (optionId) => set((state) => {
    if (state.ui.stageOpen && state.stage.pinned[0] === optionId &&
        state.stage.pinned[1] === null && state.stage.hoverOptionId === null) return state;
    return {
      ui: { ...state.ui, stageOpen: true },
      stage: { ...state.stage, pinned: [optionId, null], hoverOptionId: null, mode: 'explaining' },
    };
  }),

  // A card click toggles its own single lock; unlocking retains the current
  // preview until another option is explored, without remounting its content.
  toggleDecideOptionLock: (optionId) => {
    const state = get();
    if (state.ui.stageOpen && state.stage.pinned[0] === optionId && state.stage.pinned[1] === null) {
      set({
        stage: { ...state.stage, pinned: [null, null], hoverOptionId: optionId, mode: 'previewing' },
      });
      return;
    }
    state.lockDecideOption(optionId);
  },

  // Comparison is deliberately separate from the ordinary option-card click.
  compareDecideOptions: (first, second) => set((state) => first === second ? state : ({
    ui: { ...state.ui, stageOpen: true },
    stage: { ...state.stage, pinned: [first, second], hoverOptionId: null, mode: 'comparing' },
  })),

  pinOption: (optionId) => set((state) => {
    const current = state.stage.pinned.filter((id): id is OptionId => id !== null);
    const pinned = current.includes(optionId)
      ? current.filter((id) => id !== optionId)
      : current.length >= 2
        ? [current[1], optionId]
        : [...current, optionId];
    const next: [OptionId | null, OptionId | null] = [pinned[0] ?? null, pinned[1] ?? null];
    return { stage: { ...state.stage, pinned: next, hoverOptionId: null, mode: next[0] && next[1] ? 'comparing' : 'explaining' } };
  }),

  unpinOption: (optionId) => set((state) => {
    const remaining = state.stage.pinned.filter((id) => id !== optionId);
    const pinned: [OptionId | null, OptionId | null] = [remaining[0] ?? null, remaining[1] ?? null];
    return { stage: { ...state.stage, pinned, mode: pinned[0] && pinned[1] ? 'comparing' : 'explaining' } };
  }),

  setStageWidthPercent: (percent) =>
    set((state) => ({
      ui: { ...state.ui, stageWidthPercent: Number.isFinite(percent) ? Math.min(60, Math.max(28, percent)) : 45 },
    })),

  openDecideStage: () =>
    set((state) => ({
      ui: { ...state.ui, stageOpen: true },
    })),

  closeDecideStage: () =>
    set((state) => ({
      ui: { ...state.ui, stageOpen: false, stageDismissed: true },
      // Closing ends the lock, but keeps the last single preview for reopening.
      stage: state.stage.pinned[0] && !state.stage.pinned[1]
        ? { ...state.stage, pinned: [null, null], hoverOptionId: state.stage.pinned[0], mode: 'previewing' }
        : state.stage,
    })),

  startDecisionSession: (sessionTopicIds) =>
    set((state) => {
      const combined = Array.from(new Set([...state.ui.sessionTopicIds, ...sessionTopicIds]));
      return combined.length === state.ui.sessionTopicIds.length ? state : {
        ui: { ...state.ui, sessionTopicIds: combined, deferredTopicIds: state.ui.sessionTopicIds.length ? state.ui.deferredTopicIds : [] },
      };
    }),

  deferDecisionTopic: (topicId) =>
    set((state) => ({
      ui: {
        ...state.ui,
        deferredTopicIds: state.ui.deferredTopicIds.includes(topicId)
          ? state.ui.deferredTopicIds
          : [...state.ui.deferredTopicIds, topicId],
      },
    })),

  resolveDeferredDecisionTopic: (topicId) =>
    set((state) => ({
      ui: { ...state.ui, deferredTopicIds: state.ui.deferredTopicIds.filter((id) => id !== topicId) },
    })),

  finishZoom: () => set((state) => ({
    stage: {
      ...state.stage,
      mode: state.stage.pinned[0] && state.stage.pinned[1] ? 'comparing' : state.stage.hoverOptionId ? 'previewing' : 'explaining',
      seenZoom: true,
    },
  })),
  skipZoom: () => set((state) => ({
    stage: {
      ...state.stage,
      mode: state.stage.pinned[0] && state.stage.pinned[1] ? 'comparing' : state.stage.hoverOptionId ? 'previewing' : 'explaining',
      seenZoom: true,
    },
  })),
  clear: () => set((state) => ({
    stage: { activeTopicId: null, mode: 'idle', hoverOptionId: null, pinned: [null, null], seenZoom: state.stage.seenZoom },
  })),

  setRate: (rate) => {
    if (validateRate(rate)) return;
    set({ rate });
  },
  clearRate: () => set({ rate: null }),

  resetFlow: () =>
    set((state) => ({
      text: '',
      projectType: 'website',
      analysis: null,
      answers: [],
      currentStep: 1,
      hoveredItemId: null,
      editedBriefValues: {},
      rewordedQuestions: {},
      aiQuestions: { status: 'idle', questions: [], requestHash: null },
      openedAiQuestionIds: [],
      aiRegeneratedHash: null,
      questionIndex: 0,
      customDrafts: {},
      revision: state.revision + 1,
      changeRequests: [],
      boardLog: [],
  designSkipped: false,
  setDesignSkipped: (designSkipped) => set({ designSkipped }),
      activeTopicId: null,
      previewOption: null,
      stage: { activeTopicId: null, mode: 'idle', hoverOptionId: null, pinned: [null, null], seenZoom: false },
      ui: { ...state.ui, stageOpen: false, stageDismissed: false, sessionTopicIds: [], deferredTopicIds: [] },
    })),
}), {
  name: 'rhea-workflow-v1',
  version: 1,
  partialize: (state) => ({
    text: state.text,
    projectType: state.projectType,
    answers: state.answers,
    editedBriefValues: state.editedBriefValues,
    currentStep: state.currentStep,
    changeRequests: state.changeRequests,
    boardLog: state.boardLog,
    aiConsent: state.aiConsent,
    aiEnabled: state.aiEnabled,
    aiRegeneratedHash: state.aiRegeneratedHash,
    openedAiQuestionIds: state.openedAiQuestionIds,
    aiQuestions: {
      status: state.aiQuestions.status === 'loading' || (state.aiQuestions.status === 'ready' && state.aiQuestions.questions.length < 3) ? 'failed' : state.aiQuestions.status,
      requestHash: state.aiQuestions.requestHash,
      questions: state.aiQuestions.status === 'ready' && state.aiQuestions.questions.length >= 3 ? state.aiQuestions.questions.slice(0, 5) : [],
      source: state.aiQuestions.status === 'ready' ? state.aiQuestions.source ?? 'ai' : null,
      message: state.aiQuestions.message ?? null,
    },
    ui: {
      stageWidthPercent: state.ui.stageWidthPercent,
      stageDismissed: state.ui.stageDismissed,
      sessionTopicIds: state.ui.sessionTopicIds,
      deferredTopicIds: state.ui.deferredTopicIds,
    },
  }),
  merge: (persistedState, currentState) => {
    const persisted = persistedState as Partial<RheaState>;
    return {
      ...currentState,
      ...persisted,
      aiQuestions: persisted.aiQuestions
        ? {
            ...persisted.aiQuestions,
            status: persisted.aiQuestions.status === 'loading' || (persisted.aiQuestions.status === 'ready' && (persisted.aiQuestions.questions?.length ?? 0) < 3)
              ? 'failed'
              : persisted.aiQuestions.status,
            questions: persisted.aiQuestions.status === 'ready' && (persisted.aiQuestions.questions?.length ?? 0) >= 3
              ? persisted.aiQuestions.questions!.slice(0, 5)
              : [],
          }
        : currentState.aiQuestions,
      ui: { ...currentState.ui, ...persisted.ui, stageOpen: false },
    };
  },
  onRehydrateStorage: () => (state) => {
    if (state?.text) {
      state.analysis = analyze(state.text, state.projectType);
    }
  },
}));
