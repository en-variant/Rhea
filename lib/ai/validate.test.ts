import { describe, expect, it } from 'vitest';
import { AiGenerationSchema, PreviewPropsSchema } from './schemas';
import { validateQuestions } from './validate';
import { CRITIC_SYSTEM_PROMPT, QUESTION_SYSTEM_PROMPT } from './prompts';
import websiteTopics from '@/data/website.json';
import brandingTopics from '@/data/branding.json';
import { previewRegistry } from '@/components/stage/registry';

const request = 'My bakery makes celebration cakes and customers choose pickup or delivery. I want customers to order online.';
function question(id: string, topic: string, quote: string) {
  return {
    id: `ai-${id}`, topic, question: `How should we handle ${topic.toLowerCase()}?`,
    whyItMatters: 'This changes how orders are prepared and handed over.', priority: 2,
    basis: { quote },
    options: [
      { title: 'Pickup at the bakery', plain: 'Customers collect an order at the bakery.', time: 'similar', work: 'similar', cost: 'depends', whatChanges: 'The bakery prepares each order for collection.', effort: 1, reference: { kind: 'process', adds: ['Order handoff'], owner: 'both' } },
      { title: 'Delivery to the customer', plain: 'Orders are handed to a delivery service.', time: 'depends', work: 'longer', cost: 'depends', whatChanges: 'A delivery handoff may need to be arranged.', effort: 2, reference: { kind: 'tradeoff' } },
    ],
  };
}
function generation() {
  return { questions: [
    question('pickup-method', 'Cake collection method', 'choose pickup or delivery'),
    question('cake-display', 'Celebration cake display', 'celebration cakes'),
    question('online-order', 'Online order details', 'customers to order online'),
  ] };
}

describe('AI question validation hard gates', () => {
  it('prompts for the required AI id prefix and rejects unprefixed IDs', () => {
    expect(QUESTION_SYSTEM_PROMPT).toContain('Every id MUST start with "ai-"');
    const data = generation(); data.questions[0].id = 'pickup-method';
    expect(validateQuestions(data, request, []).dropped[0].reason).toBe('invalid_id');
  });

  it('limits critic notes to the length accepted by its schema', () => {
    expect(CRITIC_SYSTEM_PROMPT).toContain('100 characters or fewer');
    expect(CRITIC_SYSTEM_PROMPT).toContain('one result for each candidate question');
  });

  it.each([
    ['ungrounded quote', (data: ReturnType<typeof generation>) => { data.questions[0].basis.quote = 'something absent'; }, 'quote_ungrounded'],
    ['currency or time amount', (data: ReturnType<typeof generation>) => { data.questions[0].options[0].whatChanges = 'This costs $20.'; }, 'currency'],
    ['overlapping options', (data: ReturnType<typeof generation>) => { data.questions[0].options[1] = { ...data.questions[0].options[0] }; }, 'overlapping_options'],
    ['HTML or URL', (data: ReturnType<typeof generation>) => { data.questions[0].question = 'How can we <b>order</b>?'; }, 'markup'],
  ])('drops %s', (_, mutate, reason) => {
    const data = generation(); mutate(data);
    const result = validateQuestions(data, request, []);
    expect(result.dropped.some((entry) => entry.reason === reason)).toBe(true);
  });

  it('requires an exact grounded quote with useful words', () => {
    const data = generation(); data.questions[0].basis.quote = 'the and of';
    expect(validateQuestions(data, request, []).dropped[0].reason).toBe('quote_ungrounded');
    data.questions[0].basis.quote = 'the and';
    expect(validateQuestions(data, 'the and can this be asked', []).dropped[0].reason).toBe('quote_stopword');
  });

  it('rejects duplicates against existing topics and keeps only valid survivors without padding', () => {
    const result = validateQuestions(generation(), request, [{ id: 'pickup', topic: 'Cake collection method', question: 'How are cakes collected?' }]);
    expect(result.questions.length).toBeLessThan(3);
    expect(result.dropped.some((entry) => entry.reason === 'duplicate_existing')).toBe(true);
  });

  it('rejects unknown components and out-of-range props', () => {
    expect(PreviewPropsSchema.safeParse({ component: 'video', props: {} }).success).toBe(false);
    expect(PreviewPropsSchema.safeParse({ component: 'pageTabs', props: { count: 21 } }).success).toBe(false);
    expect(PreviewPropsSchema.safeParse({ component: 'shop', props: { products: 4, extra: true } }).success).toBe(false);
  });

  it('rejects URLs and specific time estimates', () => {
    const data = generation(); data.questions[0].question = 'Can customers visit http-site.test?';
    expect(validateQuestions(data, request, []).dropped[0].reason).toBe('markup');
    data.questions[0].question = 'Can this be ready in 4 days?';
    expect(validateQuestions(data, request, []).dropped[0].reason).toBe('unsafe_number');
  });

  it('rejects markdown formatting', () => {
    const data = generation(); data.questions[0].question = 'How can customers *browse* cakes?';
    expect(validateQuestions(data, request, []).dropped[0].reason).toBe('markup');
  });

  it('covers every registered preview example with a strict prop schema', () => {
    const data = [...websiteTopics, ...brandingTopics] as Array<{ options: Array<{ preview?: { component: string; props: Record<string, unknown> } }> }>;
    for (const topic of data) for (const option of topic.options) {
      if (option.preview) expect(PreviewPropsSchema.safeParse(option.preview), `${option.preview.component} props`).toHaveProperty('success', true);
    }
    expect(Object.keys(previewRegistry).sort()).toEqual(['blog', 'form', 'hero', 'nav', 'pageTabs', 'shop']);
  });

  it('keeps the generated structure strict', () => {
    const data = generation();
    expect(AiGenerationSchema.safeParse({ ...data, hidden: true }).success).toBe(false);
  });
});
