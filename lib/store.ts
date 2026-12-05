'use client';

import { create } from 'zustand';
import type { AuthUser } from '@/lib/auth';
import { analyze, getQuestion } from '@/lib/engine';
import { validRewordedText } from '@/lib/llm/questionRewording';
import type { Analysis, Answer, ProjectType, Question } from '@/lib/schemas';

export type WorkflowStep = 1 | 2 | 3 | 4;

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
}));
