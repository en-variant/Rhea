import { beforeEach, describe, expect, it } from 'vitest';
import { buildBrief, getQuestion } from '@/lib/engine';
import type { Answer, Item } from '@/lib/schemas';
import { hasCurrentAnalysis, hasDraftWork, useRheaStore } from '@/lib/store';

const user = { id: 'test-1', email: 'test@example.com', name: 'Test', role: 'freelancer' as const };
const original = 'Build a modern website quickly.';
const state = useRheaStore.getState;

function startRequest() {
  state().setText(original);
  const analysis = state().runAnalysis();
  if (!analysis) throw new Error('Expected analysis');
  const item = analysis.items.find((candidate) => candidate.label !== 'confirmed');
  if (!item) throw new Error('Expected an open question');
  return { analysis, item };
}

function makeAnswer(item: Item, status: Answer['status'] = 'confirmed'): Answer {
  return {
    itemId: item.id,
    topicId: item.topicId,
    choice: status === 'confirmed' ? 'custom' : 'suggested',
    value: 'Explicit user choice',
    status,
    at: '2026-01-01T00:00:00.000Z',
  };
}

describe('Rhea workflow state', () => {
  beforeEach(() => {
    state().setUser(null);
    state().setUser(user);
  });

  it('blocks navigation and analysis with an empty or whitespace-only request', () => {
    state().setText('  ');
    expect(state().runAnalysis()).toBeNull();
    for (const step of [2, 3, 4] as const) state().setCurrentStep(step);
    expect(state().currentStep).toBe(1);
  });

  it('preserves persisted consent and ready AI results when restoring the authenticated user', () => {
    const { analysis } = startRequest();
    state().setAiConsent('accepted');
    const questions = ['one', 'two', 'three'].map((suffix) => ({
      itemId: `ai-follow-up-${suffix}`, topicId: `ai-follow-up-${suffix}`, topic: 'Follow-up', text: 'Question?', whyItMatters: 'Reason', origin: 'ai' as const, basis: { quote: 'modern website' }, options: [
        { id: 'A' as const, title: 'A', time: 'Usually similar', work: 'A', cost: 'Usually similar', effort: 1 as const, hoursVerified: false, aiDrafted: true },
        { id: 'B' as const, title: 'B', time: 'Usually similar', work: 'B', cost: 'Usually similar', effort: 1 as const, hoursVerified: false, aiDrafted: true },
      ],
    }));
    useRheaStore.setState({ aiQuestions: { status: 'ready', questions, requestHash: 'hash' } });
    useRheaStore.setState({ user: null });
    state().setUser(user);
    expect(state()).toMatchObject({ analysis, aiConsent: 'accepted', aiQuestions: { status: 'ready', requestHash: 'hash', questions } });
  });

  it('never stores a ready AI result with fewer than three questions', () => {
    const { analysis } = startRequest();
    state().setAiConsent('accepted');
    const requestHash = 'minimum-question-count';
    expect(state().startAiQuestions(requestHash)).toBe(true);
    const question = { itemId: 'ai-one', topicId: 'ai-one', text: 'Question?', whyItMatters: 'Reason', origin: 'ai' as const, basis: { quote: 'modern website' }, options: [
      { id: 'A' as const, title: 'A', time: 'Usually similar', work: 'A', cost: 'Usually similar', effort: 1 as const, hoursVerified: false, aiDrafted: true },
      { id: 'B' as const, title: 'B', time: 'Usually similar', work: 'B', cost: 'Usually similar', effort: 1 as const, hoursVerified: false, aiDrafted: true },
    ] };
    state().completeAiQuestions(requestHash, 'ready', [question]);
    expect(state().aiQuestions).toMatchObject({ status: 'failed', requestHash, questions: [] });
    expect(state().analysis).toBe(analysis);
  });

  it('clears consent errors and allows retry after a failed regeneration', () => {
    startRequest();
    state().setAiConsent('accepted');
    const requestHash = 'retry-after-regeneration';

    expect(state().startAiQuestions(requestHash, true)).toBe(true);
    state().completeAiQuestions(requestHash, 'failed', [], null, 'Temporary provider error.');
    expect(state().aiRegeneratedHash).toBeNull();
    expect(state().aiQuestions.message).toBe('Temporary provider error.');
    expect(state().startAiQuestions(requestHash, true)).toBe(true);

    state().setAiConsent('declined');
    expect(state()).toMatchObject({
      aiConsent: 'declined',
      aiEnabled: false,
      aiQuestions: { status: 'idle', questions: [], requestHash: null, message: null },
    });
  });

  it('restarts AI questions when the settings toggle is re-enabled after an error', () => {
    startRequest();
    state().setAiConsent('accepted');
    const requestHash = 'settings-retry';
    expect(state().startAiQuestions(requestHash)).toBe(true);
    state().completeAiQuestions(requestHash, 'failed', [], null, 'Temporary provider error.');

    state().setAiEnabled(false);
    state().setAiEnabled(true);

    expect(state()).toMatchObject({
      aiEnabled: true,
      aiQuestions: { status: 'idle', requestHash: null, message: null },
    });
    expect(state().startAiQuestions(requestHash)).toBe(true);
  });

  it('preserves answers, edits, drafts and question position on unchanged navigation', () => {
    const { analysis, item } = startRequest();
    state().setCurrentStep(3);
    state().saveAnswer(makeAnswer(item));
    state().setCustomDraft(item.topicId, 'Unsaved answer');
    state().setQuestionIndex(1);
    state().setCurrentStep(4);
    state().setEditedBriefValue(item.topicId, 'Edited brief');
    state().setCurrentStep(1);
    expect(state().runAnalysis()).toBe(analysis);
    expect(state().answers).toEqual([makeAnswer(item)]);
    expect(state().customDrafts[item.topicId]).toBe('Unsaved answer');
    expect(state().editedBriefValues[item.topicId]).toBe('Edited brief');
    expect(state().questionIndex).toBe(1);
  });

  it('blocks stale work after editing text, and restores it if the exact text returns', () => {
    const { analysis, item } = startRequest();
    state().saveAnswer(makeAnswer(item));
    state().setCurrentStep(4);
    state().setText(original + ' ');
    expect(hasCurrentAnalysis(state())).toBe(false);
    state().setCurrentStep(4);
    expect(state().currentStep).toBe(1);
    state().saveAnswer({ ...makeAnswer(item), value: 'Stale modification' });
    expect(state().answers).toEqual([makeAnswer(item)]);
    expect(state().runAnalysis()).toBeNull();
    expect(state().analysis).toBe(analysis);
    state().setText(original);
    expect(hasCurrentAnalysis(state())).toBe(true);
    state().setCurrentStep(4);
    expect(state().currentStep).toBe(4);
    expect(state().answers).toEqual([makeAnswer(item)]);
  });

  it('treats project type changes as stale and replaces derived state only after approval', () => {
    const { analysis, item } = startRequest();
    state().setCurrentStep(3);
    const question = getQuestion(item, analysis.projectType)!;
    state().setRewordedQuestion(item.id, question, state().revision);
    state().saveAnswer(makeAnswer(item));
    state().setCustomDraft(item.topicId, 'Draft');
    state().setQuestionIndex(1);
    state().setEditedBriefValue(item.topicId, 'Manual edit');
    state().setProjectType('branding');
    expect(hasCurrentAnalysis(state())).toBe(false);
    expect(state().runAnalysis()).toBeNull();
    expect(state().analysis).toBe(analysis);
    state().setProjectType('website');
    expect(hasCurrentAnalysis(state())).toBe(true);
    state().setProjectType('branding');
    expect(state().runAnalysis(true)?.projectType).toBe('branding');
    expect(state()).toMatchObject({
      answers: [], editedBriefValues: {}, customDrafts: {},
      rewordedQuestions: {}, questionIndex: 0, hoveredItemId: null, currentStep: 2,
    });
  });

  it('protects unsaved custom drafts even when no answer has been saved', () => {
    const { item } = startRequest();
    state().setCustomDraft(item.topicId, 'Only draft');
    expect(hasDraftWork(state())).toBe(true);
    state().setText('A different request');
    expect(state().runAnalysis()).toBeNull();
    expect(state().customDrafts[item.topicId]).toBe('Only draft');
  });

  it('keeps suggestions out of the brief and protects confirmed answers from recommendations', () => {
    const { analysis, item } = startRequest();
    const suggestion = makeAnswer(item, 'suggested');
    state().saveAnswer(suggestion);
    expect(buildBrief(analysis, state().answers).sections.find((s) => s.topicId === item.topicId)?.value).toBeNull();
    state().saveAnswer(makeAnswer(item));
    state().saveAnswer(suggestion);
    expect(state().answers).toEqual([makeAnswer(item)]);
    state().clearAnswer(item.topicId);
    expect(state().answers).toEqual([]);
  });

  it('rejects late question responses after input changes, even if restored exactly', () => {
    const { analysis, item } = startRequest();
    const question = getQuestion(item, analysis.projectType)!;
    state().setCurrentStep(3);
    const oldRevision = state().revision;
    state().setText(original + ' changed');
    state().setText(original);
    state().setCurrentStep(3);
    state().setRewordedQuestion(item.id, question, oldRevision);
    expect(state().rewordedQuestions).toEqual({});
    state().setRewordedQuestion(item.id, question, state().revision);
    expect(state().rewordedQuestions[item.id]).toEqual(question);
  });

  it('rejects late rewording of an already answered question', () => {
    const { analysis, item } = startRequest();
    state().setCurrentStep(3);
    state().saveAnswer(makeAnswer(item));
    state().setRewordedQuestion(item.id, getQuestion(item, analysis.projectType)!, state().revision);
    expect(state().rewordedQuestions).toEqual({});
  });

  it('clears all workflow state on reset and sign-out, including the project type', () => {
    state().setProjectType('branding');
    state().setText('Design a logo.');
    state().runAnalysis();
    state().resetFlow();
    expect(state().user).toEqual(user);
    expect(state()).toMatchObject({ text: '', projectType: 'website', analysis: null, currentStep: 1 });
    const { analysis, item } = startRequest();
    state().setCurrentStep(3);
    const oldRevision = state().revision;
    state().saveAnswer(makeAnswer(item));
    state().setUser(null);
    expect(state()).toMatchObject({
      user: null, text: '', projectType: 'website', analysis: null, answers: [],
      customDrafts: {}, editedBriefValues: {}, rewordedQuestions: {}, questionIndex: 0, currentStep: 1,
    });
    state().setCurrentStep(4);
    expect(state().currentStep).toBe(1);
    state().setUser({ ...user, email: 'other@example.com' });
    startRequest();
    state().setCurrentStep(3);
    state().setRewordedQuestion(item.id, getQuestion(item, analysis.projectType)!, oldRevision);
    expect(state().rewordedQuestions).toEqual({});
  });
});
