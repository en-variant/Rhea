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
  it('round-trips v2 state and arbitrary decision logs', () => {
    fc.assert(fc.property(fc.string({ maxLength: 300 }), fc.array(logEntry, { maxLength: 20 }), (text, decisionLog) => {
      const state: EncodableShareState = {
        v: 2,
        projectType: 'website',
        text,
        answers: [],
        briefEdits: {},
        changeRequests: [],
        decisionLog,
      };
      expect(decodeShareState(encodeShareState(state))).toEqual(state);
    }));
  });

  it('opens a v1 payload as a v2 state with an empty decision log', () => {
    const v1 = {
      v: 1,
      projectType: 'website',
      text: 'Build a menu.',
      answers: [],
      briefEdits: {},
      changeRequests: [],
    };
    const encoded = compressToEncodedURIComponent(JSON.stringify(v1));
    expect(decodeShareState(encoded)).toEqual({ ...v1, v: 2, decisionLog: [] });
  });
});
