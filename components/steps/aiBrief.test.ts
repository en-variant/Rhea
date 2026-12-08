import { describe, expect, it } from 'vitest';
import { analyze, buildBrief, briefToMarkdown } from '@/lib/engine';
import type { Answer, Question } from '@/lib/schemas';
import { appendOpenedAiBriefSections } from './aiBrief';

const request = 'My bakery makes celebration cakes and customers choose pickup or delivery.';
const question: Question = {
  itemId: 'ai-cake-pickup', topicId: 'ai-cake-pickup', topic: 'Cake pickup',
  text: 'How should customers receive their cake orders?', whyItMatters: 'This affects the order handoff.',
  origin: 'ai', basis: { quote: 'celebration cakes' },
  options: [
    { id: 'A', title: 'Pickup at the bakery', time: 'Usually similar', work: 'Prepare an order handoff.', cost: 'Depends on the freelancer', effort: 1, hoursVerified: false, aiDrafted: true },
    { id: 'B', title: 'Local delivery', time: 'Depends on the freelancer', work: 'Arrange a delivery handoff.', cost: 'Depends on the freelancer', effort: 2, hoursVerified: false, aiDrafted: true },
  ],
};
const answer: Answer = {
  itemId: question.itemId,
  topicId: question.topicId,
  choice: 'A',
  value: 'Pickup at the bakery',
  status: 'confirmed',
  at: '2026-12-09T00:00:00.000Z',
  origin: 'ai',
  snapshot: {
    topic: 'Cake pickup',
    question: question.text,
    optionTitle: 'Pickup at the bakery',
    quote: 'celebration cakes',
  },
};

describe('AI answers in the final brief', () => {
  it('includes an opened, explicitly answered AI question and receipt in the draft', () => {
    const analysis = analyze(request, 'website');
    const brief = appendOpenedAiBriefSections(buildBrief(analysis, []), [question.topicId], [question], [answer]);
    const section = brief.sections.find((entry) => entry.topicId === question.topicId);
    const markdown = briefToMarkdown(brief);

    expect(section).toMatchObject({ topic: 'Cake pickup', value: 'Pickup at the bakery', origin: 'ai', receiptQuote: 'celebration cakes' });
    expect(markdown).toContain('## About your business');
    expect(markdown).toContain('### Cake pickup');
    expect(markdown).toContain('Pickup at the bakery');
    expect(markdown).toContain('From an AI-suggested question');
    expect(markdown).toContain('Because you wrote: “celebration cakes”');
    expect(brief.checklist.some((line) => line.includes('Cake pickup'))).toBe(false);
  });

  it('excludes an AI question that was never opened', () => {
    const brief = appendOpenedAiBriefSections(buildBrief(analyze(request, 'website'), []), [], [question], []);
    expect(brief.sections.some((section) => section.topicId === question.topicId)).toBe(false);
    expect(briefToMarkdown(brief)).not.toContain('Cake pickup');
  });
});
