import { describe, expect, it } from 'vitest';
import { analyze, analyzeWithTrace } from '@/lib/engine/analyze';
import { parseQuantities, parseQuantity } from '@/lib/engine/quantity';
import { parseTimeframe } from '@/lib/engine/time';
import { briefToMarkdown, buildBrief } from '@/lib/engine/brief';

const NOW = new Date('2026-12-06T00:00:00.000Z');

function deadline(text: string) {
  return analyze(text, 'website', { now: NOW }).items.find((item) => item.topicId === 'deadline');
}

describe('quantity parser', () => {
  it('parses digits, number words, articles, couple and half forms with exact offsets', () => {
    expect(parseQuantity('a five page site')).toMatchObject({ value: 5, approx: false, start: 2, end: 6 });
    expect(parseQuantity('5-page')).toMatchObject({ value: 5, start: 0, end: 1 });
    expect(parseQuantity('two revisions')).toMatchObject({ value: 2, approx: false, start: 0, end: 3 });
    expect(parseQuantity('a couple of weeks')).toMatchObject({ value: 2, approx: true, start: 0, end: 11 });
    expect(parseQuantity('half a month')).toMatchObject({ value: 0.5, approx: true, start: 0, end: 6 });
    expect(parseQuantity('an extra page')).toMatchObject({ value: 1, approx: true, start: 0, end: 2 });
    expect(parseQuantities('one two twenty').map((quantity) => quantity.value)).toEqual([1, 2, 20]);
  });

  it('uses shared quantities for pages, revisions and budget topics', () => {
    const pages = analyze('Build a five page site.', 'website').items.find((item) => item.topicId === 'pages');
    const revisions = analyze('Include two revisions.', 'website').items.find((item) => item.topicId === 'revisions');
    const budget = analyze('Budget is 5.', 'website').items.find((item) => item.topicId === 'budget');
    expect(pages).toMatchObject({ label: 'confirmed', value: 5 });
    expect(revisions).toMatchObject({ label: 'confirmed', value: 2 });
    expect(budget).toMatchObject({ label: 'unclear', value: 5 });
  });
});

describe('timeframe parser', () => {
  it.each([
    'I need a website in a month.',
    'The site is due within 4 weeks.',
    'Finish in 30 days.',
    'Timeline: one month.',
    'Complete by next month.',
    'Finish by the end of March.',
    'Finish by the end of the month.',
    'Deliver by 15 March.',
    'We need a couple of weeks.',
    'Deadline is 15/03.',
  ])('recognizes concrete timeframe: %s', (text) => {
    expect(deadline(text)?.label).toBe('confirmed');
  });

  it.each(['soon', 'quickly', 'ASAP', 'a few weeks', 'a month or two', 'before Diwali'])('classifies vague timeframe as unclear: %s', (phrase) => {
    expect(deadline(`We need the website ${phrase}.`)?.label).toBe('unclear');
  });

  it('treats no rush as a confirmed flexible deadline', () => {
    expect(deadline('There is no rush on the website.')?.label).toBe('confirmed');
    expect(deadline('There is no rush on the website.')?.value).toEqual(['no rush']);
  });

  it.each([
    'I launched last month.',
    'The launch was a month ago.',
    'We need monthly updates.',
    'This is a month-to-month retainer.',
    'I have a month of experience.',
  ])('does not interpret non-deadline phrase as a concrete deadline: %s', (text) => {
    expect(deadline(text)?.label).not.toBe('confirmed');
  });

  it('prefers a concrete timeframe over vague wording and computes a deterministic date', () => {
    const text = 'Launch in a month, but quickly.';
    const item = deadline(text);
    expect(item?.label).toBe('confirmed');
    expect(item?.quote?.text).toBe('in a month');
    expect(item?.value).toEqual(['About 1 month', 'Suggested, not yet confirmed: approximately 6 January 2027']);
    expect(parseTimeframe('in a month', NOW)[0]?.date).toBe('2027-01-06');

    const brief = buildBrief(analyze(text, 'website', { now: NOW }), []);
    const section = brief.sections.find((candidate) => candidate.topicId === 'deadline');
    expect(section?.value).toBe('About 1 month (your words: "in a month")\nSuggested, not yet confirmed: approximately 6 January 2027');
    expect(briefToMarkdown(brief)).toContain('About 1 month (your words: "in a month")');
    expect(brief.checklist.find((entry) => entry.startsWith('Timeline and deadline:'))).not.toContain('Suggested');
  });

  it('returns a trace with time rule, vague hits, and rejected candidates', () => {
    const trace = analyzeWithTrace('I will send photos next month, but the site is due soon.', 'website', { now: NOW });
    const deadlineTrace = trace.topics.find((topic) => topic.topicId === 'deadline');
    expect(deadlineTrace?.matchedRuleIds).toContain('deadline.time.vague');
    expect(deadlineTrace?.vagueHits.length).toBeGreaterThan(0);
    expect(deadlineTrace?.candidatesRejected.some((candidate) => candidate.reason.includes('materials'))).toBe(true);
  });
});
