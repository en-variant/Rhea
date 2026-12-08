import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { compressToEncodedURIComponent } from 'lz-string';
import { decodeShareState, encodeShareState, type EncodableShareState } from '@/lib/share';

const logEntry = fc.record({
  topicId: fc.string({ maxLength: 30 }),
  from: fc.constantFrom('confirmed', 'half', 'empty'),
  to: fc.constantFrom('confirmed', 'half', 'empty'),
  source: fc.constantFrom('client', 'custom', 'accepted-suggestion'),
  at: fc.string({ maxLength: 40 }),
});

describe('versioned share state', () => {
  it('round-trips v3 state including AI snapshots and arbitrary decision logs', () => {
    fc.assert(fc.property(fc.string({ maxLength: 300 }), fc.array(logEntry, { maxLength: 20 }), (text, decisionLog) => {
      const state: EncodableShareState = {
        v: 3,
        projectType: 'website',
        text,
        answers: [],
        aiAnswers: [{ itemId: 'ai-1', topicId: 'ai-1', choice: 'A', value: 'Chosen option', status: 'confirmed', at: 'now', origin: 'ai', snapshot: { topic: 'Orders', question: 'How should orders work?', optionTitle: 'Form', quote: 'online shop' } }],
        briefEdits: {},
        changeRequests: [],
        decisionLog,
      };
      expect(decodeShareState(encodeShareState(state))).toEqual(state);
    }));
  });

  it('opens a v1 payload as v3 with no AI snapshots', () => {
    const v1 = {
      v: 1,
      projectType: 'website',
      text: 'Build a menu.',
      answers: [],
      briefEdits: {},
      changeRequests: [],
    };
    const encoded = compressToEncodedURIComponent(JSON.stringify(v1));
    expect(decodeShareState(encoded)).toEqual({ ...v1, v: 3, aiAnswers: [], decisionLog: [] });
  });

  it('opens v2 links as v3 and keeps checklist answers', () => {
    const v2 = { v: 2, projectType: 'branding', text: 'A logo', answers: [], briefEdits: {}, changeRequests: [], decisionLog: [] };
    const encoded = compressToEncodedURIComponent(JSON.stringify(v2));
    expect(decodeShareState(encoded)).toEqual({ ...v2, v: 3, aiAnswers: [] });
  });
});
