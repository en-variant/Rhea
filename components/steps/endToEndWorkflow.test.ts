import { beforeEach, afterEach, describe, expect, it } from 'vitest';
import requests from '@/tests/requests.json';
import { getQuestion } from '@/lib/engine';
import type { Answer, ProjectType } from '@/lib/schemas';
import { useRheaStore } from '@/lib/store';
import { buildEvidenceSegments, questionIndexForItem } from './reviewEvidence';
import { presentBrief, presentedBriefToMarkdown, presentedQuestionsToText } from './briefPresentation';

const state = useRheaStore.getState;
const user = { id: 'workflow-1', name: 'Workflow test', email: 'workflow@example.com', role: 'freelancer' as const };

describe('Paste to Brief integration (store, engine, evidence and export)', () => {
  beforeEach(() => {
    state().setUser(null);
    state().setUser(user);
  });
  afterEach(() => state().setUser(null));

  it.each(requests)('$id ($projectType) preserves scope and provenance through all four steps', (request) => {
    state().setProjectType(request.projectType as ProjectType);
    state().setText(request.text);
    const analysis = state().runAnalysis()!;
    expect(state().currentStep).toBe(2);
    expect(analysis.text).toBe(request.text);
    expect(analysis.projectType).toBe(request.projectType);
    const segments = buildEvidenceSegments(analysis.text, analysis.items);
    expect(segments.map((s) => s.text).join('')).toBe(request.text);
    for (const [topicId, label] of Object.entries(request.expected)) {
      expect(analysis.items.find((item) => item.topicId === topicId)?.label).toBe(label);
    }

    const openItems = analysis.items.filter((item) => item.label !== 'confirmed');
    state().setCurrentStep(3);
    expect(state().currentStep).toBe(3);
    for (const item of analysis.items) {
      if (item.label === 'confirmed' || item.label === 'unclear') {
        expect(item.quote).toBeDefined();
        expect(segments.filter((s) => s.items.some((linked) => linked.id === item.id))
          .map((s) => s.text).join('')).toBe(item.quote!.text);
      } else {
        expect(segments.some((s) => s.items.some((linked) => linked.id === item.id))).toBe(false);
      }
      const index = questionIndexForItem(analysis.items, item.id);
      if (item.label === 'confirmed') {
        expect(index).toBe(-1);
        expect(getQuestion(item, analysis.projectType)).toBeNull();
      } else {
        expect(openItems[index]?.id).toBe(item.id);
        const question = getQuestion(item, analysis.projectType)!;
        expect(question.itemId).toBe(item.id);
        expect(question.options).toHaveLength(2);
      }
    }

    state().setCurrentStep(4);
    expect(state().currentStep).toBe(4);
    const brief = presentBrief(analysis, state().answers, state().editedBriefValues);
    expect(brief.sections).toHaveLength(analysis.items.length);
    expect(new Set(brief.sections.map((s) => s.topicId)).size).toBe(analysis.items.length);
    for (const item of analysis.items) {
      const section = brief.sections.find((s) => s.topicId === item.topicId)!;
      if (item.label === 'confirmed') {
        expect(section).toMatchObject({ source: 'client-quote', value: item.quote!.text, quote: item.quote });
        expect(brief.questions.some((q) => q.topicId === item.topicId)).toBe(false);
      } else {
        expect(section).toMatchObject({ source: 'tbc', value: null, editorValue: 'To be confirmed' });
        expect(brief.questions.find((q) => q.topicId === item.topicId)?.text)
          .toBe(getQuestion(item, analysis.projectType)!.text);
      }
    }
    expect(brief.questions).toHaveLength(openItems.length);
    expect(brief.questions.map((q) => q.priority)).toEqual([...brief.questions.map((q) => q.priority)].sort());
    expect(brief.checklist.every((line) => brief.sections.some((s) => s.value !== null && line === `${s.topic}: ${s.value}`))).toBe(true);
    const markdown = presentedBriefToMarkdown(brief);
    expect(markdown).toContain('## Open questions for the client');
    expect(markdown).toContain('## Deliverables and scope exclusions checklist');
    expect(markdown.match(/^To be confirmed$/gm)?.length ?? 0).toBe(openItems.length);
    const copied = presentedQuestionsToText(brief.questions, 'email');
    for (const q of brief.questions) expect(copied).toContain(q.text);
  });

  it.each(['website', 'branding'] as const)('%s keeps pending suggestions and draft edits separate until explicit confirmation', (projectType) => {
    state().setProjectType(projectType);
    state().setText(projectType === 'website' ? 'Build a modern website quickly.' : 'Design a modern logo quickly.');
    const analysis = state().runAnalysis()!;
    state().setCurrentStep(3);
    const item = analysis.items.find((candidate) => candidate.label === 'missing')!;
    const question = getQuestion(item, projectType)!;
    const answer: Answer = {
      itemId: item.id, topicId: item.topicId, choice: 'suggested',
      status: 'suggested', value: question.options[0].title, at: '2026-12-05T00:00:00Z',
    };
    const brief = () => presentBrief(state().analysis!, state().answers, state().editedBriefValues);
    const section = () => brief().sections.find((s) => s.topicId === item.topicId)!;
    state().saveAnswer(answer);
    expect(section().value).toBeNull();
    state().setCurrentStep(4);
    expect(section().source).toBe('tbc');
    state().setCurrentStep(3);
    state().saveAnswer({ ...answer, choice: 'A', status: 'confirmed' });
    state().setCurrentStep(4);
    expect(section()).toMatchObject({ value: answer.value, source: 'answer' });
    expect(brief().questions.some((q) => q.topicId === item.topicId)).toBe(false);
    state().setEditedBriefValue(item.topicId, 'UNAPPROVED CHANGE');
    expect(section()).toMatchObject({ value: null, source: 'tbc', hasDraft: true });
    expect(presentedBriefToMarkdown(brief()).split('## Draft edits')[0]).not.toContain('UNAPPROVED CHANGE');
    expect(presentedQuestionsToText(brief().questions, 'email')).toContain('UNAPPROVED CHANGE');
    state().clearEditedBriefValue(item.topicId);
    expect(section()).toMatchObject({ value: answer.value, source: 'answer', hasDraft: false });
    state().setCurrentStep(1);
    state().setProjectType(projectType === 'website' ? 'branding' : 'website');
    expect(state().runAnalysis()).toBeNull();
    expect(state().analysis).toBe(analysis);
    expect(state().runAnalysis(true)?.projectType).not.toBe(projectType);
    expect(state().answers).toEqual([]);
    expect(state().editedBriefValues).toEqual({});
    state().setCurrentStep(4);
    expect(brief().sections.every((s) => s.source !== 'answer')).toBe(true);
    state().resetFlow();
    expect(state()).toMatchObject({ text: '', analysis: null, currentStep: 1, answers: [] });
  });
});
