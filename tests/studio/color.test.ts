// @vitest-environment jsdom
import React from 'react';
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/font/google', () => {
  const mk = () => () => ({ variable: '--mock-font' });
  return {
    DM_Serif_Display: mk(),
    Inter: mk(),
    Lora: mk(),
    Montserrat: mk(),
    Playfair_Display: mk(),
    Poppins: mk(),
    Source_Sans_3: mk(),
    Space_Grotesk: mk(),
  };
});

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@/components/auth/AuthProvider', () => ({
  useAuth: () => ({ user: null, loading: false, authFetch: vi.fn(), setUser: vi.fn() }),
}));
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import {
  checkDerivedContrast,
  derivePalette,
  type HarmonyId,
  type SchemeId,
} from '@/lib/studio/color';
import { tokensToCssVars } from '@/lib/studio/cssVars';
import { parseDesignDoc } from '@/lib/studio/schema';
import { seedFromAnswers } from '@/lib/studio/seed';
import { useDesignStore } from '@/lib/studio/store';

const TEST_COLOURS = [
  '#000000', // black
  '#FFFFFF', // white
  '#808080', // mid grey
  '#FACC15', // bright yellow
  '#B8432F', // coral
  '#1F4D3A', // forest
  '#2563EB', // royal blue
  '#7C3AED', // purple
  '#EA580C', // orange
  '#0D9488', // teal
  '#DB2777', // pink
  '#16A34A', // green
  '#DC2626', // red
  '#0284C7', // sky
  '#4F46E5', // indigo
  '#65A30D', // lime
  '#D97706', // amber
  '#9333EA', // violet
  '#475569', // slate
  '#78350F', // brown
];

const HARMONIES: HarmonyId[] = ['mono', 'analogous', 'complement', 'triad'];
const SCHEMES: SchemeId[] = ['light', 'soft', 'dark'];

describe('Spec 4 colour system', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    useDesignStore.getState().clearAll();
  });

  it('passes all D.9 contrast checks for 20 main colours x 12 combinations', () => {
    for (const main of TEST_COLOURS) {
      for (const harmony of HARMONIES) {
        for (const scheme of SCHEMES) {
          const palette = derivePalette({ main, harmony, scheme });
          const failures = checkDerivedContrast(palette);
          expect(
            failures,
            `Failed for main=${main}, harmony=${harmony}, scheme=${scheme}: ${JSON.stringify(failures)}`,
          ).toEqual([]);
        }
      }
    }
  });

  it('is deterministic for identical inputs', () => {
    const a = derivePalette({
      main: '#EA580C',
      harmony: 'triad',
      scheme: 'soft',
    });
    const b = derivePalette({
      main: '#EA580C',
      harmony: 'triad',
      scheme: 'soft',
    });
    expect(a).toEqual(b);
  });

  it('updates derived tokens and CSS vars when changing main colour from orange to purple', () => {
    const doc = seedFromAnswers(null, []);
    useDesignStore.setState({ doc, history: [], future: [] });

    useDesignStore.getState().applyMainColour('#EA580C');
    const orangeDoc = useDesignStore.getState().doc!;
    const orangeVars = tokensToCssVars(orangeDoc.tokens, orangeDoc.colorSystem);

    useDesignStore.getState().applyMainColour('#7C3AED');
    const purpleDoc = useDesignStore.getState().doc!;
    const purpleVars = tokensToCssVars(purpleDoc.tokens, purpleDoc.colorSystem);

    expect(purpleVars['--d-primary']).toBe('#7C3AED');
    expect(purpleVars['--d-primary']).not.toBe(orangeVars['--d-primary']);
    expect(purpleVars['--d-hero-from']).not.toBe(orangeVars['--d-hero-from']);
    expect(purpleVars['--d-accent']).not.toBe(orangeVars['--d-accent']);
    expect(purpleVars['--d-focus']).not.toBe(orangeVars['--d-focus']);
  });

  it('migrates v1 DesignDoc to v2 with colorSystem', () => {
    const v2 = seedFromAnswers(null, []);
    const v1: Record<string, unknown> = { ...v2, v: 1 };
    delete v1.colorSystem;
    delete v1.plan;

    const parsed = parseDesignDoc(v1);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.doc.v).toBe(2);
      expect(parsed.doc.colorSystem).toBeDefined();
      expect(parsed.doc.colorSystem?.look).toBe('cleanMinimal');
      expect(parsed.doc.tokens.colors.primary).toBe(v2.tokens.colors.primary);
    }
  });

  it('contains zero hard-coded hex colours in components/studio/blocks/*.tsx', () => {
    const blocksDir = path.resolve(process.cwd(), 'components/studio/blocks');
    const files = fs
      .readdirSync(blocksDir)
      .filter((f) => f.endsWith('.tsx'));
    const hexRegex = /#[0-9A-Fa-f]{3,8}\b/g;

    for (const file of files) {
      const src = fs.readFileSync(path.join(blocksDir, file), 'utf8');
      const matches = src.match(hexRegex);
      expect(matches, `Found hard-coded hex in ${file}: ${matches}`).toBeNull();
    }
  });

  it('auto-dismisses toast after 8s and clears on Undo', async () => {
    vi.useFakeTimers();

    const { default: StudioClient } = await import(
      '@/components/studio/StudioClient'
    );
    const doc = seedFromAnswers(null, []);
    useDesignStore.setState({ doc, history: [], future: [] });

    render(React.createElement(StudioClient));

    // Make an edit so Undo is enabled in history
    await act(async () => {
      useDesignStore.getState().applyMainColour('#EA580C');
    });

    // Switch to Step 3 (Check & Save) where Save & Stamp Design is shown
    const step3Btn = screen.getByRole('button', { name: /3\.\s*check & save/i });
    await act(async () => {
      fireEvent.click(step3Btn);
    });

    // Trigger Save design to show action toast (8s auto-dismiss)
    const saveBtn = screen.getAllByRole('button', { name: /save & stamp design/i })[0];
    await act(async () => {
      fireEvent.click(saveBtn);
    });

    const activeToasts = () =>
      screen.queryAllByRole('status').filter((el) => !el.hasAttribute('inert'));

    expect(activeToasts()).toHaveLength(1);

    // Still present at 5.5s
    await act(async () => {
      vi.advanceTimersByTime(5500);
    });
    expect(activeToasts()).toHaveLength(1);

    // Auto-dismissed at 6s
    await act(async () => {
      vi.advanceTimersByTime(600);
    });
    expect(activeToasts()).toHaveLength(0);

    // Trigger Save again, then Undo clears the toast immediately
    await act(async () => {
      fireEvent.click(saveBtn);
    });
    expect(activeToasts()).toHaveLength(1);

    const undoBtn = screen.getByRole('button', { name: /undo/i });
    await act(async () => {
      fireEvent.click(undoBtn);
    });
    expect(activeToasts()).toHaveLength(0);
  });
});
