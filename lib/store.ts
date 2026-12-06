'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AuthUser } from '@/lib/auth';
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
  runAnalysis: () => Analysis;
  setCurrentStep: (step: WorkflowStep) => void;
  setHoveredItemId: (itemId: string | null) => void;
  saveAnswer: (answer: Answer) => void;
  clearAnswer: (topicId: string) => void;
  setEditedBriefValue: (topicId: string, value: string) => void;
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
  setText: (text) => set({ text }),
  setProjectType: (projectType) => set({ projectType }),

  runAnalysis: () => {
    const { text, projectType } = get();
    const analysis = analyze(text, projectType);
    set({
      analysis,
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

  setCurrentStep: (currentStep) => set({ currentStep }),
  setHoveredItemId: (hoveredItemId) => set({ hoveredItemId }),

  saveAnswer: (answer) =>
    set((state) => {
      const filtered = state.answers.filter((a) => a.topicId !== answer.topicId);
      return { answers: [...filtered, answer] };
    }),

  clearAnswer: (topicId) =>
    set((state) => ({
      answers: state.answers.filter((a) => a.topicId !== topicId),
    })),

  setEditedBriefValue: (topicId, value) =>
    set((state) => ({
      editedBriefValues: { ...state.editedBriefValues, [topicId]: value },
    })),

  setRewordedQuestion: (itemId, question) =>
    set((state) => ({
      rewordedQuestions: { ...state.rewordedQuestions, [itemId]: question },
    })),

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
