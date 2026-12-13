// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createDefaultBlock } from '@/lib/studio/blocks';
import {
  generatePalette,
  hexToHsl,
  hslToHex,
  type ColourHarmony,
  type ColourScheme,
} from '@/lib/studio/colour';
import { contrast, onColor } from '@/lib/studio/contrast';
import { PALETTES } from '@/lib/studio/palettes';
import { parseDesignDoc } from '@/lib/studio/schema';
import { seedFromAnswers } from '@/lib/studio/seed';
import { useDesignStore } from '@/lib/studio/store';
import { CLEAN_MINIMAL_TOKENS } from '@/lib/studio/styles';

function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('Spec 4 Colour Engine, Schema v2 & Store Linking', () => {
  afterEach(() => {
    useDesignStore.getState().clearAll();
    vi.restoreAllMocks();
  });

  it('onColor returns #FFFFFF or #000000 and passes mid-tone worst case >= 4.5 (Spec 4 0.1)', () => {
    expect(onColor('#808080')).toBe('#000000');
    expect(contrast(onColor('#808080'), '#808080')).toBeGreaterThanOrEqual(4.5);
    expect(onColor('#111111')).toBe('#FFFFFF');
    expect(onColor('#FFFFFF')).toBe('#000000');
  });

  it('hexToHsl and hslToHex round-trip cleanly and emit uppercase #RRGGBB', () => {
    const hsl = hexToHsl('#1F4D3A');
    const hex = hslToHex(hsl.h, hsl.s, hsl.l);
    expect(hex).toMatch(/^#[0-9A-F]{6}$/);
    expect(hexToHsl(hex).h).toBeCloseTo(hsl.h, 0);
  });

  it('200 seeded random primaries pass all contrast checks across all harmonies and schemes', () => {
    const rand = mulberry32(20261213);
    const harmonies: ColourHarmony[] = ['calm', 'lively', 'balanced'];
    const schemes: ColourScheme[] = ['light', 'dark'];

    for (let i = 0; i < 200; i++) {
      const r = Math.floor(rand() * 256)
        .toString(16)
        .padStart(2, '0');
      const g = Math.floor(rand() * 256)
        .toString(16)
        .padStart(2, '0');
      const b = Math.floor(rand() * 256)
        .toString(16)
        .padStart(2, '0');
      const primary = `#${r}${g}${b}`.toUpperCase();

      for (const harmony of harmonies) {
        for (const scheme of schemes) {
          const { colors, gradientStops } = generatePalette(
            primary,
            harmony,
            scheme,
          );
          expect(colors.primary).toBe(primary);
          expect(contrast(colors.text, colors.background)).toBeGreaterThanOrEqual(7);
          expect(contrast(colors.muted, colors.background)).toBeGreaterThanOrEqual(4.5);
          expect(contrast(colors.muted, colors.surface)).toBeGreaterThanOrEqual(4.5);
          expect(contrast(onColor(colors.primary), colors.primary)).toBeGreaterThanOrEqual(4.5);
          expect(gradientStops).toHaveLength(2);
          expect(gradientStops[0].color).toBe(primary);
          expect(gradientStops[1].color).toMatch(/^#[0-9A-F]{6}$/);
        }
      }
    }
  });

  it('all 12 palettes including Coffee, Garden, Citrus, and Slate pass contrast checks (Spec 4 D.8)', () => {
    expect(PALETTES.length).toBeGreaterThanOrEqual(12);
    for (const p of PALETTES) {
      expect(contrast(p.colors.text, p.colors.background)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(p.colors.text, p.colors.surface)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(onColor(p.colors.primary), p.colors.primary)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('migrates a v1 DesignDoc fixture cleanly to v2 with tokens.harmony, scheme, manual, and link (Spec 4 0.5)', () => {
    const base = seedFromAnswers(null, []);
    const { colorSystem: _cs, plan: _p, photos: _ph, ...rest } = base;
    void _cs;
    void _p;
    void _ph;
    const v1Fixture = {
      ...rest,
      v: 1 as const,
      tokens: CLEAN_MINIMAL_TOKENS,
      pages: [
        {
          id: 'p_12345678',
          name: 'Home',
          blocks: [
            createDefaultBlock('header', { starter: true }),
            createDefaultBlock('footer', { starter: true }),
          ],
        },
      ],
      activePageId: 'p_12345678',
      sockets: [],
    };
    const parsed = parseDesignDoc(v1Fixture);
    expect(parsed).toEqual(expect.objectContaining({ ok: true }));
    if (!parsed.ok) return;
    expect(parsed.doc.v).toBe(2);
    expect(parsed.doc.tokens.harmony).toBe('calm');
    expect(parsed.doc.tokens.scheme).toBe('light');
    expect(parsed.doc.tokens.manual).toEqual([]);
    expect(parsed.doc.tokens.link).toEqual({ gradient: true });
    expect(parsed.doc.plan).toBeNull();
    expect(parsed.doc.photos).toEqual([]);
  });

  it('applyMainColour updates non-manual roles and Bold gradient stops, preserves manual roles, and undo restores references', () => {
    const seeded = seedFromAnswers(null, []);
    useDesignStore.setState({ doc: seeded });
    const store = useDesignStore.getState();

    store.applyLook('boldExpressive');
    const afterBold = useDesignStore.getState().doc!;
    const beforeStops = afterBold.tokens.gradient.stops.map((s) => s.color);

    // Manually override secondary via setTokenGroup
    store.setTokenGroup('colors', {
      ...afterBold.tokens.colors,
      secondary: '#123456',
    });
    const afterManual = useDesignStore.getState().doc!;
    expect(afterManual.tokens.manual).toContain('secondary');

    // Change main colour
    store.applyMainColour('#0B5FA5');
    const afterMain = useDesignStore.getState().doc!;
    expect(afterMain.tokens.colors.primary).toBe('#0B5FA5');
    expect(afterMain.tokens.colors.secondary).toBe('#123456');
    expect(afterMain.tokens.gradient.stops[0].color).toBe('#0B5FA5');
    expect(afterMain.tokens.gradient.stops[1].color).not.toBe(beforeStops[1]);

    // Undo restores exact previous reference
    expect(useDesignStore.getState().undo()).toBe(true);
    expect(useDesignStore.getState().doc).toBe(afterManual);
  });
});
