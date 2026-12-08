import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { compressToEncodedURIComponent } from 'lz-string';
import { deriveBoard } from '@/lib/board';
import { decodeShareState, encodeShareState } from '@/lib/share';
import { impactForChange, requestBecomesAgreed } from '@/lib/changeRequests';
import { checkContactForm, checkNavigation, type Inventory } from '@/lib/delivery/checks';
import { analyze } from '@/lib/engine';
import type { Analysis } from '@/lib/schemas';

const analysis: Analysis = {
  text: 'Build a modern website with a menu.',
  projectType: 'website',
  items: [
    { id: 'i1', topicId: 'menu', topic: 'Navigation menu', label: 'confirmed', quote: { text: 'menu', start: 35, end: 39 }, reason: 'Stated.', priority: 1, blocksWork: true },
    { id: 'i2', topicId: 'pages', topic: 'Number of pages', label: 'missing', reason: 'Not mentioned.', priority: 1, blocksWork: true },
    { id: 'i3', topicId: 'visual_style', topic: 'Visual style', label: 'unclear', quote: { text: 'modern', start: 11, end: 17 }, reason: 'Vague.', priority: 2, blocksWork: false },
  ],
};

describe('remaining work pure functions', () => {
  it('derives confirmed, half and empty board states', () => {
    const result = deriveBoard(analysis, [{ itemId: 'i3', topicId: 'visual_style', choice: 'suggested', value: 'Minimal', status: 'suggested', at: '2026-12-05T00:00:00Z' }]);
    expect(result.find((socket) => socket.topicId === 'menu')?.state).toBe('snapped');
    expect(result.find((socket) => socket.topicId === 'pages')?.state).toBe('empty');
    expect(result.find((socket) => socket.topicId === 'visual_style')?.state).toBe('half');
  });

  it('round trips v3 share state including the decision log', () => {
    const state = {
      v: 3 as const,
      projectType: 'website' as const,
      text: 'Build a menu and a contact form.',
      answers: [],
      aiAnswers: [],
      briefEdits: { menu: 'Confirmed menu' },
      changeRequests: [],
      decisionLog: [{ topicId: 'menu', from: 'empty' as const, to: 'confirmed' as const, source: 'client' as const, at: '2026-12-06T00:00:00Z' }],
    };
    expect(decodeShareState(encodeShareState(state))).toEqual(state);
  });

  it('opens legacy v1 links and adds an empty decision log', () => {
    const legacy = { v: 1, projectType: 'website', text: 'Build a menu.', answers: [], briefEdits: {}, changeRequests: [] };
    expect(decodeShareState(compressToEncodedURIComponent(JSON.stringify(legacy)))).toEqual({
      ...legacy,
      v: 3,
      aiAnswers: [],
      decisionLog: [],
    });
  });

  it('uses property testing to preserve arbitrary share text', () => {
    fc.assert(fc.property(fc.string({ maxLength: 300 }), (text) => {
      const state = { v: 3 as const, projectType: 'website' as const, text, answers: [], aiAnswers: [], briefEdits: {}, changeRequests: [], decisionLog: [] };
      expect(decodeShareState(encodeShareState(state)).text).toBe(text);
    }));
  });

  it('records agreement only when both sides are signed', () => {
    const request = { id: '1', title: 'Add page', description: 'Extra page', topicId: 'pages', impact: 'Impact', status: 'proposed' as const, at: '2026-12-05T00:00:00Z' };
    expect(requestBecomesAgreed({ ...request, clientAgreed: { name: 'Client', at: '2026-12-05T00:00:00Z' } }).status).toBe('proposed');
    expect(requestBecomesAgreed({ ...request, clientAgreed: { name: 'Client', at: '2026-12-05T00:00:00Z' }, freelancerAgreed: { name: 'Freelancer', at: '2026-12-05T00:00:00Z' } }).status).toBe('agreed');
  });

  it('returns written impact for mapped topics and fallback otherwise', () => {
    expect(impactForChange('website', 'pages')).not.toBe('Impact to be discussed');
    expect(impactForChange('website', 'unknown')).toBe('Impact to be discussed');
  });

  it('preserves exact quote offsets for random strings', () => {
    fc.assert(fc.property(fc.string({ maxLength: 500 }), (text) => {
      const randomAnalysis = analyze(text, 'website');
      for (const item of randomAnalysis.items) {
        if (item.quote) {
          expect(text.slice(item.quote.start, item.quote.end)).toBe(item.quote.text);
        }
      }
    }));
  });

  it('checks navigation and contact form structure deterministically', () => {
    const inventory: Inventory = {
      source: 'rhea-inspector',
      type: 'inventory',
      title: 'Good',
      hasViewportMeta: true,
      elements: [
        { id: 'r1', tag: 'nav', text: 'Menu', within: 'nav' },
        { id: 'r2', tag: 'a', text: 'About', within: 'nav' },
        { id: 'r3', tag: 'a', text: 'Work', within: 'nav' },
        { id: 'r4', tag: 'form', text: '', within: 'main' },
        { id: 'r5', tag: 'input', text: '', inputType: 'email', name: 'email', within: 'main' },
        { id: 'r6', tag: 'textarea', text: '', name: 'message', within: 'main' },
        { id: 'r7', tag: 'button', text: 'Send', within: 'main' },
      ],
    };
    expect(checkNavigation(inventory).verdict).toBe('found');
    expect(checkContactForm(inventory).verdict).toBe('found');
  });
});
