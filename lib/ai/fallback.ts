import type { Analysis, ChecklistOption, Question } from '@/lib/schemas';

const OFFLINE_OPTIONS: ChecklistOption[] = [
  {
    id: 'A',
    title: 'Keep it flexible',
    time: 'Usually similar',
    work: 'Leave room to decide later.',
    cost: 'Depends on the project.',
    effort: 1,
    aiDrafted: true,
    hoursVerified: false,
    reference: { kind: 'tradeoff' },
  },
  {
    id: 'B',
    title: 'Decide the details now',
    time: 'Usually longer',
    work: 'Set a clear direction before work begins.',
    cost: 'Depends on the project.',
    effort: 2,
    aiDrafted: true,
    hoursVerified: false,
    reference: { kind: 'tradeoff' },
  },
];

export function createOfflineAiQuestions(analysis: Analysis): Question[] {
  const gaps = analysis.items
    .filter((item) => item.label === 'missing' || item.label === 'unclear')
    .sort((a, b) => a.priority - b.priority || (a.label === b.label ? 0 : a.label === 'unclear' ? -1 : 1))
    .slice(0, 5);

  if (gaps.length < 3) return [];

  return gaps.map((item, index) => {
    const slug = item.topicId.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const topic = item.topic.toLowerCase();
    return {
      itemId: `ai-offline-${index + 1}-${slug}`,
      topicId: `ai-offline-${index + 1}-${slug}`,
      topic: item.topic,
      text: item.label === 'unclear'
        ? `What would make your ${topic} clearer for the business?`
        : `What should the brief say about ${topic}?`,
      whyItMatters: item.label === 'unclear'
        ? 'This detail is mentioned but still needs clarification.'
        : 'This topic is not in the request yet and may help complete the brief.',
      options: OFFLINE_OPTIONS.map((option) => ({ ...option })),
      origin: 'ai',
      source: 'fallback',
      basis: item.quote
        ? { quote: item.quote.text }
        : { quote: '', kind: 'missing-topic' },
    };
  });
}
