import { describe, expect, it } from 'vitest';
import { analyze } from '@/lib/engine';
import { createOfflineAiQuestions } from './fallback';

describe('offline AI question suggestions', () => {
  it('derives deterministic, receipted questions from unclear and missing items', () => {
    const analysis = analyze('Build a modern website quickly.', 'website');
    const questions = createOfflineAiQuestions(analysis);

    expect(questions.length).toBeGreaterThanOrEqual(3);
    expect(questions).toEqual(createOfflineAiQuestions(analysis));
    expect(questions.every((question) => question.itemId.startsWith('ai-offline-'))).toBe(true);
    expect(questions.every((question) => question.origin === 'ai' && question.options.length === 2)).toBe(true);

    const unclearQuestion = questions.find((question) => analysis.items.some((item) =>
      item.label === 'unclear' && item.quote?.text === question.basis?.quote
    ));
    expect(unclearQuestion?.basis?.quote).toBeTruthy();
    expect(questions.some((question) => question.basis?.kind === 'missing-topic')).toBe(true);
  });

  it('does not make offline suggestions when there are fewer than three unresolved items', () => {
    const analysis = analyze('Build a website with a menu.', 'website');
    analysis.items = analysis.items.map((item) => ({ ...item, label: 'confirmed' }));

    expect(createOfflineAiQuestions(analysis)).toEqual([]);
  });
});
