import { describe, expect, it } from 'vitest';
import { analyze } from '@/lib/engine';
import type { Item, ProjectType } from '@/lib/schemas';
import requests from '@/tests/requests.json';
import { buildEvidenceSegments, questionIndexForItem, verifiedQuote } from './reviewEvidence';

function item(id: string, text: string, start: number, end: number, label: Item['label'] = 'confirmed'): Item {
  return {
    id, topicId: id, topic: id, label, quote: { text: text.slice(start, end), start, end },
    priority: 1, blocksWork: true, reason: 'Test evidence',
  };
}

describe('Review evidence', () => {
  it('preserves partially overlapping quotes without duplicating source characters', () => {
    const text = 'abcdefghij';
    const a = item('a', text, 1, 6);
    const b = item('b', text, 4, 9, 'unclear');
    const segments = buildEvidenceSegments(text, [a, b]);
    expect(segments.map((s) => [s.text, s.items.map((i) => i.id)])).toEqual([
      ['a', []], ['bcd', ['a']], ['ef', ['a', 'b']], ['ghi', ['b']], ['j', []],
    ]);
    expect(segments.map((s) => s.text).join('')).toBe(text);
  });

  it('supports nested and identical spans, including several cards for one phrase', () => {
    const text = 'a contact form';
    const a = item('a', text, 0, text.length);
    const b = item('b', text, 2, 9);
    const c = item('c', text, 2, 9, 'unclear');
    const segments = buildEvidenceSegments(text, [a, b, c]);
    expect(segments[1].items.map((i) => i.id)).toEqual(['a', 'b', 'c']);
    for (const i of [a, b, c]) {
      expect(segments.filter((s) => s.items.includes(i)).map((s) => s.text).join('')).toBe(i.quote?.text);
    }
  });

  it('does not highlight a different instance of repeated wording', () => {
    const text = 'menu then menu';
    const a = item('menu', text, 10, 14);
    const segments = buildEvidenceSegments(text, [a]);
    expect(segments.filter((s) => s.items.length > 0).map((s) => [s.start, s.text])).toEqual([[10, 'menu']]);
  });

  it('rejects invalid offsets, mismatched text, missing quotes and quotes on missing items', () => {
    const text = 'abcdef';
    const good = item('good', text, 1, 3);
    const invalid = [
      { ...good, quote: { start: -1, end: 3, text: 'abc' } },
      { ...good, quote: { start: 1, end: 99, text: 'bcdef' } },
      { ...good, quote: { start: 1.5, end: 3, text: 'bc' } },
      { ...good, quote: { start: 3, end: 3, text: '' } },
      { ...good, quote: { start: 1, end: 3, text: 'wrong' } },
      { ...good, quote: undefined },
      { ...good, label: 'missing' as const },
    ];
    for (const i of invalid) expect(verifiedQuote(text, i)).toBeUndefined();
    expect(buildEvidenceSegments(text, invalid)).toEqual([{ start: 0, end: 6, text, items: [] }]);
  });

  it('preserves whitespace, punctuation and UTF-16 offsets around emoji', () => {
    const text = '  👋\nmenu!\t';
    const start = text.indexOf('menu');
    const i = item('menu', text, start, start + 4);
    const segments = buildEvidenceSegments(text, [i]);
    expect(segments.map((s) => s.text).join('')).toBe(text);
    expect(segments.find((s) => s.items.length)?.text).toBe('menu');
    expect(buildEvidenceSegments('', [])).toEqual([]);
  });

  it('links real engine content and media responsibilities when their quotes overlap', () => {
    const analysis = analyze('I will provide the content and photos.', 'website');
    const segments = buildEvidenceSegments(analysis.text, analysis.items);
    expect(segments.some((part) =>
      part.items.some((i) => i.topicId === 'content_provider') &&
      part.items.some((i) => i.topicId === 'media_provider')
    )).toBe(true);
  });

  it('reconstructs every exact quote in the existing labelled request dataset', () => {
    for (const sample of requests as { text: string; projectType: ProjectType }[]) {
      const analysis = analyze(sample.text, sample.projectType);
      const segments = buildEvidenceSegments(analysis.text, analysis.items);
      expect(segments.map((s) => s.text).join('')).toBe(analysis.text);
      for (const i of analysis.items) {
        const matches = segments.filter((s) => s.items.some((candidate) => candidate.id === i.id));
        if (i.label === 'missing') expect(matches).toHaveLength(0);
        else {
          expect(verifiedQuote(analysis.text, i)).toBeDefined();
          expect(matches.map((s) => s.text).join('')).toBe(i.quote?.text);
        }
      }
    }
  });

  it('routes each unclear or missing card to its exact decision index', () => {
    const analysis = analyze('Build a modern website quickly. It needs a menu.', 'website');
    const open = analysis.items.filter((i) => i.label !== 'confirmed');
    expect(open.length).toBeGreaterThan(0);
    for (const [index, i] of open.entries()) {
      expect(questionIndexForItem(analysis.items, i.id)).toBe(index);
    }
    for (const i of analysis.items.filter((i) => i.label === 'confirmed')) {
      expect(questionIndexForItem(analysis.items, i.id)).toBe(-1);
    }
    expect(questionIndexForItem(analysis.items, 'unknown')).toBe(-1);
  });
});
