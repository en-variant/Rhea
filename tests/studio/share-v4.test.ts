import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Answer } from '@/lib/schemas';
import {
  decodeShareState,
  encodeShareState,
  type ShareStateV4,
} from '@/lib/share';
import { seedFromAnswers } from '@/lib/studio/seed';

describe('Share state v4 with Studio design', () => {
  it('round-trips arbitrary v4 share state including DesignDoc', () => {
    const choiceArb = fc.constantFrom('A' as const, 'B' as const, 'C' as const);

    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 200 }),
        choiceArb,
        choiceArb,
        (text, pagesChoice, styleChoice) => {
          const answers: Answer[] = [
            {
              itemId: 'item_pages',
              topicId: 'pages',
              choice: pagesChoice,
              value: 'Pages',
              status: 'confirmed',
              at: '2026-12-12T00:00:00.000Z',
            },
            {
              itemId: 'item_style',
              topicId: 'visual_style',
              choice: styleChoice,
              value: 'Style',
              status: 'confirmed',
              at: '2026-12-12T00:00:00.000Z',
            },
          ];

          const design = seedFromAnswers(null, answers, {
            now: '2026-12-12T00:00:00.000Z',
          });

          const state: ShareStateV4 = {
            v: 4,
            projectType: 'website',
            text,
            answers,
            aiAnswers: [],
            briefEdits: {},
            changeRequests: [],
            decisionLog: [
              {
                topicId: 'design',
                from: 'empty',
                to: 'confirmed',
                source: 'client',
                at: '2026-12-12T00:00:00.000Z',
              },
            ],
            design,
          };

          const encoded = encodeShareState(state);
          expect(encoded.length).toBeLessThanOrEqual(6000);
          const decoded = decodeShareState(encoded);
          expect(decoded).toEqual(state);
        },
      ),
      { numRuns: 20 },
    );
  });
});
