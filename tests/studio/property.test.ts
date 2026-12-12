import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { BlockType } from '@/lib/studio/schema';
import { parseDesignDoc } from '@/lib/studio/schema';
import { useDesignStore } from '@/lib/studio/store';

const ADDABLE_TYPES: BlockType[] = [
  'text',
  'features',
  'gallery',
  'ctaBanner',
  'blogList',
  'contactForm',
  'loginForm',
  'registerForm',
  'newsletter',
  'shopGrid',
];

type ActionOp =
  | { kind: 'addBlock'; type: BlockType }
  | { kind: 'removeMiddle' }
  | { kind: 'moveMiddle'; dir: 'up' | 'down' }
  | { kind: 'duplicateMiddle' }
  | { kind: 'addPage'; name: string }
  | { kind: 'renamePage'; name: string }
  | { kind: 'deletePage' }
  | { kind: 'toggleGradient' }
  | { kind: 'undo' }
  | { kind: 'redo' };

const actionArb: fc.Arbitrary<ActionOp> = fc.oneof(
  fc.record({
    kind: fc.constant('addBlock' as const),
    type: fc.constantFrom(...ADDABLE_TYPES),
  }),
  fc.record({ kind: fc.constant('removeMiddle' as const) }),
  fc.record({
    kind: fc.constant('moveMiddle' as const),
    dir: fc.constantFrom('up' as const, 'down' as const),
  }),
  fc.record({ kind: fc.constant('duplicateMiddle' as const) }),
  fc.record({
    kind: fc.constant('addPage' as const),
    name: fc.string({ minLength: 1, maxLength: 16 }),
  }),
  fc.record({
    kind: fc.constant('renamePage' as const),
    name: fc.string({ minLength: 0, maxLength: 20 }),
  }),
  fc.record({ kind: fc.constant('deletePage' as const) }),
  fc.record({ kind: fc.constant('toggleGradient' as const) }),
  fc.record({ kind: fc.constant('undo' as const) }),
  fc.record({ kind: fc.constant('redo' as const) }),
);

describe('Studio property test', () => {
  it('always keeps DesignDoc valid under parseDesignDoc after any sequence of actions', () => {
    fc.assert(
      fc.property(fc.array(actionArb, { minLength: 1, maxLength: 30 }), (ops) => {
        const store = useDesignStore.getState();
        store.clearAll();
        store.ensureSeeded(null, []);

        for (const op of ops) {
          const state = useDesignStore.getState();
          const doc = state.doc!;
          const activePage =
            doc.pages.find((p) => p.id === doc.activePageId) ?? doc.pages[0];
          const middleBlocks = activePage.blocks.filter(
            (b) => b.type !== 'header' && b.type !== 'footer',
          );
          const targetBlock = middleBlocks[0];

          switch (op.kind) {
            case 'addBlock':
              state.addBlock(activePage.id, op.type);
              break;
            case 'removeMiddle':
              if (targetBlock) state.removeBlock(activePage.id, targetBlock.id);
              break;
            case 'moveMiddle':
              if (targetBlock) state.moveBlock(activePage.id, targetBlock.id, op.dir);
              break;
            case 'duplicateMiddle':
              if (targetBlock) state.duplicateBlock(activePage.id, targetBlock.id);
              break;
            case 'addPage':
              state.addPage(op.name);
              break;
            case 'renamePage':
              state.renamePage(activePage.id, op.name);
              break;
            case 'deletePage':
              state.deletePage(activePage.id);
              break;
            case 'toggleGradient':
              state.setTokenGroup('gradient', {
                ...doc.tokens.gradient,
                enabled: !doc.tokens.gradient.enabled,
              });
              break;
            case 'undo':
              state.undo();
              break;
            case 'redo':
              state.redo();
              break;
          }

          const after = useDesignStore.getState().doc!;
          const parsed = parseDesignDoc(after);
          expect(parsed.ok).toBe(true);
        }
      }),
      { numRuns: 30 },
    );
  });
});
