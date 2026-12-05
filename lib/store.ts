'use client';

import { create } from 'zustand';
import type { AuthUser } from '@/lib/auth';
import { analyze } from '@/lib/engine';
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
  resetFlow: () => void;
}

export const useRheaStore = create<RheaState>((set, get) => ({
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
      currentStep: 2,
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

  resetFlow: () =>
    set({
      text: '',
      analysis: null,
      answers: [],
      currentStep: 1,
      hoveredItemId: null,
      editedBriefValues: {},
      rewordedQuestions: {},
    }),
}));
