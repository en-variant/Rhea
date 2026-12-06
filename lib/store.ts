'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AuthUser } from '@/lib/auth';
import { analyze, getQuestion } from '@/lib/engine';
import { validRewordedText } from '@/lib/llm/questionRewording';
import type { Analysis, Answer, ProjectType, Question } from '@/lib/schemas';
import { analyze } from '@/lib/engine';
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
  questionIndex: number;
  customDrafts: Record<string, string>;
  revision: number;
  changeRequests: ChangeRequest[];
  boardLog: BoardLogEntry[];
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
  setQuestionIndex: (index: number) => void;
  setCustomDraft: (topicId: string, value: string) => void;
  resetFlow: () => void;
}

// Exact input identity matters, including whitespace: quote offsets depend on it.
export function hasCurrentAnalysis(state: Pick<RheaState, 'analysis' | 'text' | 'projectType'>): boolean {
  return state.analysis !== null &&
    state.analysis.text === state.text &&
    state.analysis.projectType === state.projectType;
}

export function hasDraftWork(state: Pick<RheaState, 'answers' | 'editedBriefValues' | 'customDrafts'>): boolean {
  return state.answers.length > 0 ||
    Object.keys(state.editedBriefValues).length > 0 ||
    Object.values(state.customDrafts).some((value) => value.trim().length > 0);
}

function emptyDerivedState() {
  return {
    answers: [] as Answer[],
    hoveredItemId: null,
    editedBriefValues: {} as Record<string, string>,
    rewordedQuestions: {} as Record<string, Question>,
    questionIndex: 0,
    customDrafts: {} as Record<string, string>,
  };
}

function emptyFlow() {
  return {
    ...emptyDerivedState(),
    text: '',
    projectType: 'website' as const,
    analysis: null,
    currentStep: 1 as const,
  };
}

function canEdit(state: RheaState): boolean {
  return state.user !== null && hasCurrentAnalysis(state);
}

function openItem(state: RheaState, topicId: string) {
  return state.analysis?.items.find((item) => item.topicId === topicId && item.label !== 'confirmed');
}

