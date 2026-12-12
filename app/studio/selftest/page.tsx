'use client';

import { useCallback, useEffect, useState } from 'react';
import { Canvas } from '@/components/studio/Canvas';
import { Button } from '@/components/ui/AuthPrimitives';
import {
  isStudioTestEnabled,
  STUDIO_SAMPLE_FIXTURES,
} from '@/lib/studio/fixtures';
import { STUDIO_LOOKS } from '@/lib/studio/looks';
import type { BlockType } from '@/lib/studio/schema';
import { useDesignStore } from '@/lib/studio/store';

interface SelfTestLine {
  name: string;
  pass: boolean;
  reason?: string;
}

const nextFrame = () =>
  new Promise<void>((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });

export default function StudioSelfTestPage() {
  const [results, setResults] = useState<SelfTestLine[]>([]);
  const [running, setRunning] = useState(false);
  const enabled = isStudioTestEnabled();

  const runSuite = useCallback(async () => {
    if (!enabled) return;
    setRunning(true);
    const out: SelfTestLine[] = [];

    const step = async (name: string, fn: () => void | Promise<void>) => {
      try {
        await fn();
        out.push({ name, pass: true });
      } catch (err) {
        out.push({
          name,
          pass: false,
          reason: err instanceof Error ? err.message : 'Failed',
        });
      }
    };

    const store = useDesignStore.getState();
    store.clearAll();
    store.ensureSeeded(null, STUDIO_SAMPLE_FIXTURES.typical);
    const initialHash = useDesignStore.getState().doc!.seed.hash;
    await nextFrame();

    // 1. Apply each look and verify --d-primary on the real DOM
    for (const look of STUDIO_LOOKS) {
      await step(`Apply look: ${look.name}`, async () => {
        const res = useDesignStore.getState().applyLook(look.id);
        if (!res.ok) throw new Error(res.reason);
        await nextFrame();
        const root = document.querySelector<HTMLElement>(
          '[data-testid="canvas-root"]',
        );
        const cssPrimary = root?.style.getPropertyValue('--d-primary').trim();
        if (cssPrimary !== look.tokens.colors.primary) {
          throw new Error(
            `Expected --d-primary ${look.tokens.colors.primary}, got "${cssPrimary}"`,
          );
        }
      });
    }

    // 2. Main colour, fonts, text size, corners
    await step('Change main colour, fonts, text size, and corners', () => {
      if (!useDesignStore.getState().applyMainColour('#0B5FA5').ok) {
        throw new Error('applyMainColour failed');
      }
      if (!useDesignStore.getState().applyFontPair('modern').ok) {
        throw new Error('applyFontPair failed');
      }
      if (!useDesignStore.getState().applyTextSize('large').ok) {
        throw new Error('applyTextSize failed');
      }
      if (!useDesignStore.getState().applyCorners('pill').ok) {
        throw new Error('applyCorners failed');
      }
    });

    // 3. Add each Tier 1 section, edit text, change layout, move, duplicate, remove
    await step('Add each Tier 1 section', () => {
      const p = useDesignStore.getState().addPage('Tier 1 Check');
      if (!p.ok) throw new Error(p.reason);
      const pid = p.data.id;
      const tier1Middle: BlockType[] = [
        'hero',
        'text',
        'features',
        'contactForm',
        'loginForm',
      ];
      for (const t of tier1Middle) {
        const r = useDesignStore.getState().addBlock(pid, t);
        if (!r.ok) throw new Error(`Failed adding ${t}: ${r.reason}`);
      }
      // Header and footer already exist on the new page
      const types = new Set(
        useDesignStore
          .getState()
          .doc!.pages.find((pg) => pg.id === pid)!
          .blocks.map((b) => b.type),
      );
      for (const req of [
        'header',
        'hero',
        'text',
        'features',
        'contactForm',
        'loginForm',
        'footer',
      ] as BlockType[]) {
        if (!types.has(req)) throw new Error(`Missing ${req}`);
      }
    });

    await step('Edit text, change layout, move, duplicate, and remove', () => {
      const pageId = useDesignStore.getState().doc!.pages[0].id;
      const added = useDesignStore.getState().addBlock(pageId, 'text');
      if (!added.ok) throw new Error(added.reason);
      const id = added.data.id;
      if (
        !useDesignStore
          .getState()
          .updateBlockProps(pageId, id, { heading: 'Self test' }).ok
      ) {
        throw new Error('updateBlockProps failed');
      }
      if (!useDesignStore.getState().setVariant(pageId, id, 'twoColumn').ok) {
        throw new Error('setVariant failed');
      }
      useDesignStore.getState().moveBlock(pageId, id, 'up');
      useDesignStore.getState().moveBlock(pageId, id, 'down');
      const dup = useDesignStore.getState().duplicateBlock(pageId, id);
      if (!dup.ok) throw new Error(dup.reason);
      if (!useDesignStore.getState().removeBlock(pageId, dup.data.id).ok) {
        throw new Error('removeBlock failed');
      }
    });

    // 4. Undo until initial hash returns, then redo
    await step('Undo back to initial hash and redo', () => {
      while (useDesignStore.getState().history.length > 0) {
        useDesignStore.getState().undo();
      }
      if (useDesignStore.getState().doc!.seed.hash !== initialHash) {
        throw new Error('Initial hash did not match after undo');
      }
      if (!useDesignStore.getState().redo()) {
        throw new Error('Redo failed');
      }
    });

    // 5. Add, rename, remove page
    await step('Add, rename, and remove a page', () => {
      const p = useDesignStore.getState().addPage('About');
      if (!p.ok) throw new Error(p.reason);
      if (!useDesignStore.getState().renamePage(p.data.id, 'Services').ok) {
        throw new Error('renamePage failed');
      }
      if (!useDesignStore.getState().deletePage(p.data.id).ok) {
        throw new Error('deletePage failed');
      }
    });

    // 6. Toggle Try it and Save
    await step('Toggle Try it and save (assert savedAt)', () => {
      useDesignStore.getState().setTrying(true);
      if (!useDesignStore.getState().ui.trying) {
        throw new Error('Try it toggle failed');
      }
      const saved = useDesignStore.getState().saveDesign();
      if (!saved.ok || !saved.data.savedAt) {
        throw new Error('savedAt missing after saveDesign');
      }
    });

    // 7. Cleanup: reset to loaded fixture
    useDesignStore.getState().clearAll();
    useDesignStore
      .getState()
      .ensureSeeded(null, STUDIO_SAMPLE_FIXTURES.typical);

    setResults(out);
    setRunning(false);
  }, [enabled]);

  useEffect(() => {
    const t = setTimeout(() => {
      void runSuite();
    }, 0);
    return () => clearTimeout(t);
  }, [runSuite]);

  if (!enabled) {
    return (
      <main className="mx-auto max-w-2xl p-6 text-sm text-forestDeep">
        Self-test is disabled in production.
      </main>
    );
  }

  const passedCount = results.filter((r) => r.pass).length;
  const allPass = results.length > 0 && passedCount === results.length;

  return (
    <main className="mx-auto max-w-4xl p-6 font-mono text-xs text-forestDeep space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold">Studio Self-Test</h1>
          <p
            data-testid="selftest-summary"
            className={`mt-1 font-semibold ${
              allPass ? 'text-forest' : 'text-[#B8432F]'
            }`}
          >
            {results.length === 0
              ? 'Running checks...'
              : allPass
                ? `ALL PASS (${passedCount}/${results.length})`
                : `FAIL (${results.length - passedCount} failed of ${results.length})`}
          </p>
        </div>
        <Button
          variant="secondary"
          disabled={running}
          className="min-h-10! px-3! py-1.5! text-xs!"
          onClick={() => void runSuite()}
        >
          Run again
        </Button>
      </div>

      <ul className="space-y-1 rounded-xl border border-forest/15 bg-cream p-4">
        {results.map((r, i) => (
          <li
            key={i}
            data-selftest-status={r.pass ? 'PASS' : 'FAIL'}
            className={r.pass ? 'text-forest' : 'text-[#B8432F]'}
          >
            {r.pass ? 'PASS' : 'FAIL'} — {r.name}
            {r.reason ? ` (${r.reason})` : ''}
          </li>
        ))}
      </ul>

      {/* Hidden live Canvas mount for real DOM --d-* checks */}
      <div className="sr-only" aria-hidden="true">
        <Canvas device="desktop" preview={true} />
      </div>
    </main>
  );
}
