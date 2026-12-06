import { describe, expect, it } from 'vitest';
import {
  analyze,
  analyzeWithTrace,
  briefToMarkdown,
  buildBrief,
  getQuestion,
  hasDraftEstimates,
  questionsToText,
  segmentSentences,
} from '@/lib/engine';
import { redact } from '@/lib/llm/redact';
import type { Answer, ProjectType } from '@/lib/schemas';
import requestsDataset from './requests.json';

interface TestRequestCase {
  id: string;
  projectType: ProjectType;
  text: string;
  expected: Record<string, 'confirmed' | 'unclear' | 'missing'>;
}

describe('Rhea Rules Engine', () => {
  it('handles the worked example with exact expected labels and quotes', () => {
    const text = 'Build a modern website quickly. It should have a menu and a contact form.';
    const analysis = analyze(text, 'website');

    const byTopic = new Map(analysis.items.map((item) => [item.topicId, item]));

    expect(byTopic.get('menu')?.label).toBe('confirmed');
    expect(byTopic.get('menu')?.quote?.text).toBe('a menu');

    expect(byTopic.get('contact_form')?.label).toBe('confirmed');
    expect(byTopic.get('contact_form')?.quote?.text).toBe('a contact form');

    expect(byTopic.get('visual_style')?.label).toBe('unclear');
    expect(byTopic.get('visual_style')?.quote?.text).toBe('modern');

    expect(byTopic.get('deadline')?.label).toBe('unclear');
    expect(byTopic.get('deadline')?.quote?.text).toBe('quickly');

    expect(byTopic.get('pages')?.label).toBe('missing');
    expect(byTopic.get('pages')?.quote).toBeUndefined();

    expect(byTopic.get('content_provider')?.label).toBe('missing');
    expect(byTopic.get('content_provider')?.quote).toBeUndefined();
  });

  it('maintains the quote slice invariant on every confirmed or unclear item', () => {
    for (const sample of requestsDataset as unknown as TestRequestCase[]) {
      const result = analyze(sample.text, sample.projectType);
      for (const item of result.items) {
        if (item.label === 'confirmed' || item.label === 'unclear') {
          expect(item.quote, `${sample.id} / ${item.topicId} missing quote`).toBeDefined();
          if (item.quote) {
            expect(sample.text.slice(item.quote.start, item.quote.end)).toBe(item.quote.text);
          }
        } else {
          expect(item.quote).toBeUndefined();
        }
      }
    }
  });

  it('marks bare budget amounts unclear with an exact quote and a diagnostic reason', () => {
    const text = 'I need a website for my bakery at around 2000 in a week.';
    const result = analyzeWithTrace(text, 'website');
    const budget = result.analysis.items.find((item) => item.topicId === 'budget');
    const budgetTrace = result.topics.find((topic) => topic.topicId === 'budget');

    expect(budget?.label).toBe('unclear');
    expect(budget?.quote?.text).toBe('2000');
    expect(budget?.reason).toBe('You gave an amount but not the currency or what it covers.');
    expect(budgetTrace).toMatchObject({
      label: 'unclear',
      reason: 'You gave an amount but not the currency or what it covers.',
    });
  });

  it.each([
    ['Rs 2000', 'Rs 2000'],
    ['INR 2000', 'INR 2000'],
    ['2000 rupees', '2000 rupees'],
    ['2000 dollars', '2000 dollars'],
    ['USD 2000', 'USD 2000'],
    ['2000 EUR', '2000 EUR'],
    ['2 lakh', '2 lakh'],
    ['2k', '2k'],
    ['$2000', '$2000'],
  ])('recognizes %s as a budget with currency or unit', (amount, quote) => {
    const result = analyze(`Budget around ${amount}.`, 'website');
    const budget = result.items.find((item) => item.topicId === 'budget');

    expect(budget?.label).toBe('confirmed');
    expect(budget?.quote?.text).toBe(quote);
  });

  it.each([
    ['I need a website with 5 pages.', 'pages', 'confirmed'],
    ['I need a website by 15 March.', 'deadline', 'confirmed'],
    ['I need a website in 30 days.', 'deadline', 'confirmed'],
  ])('does not interpret a page count or date as a budget: %s', (text, otherTopic, otherLabel) => {
    const result = analyze(text, 'website');
    expect(result.items.find((item) => item.topicId === 'budget')?.label).toBe('missing');
    expect(result.items.find((item) => item.topicId === otherTopic)?.label).toBe(otherLabel);
  });

  it('never marks "no blog" as a positive confirmed blog item and records the exclusion', () => {
    const text = 'Please build a 4-page site with no blog and without a contact form.';
    const analysis = analyze(text, 'website');
    const byTopic = new Map(analysis.items.map((item) => [item.topicId, item]));

    const blog = byTopic.get('blog');
    expect(blog?.label).toBe('confirmed');
    expect(blog?.reason).toBe('You said you do not want this.');
    expect(blog?.quote?.text.toLowerCase()).toContain('no blog');

    const form = byTopic.get('contact_form');
    expect(form?.label).toBe('confirmed');
    expect(form?.reason).toBe('You said you do not want this.');
  });

  it('prefers unclear when a vague word and a pattern appear for the same topic in a sentence', () => {
    const text = 'We want a clean brand colours look and a modern #1F4D3A vibe.';
    const analysis = analyze(text, 'website');
    const style = analysis.items.find((i) => i.topicId === 'visual_style');
    expect(style?.label).toBe('unclear');
    expect(style?.quote?.text.toLowerCase()).toBe('clean');
  });

  it('handles mixed case, repeated words, empty strings, 5000-char inputs, and non-English text safely', () => {
    const empty = analyze('', 'website');
    expect(empty.items.every((i) => i.label === 'missing')).toBe(true);

    const nonEnglish = analyze('Necesito un sitio web moderno y rápido para mi tienda.', 'website');
    expect(nonEnglish.items.some((i) => i.label === 'confirmed')).toBe(false);

    const mixedCase = analyze('NEED A MODERN WEBSITE QUICKLY WITH A MENU AND CONTACT FORM.', 'website');
    const menu = mixedCase.items.find((i) => i.topicId === 'menu');
    expect(menu?.label).toBe('confirmed');
    expect(mixedCase.text.slice(menu!.quote!.start, menu!.quote!.end)).toBe(menu!.quote!.text);
    expect(menu?.quote?.text).toBe('A MENU');

    const repeated = analyze('Modern modern modern! Menu menu menu!', 'website');
    const repStyle = repeated.items.find((i) => i.topicId === 'visual_style');
    expect(repStyle?.label).toBe('unclear');
    expect(repeated.text.slice(repStyle!.quote!.start, repStyle!.quote!.end)).toBe(repStyle!.quote!.text);

    const large = 'We need a clean site soon. '.repeat(200); // > 5,000 chars
    expect(large.length).toBeGreaterThan(5000);
    const largeRes = analyze(large, 'website');
    expect(largeRes.items.length).toBeGreaterThan(10);
  });

  it('runs analyze on 2,000 characters in under 50 ms', () => {
    const text2k = 'Build a modern website quickly with a menu and a contact form. '.repeat(35);
    expect(text2k.length).toBeGreaterThan(2000);

    const start = performance.now();
    analyze(text2k, 'website');
    const elapsedMs = performance.now() - start;

    expect(elapsedMs).toBeLessThan(50);
  });

  it('preserves exact offsets when segmenting sentences', () => {
    const text = 'First sentence here.   Second sentence! Third?';
    const segments = segmentSentences(text);
    expect(segments.length).toBe(3);
    for (const seg of segments) {
      expect(text.slice(seg.start, seg.end)).toBe(seg.text);
    }
  });

  it('never lets suggested answers enter the brief as confirmed facts', () => {
    const analysis = analyze('Build a modern website quickly.', 'website');
    const answers: Answer[] = [
      {
        itemId: 'visual_style-8',
        topicId: 'visual_style',
        choice: 'suggested',
        value: 'Clean and minimal (plenty of whitespace, crisp typography)',
        status: 'suggested',
        at: '2026-12-05T15:00:00.000Z',
      },
      {
        itemId: 'pages-none',
        topicId: 'pages',
        choice: 'A',
        value: 'Single landing page (all key info on one scrolling page)',
        status: 'confirmed',
        at: '2026-12-05T15:01:00.000Z',
      },
    ];

    const brief = buildBrief(analysis, answers);
    const visualSection = brief.sections.find((s) => s.topicId === 'visual_style');
    const pagesSection = brief.sections.find((s) => s.topicId === 'pages');

    expect(visualSection?.value).toBeNull();
    expect(visualSection?.source).toBe('tbc');

    expect(pagesSection?.value).toContain('Single landing page');
    expect(pagesSection?.source).toBe('answer');

    const md = briefToMarkdown(brief);
    expect(md).toContain('To be confirmed');
    expect(md).toContain('Single landing page');
  });

  it('adds only the client-facing draft-estimate footnote when requested', () => {
    const brief = buildBrief(analyze('Build a website for my bakery.', 'website'), []);
    const draftChoice: Answer = {
      itemId: 'pages-1',
      topicId: 'pages',
      choice: 'A',
      value: 'One scrolling page',
      status: 'confirmed',
      at: '2026-12-06T00:00:00.000Z',
    };
    const hasDraft = hasDraftEstimates('website', [draftChoice]);

    expect(briefToMarkdown(brief)).not.toContain('Some estimates are drafts.');
    expect(hasDraft).toBe(true);
    expect(hasDraftEstimates('website', [{ ...draftChoice, status: 'suggested' }])).toBe(false);
    const markdown = briefToMarkdown(brief, { hasDraftEstimates: hasDraft });
    expect(markdown).toContain('Some estimates are drafts.');
    expect(markdown).not.toContain('Draft estimate');
    expect(markdown).not.toMatch(/Effort:\s*(?:Low|Medium|High)/);
  });

  it('generates questions only for non-confirmed items and formats them for email, chat, and list', () => {
    const analysis = analyze('Build a modern website quickly. It should have a menu.', 'website');
    const questions = analysis.items
      .map((item) => getQuestion(item, 'website'))
      .filter((q): q is NonNullable<typeof q> => q !== null);

    expect(questions.some((q) => q.topicId === 'menu')).toBe(false);
    expect(questions.some((q) => q.topicId === 'visual_style')).toBe(true);

    const email = questionsToText(questions.slice(0, 3), 'email');
    const chat = questionsToText(questions.slice(0, 3), 'chat');
    const list = questionsToText(questions.slice(0, 3), 'list');

    expect(email).toContain('Hi there,');
    expect(email).toContain('Option A:');
    expect(chat).toContain('Hey!');
    expect(list).toContain('1.');
  });

  it('evaluates the 30-request labelled dataset with zero wrongly confirmed items', () => {
    const cases = requestsDataset as unknown as TestRequestCase[];
    let totalChecks = 0;
    let exactMatches = 0;
    let falseConfirmed = 0;

    for (const c of cases) {
      const analysis = analyze(c.text, c.projectType);
      const byTopic = new Map(analysis.items.map((i) => [i.topicId, i.label]));

      for (const [topicId, expectedLabel] of Object.entries(c.expected)) {
        totalChecks += 1;
        const actual = byTopic.get(topicId);
        if (actual === expectedLabel) {
          exactMatches += 1;
        }
        if (actual === 'confirmed' && expectedLabel !== 'confirmed') {
          falseConfirmed += 1;
        }
        expect(actual, `${c.id} topic "${topicId}"`).toBe(expectedLabel);
      }
    }

    const accuracy = ((exactMatches / totalChecks) * 100).toFixed(1);
    console.info(
      `[Rhea Labelled Test Set] ${cases.length} requests | ${exactMatches}/${totalChecks} topic checks matched (${accuracy}%) | falseConfirmed=${falseConfirmed}`
    );

    expect(falseConfirmed).toBe(0);
    expect(exactMatches).toBe(totalChecks);
  });

  it('redacts emails and phone numbers before sending text to the LLM', () => {
    const raw = 'Contact me at alice.smith@example.co.uk or call +1 (555) 234-5678 / 9876543210.';
    const clean = redact(raw);
    expect(clean).not.toContain('alice.smith@example.co.uk');
    expect(clean).not.toContain('234-5678');
    expect(clean).not.toContain('9876543210');
    expect(clean).toContain('[email]');
    expect(clean).toContain('[phone]');
  });
});