export const useRheaStore = create<RheaState>((set, get) => ({
  user: null,
  authChecked: false,
  ...emptyFlow(),
  revision: 0,

  setUser: (user) => set((state) => {
    if (!user || !state.user || user.email !== state.user.email || user.role !== state.user.role) {
      return { ...emptyFlow(), user, revision: state.revision + 1 };
    }
    return { user };
  }),
  setRewordedQuestion: (itemId: string, question: Question) => void;
  addChangeRequest: (change: ChangeRequest) => void;
  updateChangeRequest: (id: string, patch: Partial<ChangeRequest>) => void;
  appendBoardLog: (entry: BoardLogEntry) => void;
  setActiveTopicId: (topicId: string | null) => void;
  setPreviewOption: (topicId: string, optionId: OptionId) => void;
  clearPreviewOption: (topicId?: string) => void;
  openTopic: (topicId: string) => void;
  hoverOption: (optionId: OptionId | null) => void;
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
  changeRequests: [],
  boardLog: [],
  activeTopicId: null,
  previewOption: null,
  stage: { activeTopicId: null, mode: 'idle', hoverOptionId: null, pinned: [null, null], seenZoom: false },
  ui: { stageWidthPercent: 45, stageOpen: false, stageDismissed: false, sessionTopicIds: [], deferredTopicIds: [] },
  rate: null,

  setUser: (user) => set({ user }),
  setAuthChecked: (authChecked) => set({ authChecked }),
  setText: (text) => set((state) => state.text === text ? state : {
    text, currentStep: 1, hoveredItemId: null, revision: state.revision + 1,
  }),
  setProjectType: (projectType) => set((state) => state.projectType === projectType ? state : {
    projectType, currentStep: 1, hoveredItemId: null, revision: state.revision + 1,
  }),

  runAnalysis: (replaceApproved = false) => {
    const state = get();
    if (!state.user || state.currentStep !== 1 || !state.text.trim()) return null;
    if (hasCurrentAnalysis(state)) {
      set({ currentStep: 2, hoveredItemId: null });
      return state.analysis;
    }
    if (hasDraftWork(state) && !replaceApproved) return null;

    // Compute before clearing anything, so a failed analysis preserves the draft.
    const analysis = analyze(state.text, state.projectType);
    set({
      ...emptyDerivedState(),
      analysis,
      currentStep: 2,
      revision: state.revision + 1,
      answers: [],
      hoveredItemId: null,
      editedBriefValues: {},
      rewordedQuestions: {},
      activeTopicId: null,
      previewOption: null,
      currentStep: 2,
      ui: { ...get().ui, stageOpen: false, stageDismissed: false, sessionTopicIds: [], deferredTopicIds: [] },
    });
    return analysis;
  },

  setCurrentStep: (currentStep) => set((state) => {
    if (!state.user || (currentStep !== 1 && !hasCurrentAnalysis(state))) return state;
    return { currentStep, hoveredItemId: null };
  }),
  setHoveredItemId: (hoveredItemId) => set((state) => canEdit(state) ? { hoveredItemId } : state),

  saveAnswer: (answer) =>
    set((state) => {
      const item = openItem(state, answer.topicId);
      if (!canEdit(state) || !item || item.id !== answer.itemId || !answer.value.trim()) return state;
      const existing = state.answers.find((a) => a.topicId === answer.topicId);
      if (existing?.status === 'confirmed' && answer.status === 'suggested') return state;
      const filtered = state.answers.filter((a) => a.topicId !== answer.topicId);
      return { answers: [...filtered, answer] };
    }),

  clearAnswer: (topicId) => set((state) => {
    if (!canEdit(state) || !openItem(state, topicId)) return state;
    return { answers: state.answers.filter((a) => a.topicId !== topicId) };
  }),

  setEditedBriefValue: (topicId, value) => set((state) => {
    if (!canEdit(state) || !state.analysis?.items.some((item) => item.topicId === topicId)) return state;
    return { editedBriefValues: { ...state.editedBriefValues, [topicId]: value } };
  }),

  clearEditedBriefValue: (topicId) => set((state) => {
    if (!canEdit(state) || !Object.prototype.hasOwnProperty.call(state.editedBriefValues, topicId)) return state;
    const editedBriefValues = { ...state.editedBriefValues };
    delete editedBriefValues[topicId];
    return { editedBriefValues };
  }),

  setRewordedQuestion: (itemId, question, revision) => set((state) => {
    const item = openItem(state, question.topicId);
    if (!canEdit(state) || state.currentStep !== 3 || state.revision !== revision ||
      !item || item.id !== itemId || question.itemId !== itemId ||
      state.answers.some((answer) => answer.itemId === itemId)) return state;
    const base = state.analysis && getQuestion(item, state.analysis.projectType);
    if (!base || !validRewordedText(question.text)) return state;
    return { rewordedQuestions: { ...state.rewordedQuestions, [itemId]: { ...base, text: question.text } } };
  }),

  setQuestionIndex: (questionIndex) => set((state) => {
    const count = state.analysis?.items.filter((item) => item.label !== 'confirmed').length ?? 0;
    if (!canEdit(state) || !Number.isInteger(questionIndex) || questionIndex < 0 || questionIndex >= count) return state;
    return { questionIndex };
  }),

  setCustomDraft: (topicId, value) => set((state) => {
    if (!canEdit(state) || !openItem(state, topicId)) return state;
    return { customDrafts: { ...state.customDrafts, [topicId]: value } };
  }),

  resetFlow: () => set((state) => ({ ...emptyFlow(), revision: state.revision + 1 })),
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
    })),

  startDecisionSession: (sessionTopicIds) =>
    set((state) => state.ui.sessionTopicIds.length
      ? state
      : { ui: { ...state.ui, sessionTopicIds, deferredTopicIds: [] } }),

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
      analysis: null,
      answers: [],
      currentStep: 1,
      hoveredItemId: null,
      editedBriefValues: {},
      rewordedQuestions: {},
      changeRequests: [],
      boardLog: [],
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
      ui: { ...currentState.ui, ...persisted.ui, stageOpen: false },
    };
  },
  onRehydrateStorage: () => (state) => {
    if (state?.text) {
      state.analysis = analyze(state.text, state.projectType);
    }
  },
}));
