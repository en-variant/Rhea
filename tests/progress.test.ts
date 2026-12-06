import { describe, expect, it } from 'vitest';
import { getDecisionProgress } from '@/lib/progress';
import type { Answer } from '@/lib/schemas';

const confirmedAnswer: Answer = {
  itemId: 'pages-1',
  topicId: 'pages',
  choice: 'A',
  value: 'A single page',
  status: 'confirmed',
  at: '2026-12-06T00:00:00.000Z',
};

describe('decision progress', () => {
  it('keeps the session total fixed when a question is answered', () => {
    const sessionTopicIds = ['pages', 'budget', 'deadline'];
    const before = getDecisionProgress(sessionTopicIds, [], []);
    const after = getDecisionProgress(sessionTopicIds, [confirmedAnswer], []);

    expect(before.total).toBe(3);
    expect(after.total).toBe(before.total);
    expect(after.done).toBe(1);
    expect(after.doneTopicIds).toEqual(['pages']);
  });

  it('counts each answered or deferred topic once', () => {
    const progress = getDecisionProgress(
      ['pages', 'budget', 'deadline'],
      [confirmedAnswer],
      ['budget', 'pages'],
    );

    expect(progress).toEqual({
      total: 3,
      done: 2,
      doneTopicIds: ['pages', 'budget'],
    });
  });

  it('ignores suggested answers and topics outside the session', () => {
    const suggested: Answer = { ...confirmedAnswer, topicId: 'outside', status: 'suggested' };
    const progress = getDecisionProgress(['pages'], [suggested], ['outside']);

    expect(progress).toEqual({ total: 1, done: 0, doneTopicIds: [] });
  });
});
