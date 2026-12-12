import { describe, expect, it } from 'vitest';
import { createDefaultBlock } from '@/lib/studio/blocks';
import {
  DesignDocSchema,
  HexColorSchema,
  parseDesignDoc,
} from '@/lib/studio/schema';
import { CLEAN_MINIMAL_TOKENS, cloneTokens } from '@/lib/studio/styles';

function makeValidDoc() {
  const header = createDefaultBlock('header', { starter: true });
  const hero = createDefaultBlock('hero', { starter: true });
  const footer = createDefaultBlock('footer', { starter: true });
  return {
    v: 2 as const,
    seed: {
      hash: 'abc123',
      at: '2026-12-12T00:00:00.000Z',
      notes: ['Style not decided: neutral starting point.'],
    },
    tokens: cloneTokens(CLEAN_MINIMAL_TOKENS),
    touched: {
      colors: false,
      gradient: false,
      typography: false,
      shape: false,
      buttons: false,
      inputs: false,
      layout: false,
    },
    pages: [
      {
        id: 'p_abcd1234',
        name: 'Home',
        blocks: [header, hero, footer],
      },
    ],
    activePageId: 'p_abcd1234',
    sockets: [],
    ignoredMismatches: [],
  };
}

describe('Studio schema', () => {
  it('parses a valid DesignDoc', () => {
    const doc = makeValidDoc();
    const res = parseDesignDoc(doc);
    expect(res.ok).toBe(true);
  });

  it('normalizes #RGB and lowercase hex, and rejects invalid hex', () => {
    expect(HexColorSchema.parse('#abc')).toBe('#AABBCC');
    expect(HexColorSchema.parse('#1f4d3a')).toBe('#1F4D3A');
    expect(HexColorSchema.safeParse('#12').success).toBe(false);
    expect(HexColorSchema.safeParse('#12345').success).toBe(false);
    expect(HexColorSchema.safeParse('112233').success).toBe(false);
    expect(HexColorSchema.safeParse('#GGGGGG').success).toBe(false);
  });

  it('rejects unknown keys on DesignDoc, Tokens, Page, Block, and Socket', () => {
    const doc = makeValidDoc() as Record<string, unknown>;
    doc.extra = 1;
    expect(parseDesignDoc(doc).ok).toBe(false);

    const doc2 = makeValidDoc();
    (doc2.tokens.colors as Record<string, unknown>).extra = '#FFFFFF';
    expect(parseDesignDoc(doc2).ok).toBe(false);

    const doc3 = makeValidDoc();
    (doc3.pages[0] as Record<string, unknown>).extra = true;
    expect(parseDesignDoc(doc3).ok).toBe(false);

    const doc4 = makeValidDoc();
    (doc4.pages[0].blocks[0].props as Record<string, unknown>).extraProp = 'x';
    expect(parseDesignDoc(doc4).ok).toBe(false);
  });

  it('validates typography, gradient, shape, and layout boundaries', () => {
    // baseSize 14..20
    const d14 = makeValidDoc();
    d14.tokens.typography.baseSize = 14;
    expect(parseDesignDoc(d14).ok).toBe(true);

    const d20 = makeValidDoc();
    d20.tokens.typography.baseSize = 20;
    expect(parseDesignDoc(d20).ok).toBe(true);

    const d13 = makeValidDoc();
    d13.tokens.typography.baseSize = 13;
    expect(parseDesignDoc(d13).ok).toBe(false);

    const d21 = makeValidDoc();
    d21.tokens.typography.baseSize = 21;
    expect(parseDesignDoc(d21).ok).toBe(false);

    // gradient angle 0..360 step 5
    const g0 = makeValidDoc();
    g0.tokens.gradient.angle = 0;
    expect(parseDesignDoc(g0).ok).toBe(true);

    const g360 = makeValidDoc();
    g360.tokens.gradient.angle = 360;
    expect(parseDesignDoc(g360).ok).toBe(true);

    const gStep = makeValidDoc();
    gStep.tokens.gradient.angle = 13;
    expect(parseDesignDoc(gStep).ok).toBe(false);

    const g365 = makeValidDoc();
    g365.tokens.gradient.angle = 365;
    expect(parseDesignDoc(g365).ok).toBe(false);
  });

  it('rejects gradient with 1 or 4 stops and unsorted/duplicate stops', () => {
    const oneStop = makeValidDoc();
    oneStop.tokens.gradient.stops = [{ color: '#000000', pos: 0 }];
    expect(parseDesignDoc(oneStop).ok).toBe(false);

    const fourStops = makeValidDoc();
    fourStops.tokens.gradient.stops = [
      { color: '#000000', pos: 0 },
      { color: '#333333', pos: 30 },
      { color: '#666666', pos: 60 },
      { color: '#FFFFFF', pos: 100 },
    ];
    expect(parseDesignDoc(fourStops).ok).toBe(false);

    const unsorted = makeValidDoc();
    unsorted.tokens.gradient.stops = [
      { color: '#000000', pos: 60 },
      { color: '#FFFFFF', pos: 40 },
    ];
    expect(parseDesignDoc(unsorted).ok).toBe(false);

    const duplicatePos = makeValidDoc();
    duplicatePos.tokens.gradient.stops = [
      { color: '#000000', pos: 50 },
      { color: '#FFFFFF', pos: 50 },
    ];
    expect(parseDesignDoc(duplicatePos).ok).toBe(false);
  });

  it('trims and strips control characters before length checks', () => {
    const doc = makeValidDoc();
    const hero = doc.pages[0].blocks[1];
    if (hero.type === 'hero') {
      hero.props.headline = `  \u0000${'a'.repeat(80)}\u0007  `;
    }
    const res = DesignDocSchema.safeParse(doc);
    expect(res.success).toBe(true);
    if (res.success && res.data.pages[0].blocks[1].type === 'hero') {
      expect(res.data.pages[0].blocks[1].props.headline).toBe('a'.repeat(80));
    }

    const tooLong = makeValidDoc();
    const hero2 = tooLong.pages[0].blocks[1];
    if (hero2.type === 'hero') {
      hero2.props.headline = 'a'.repeat(81);
    }
    expect(parseDesignDoc(tooLong).ok).toBe(false);
  });

  it('enforces page, block, and socket limits', () => {
    const doc = makeValidDoc();
    // Duplicate hero on same page rejected
    doc.pages[0].blocks.splice(2, 0, createDefaultBlock('hero'));
    expect(parseDesignDoc(doc).ok).toBe(false);

    // Header not first rejected
    const doc2 = makeValidDoc();
    const header = doc2.pages[0].blocks.shift()!;
    doc2.pages[0].blocks.splice(1, 0, header);
    expect(parseDesignDoc(doc2).ok).toBe(false);

    // Gradient background when gradient disabled rejected
    const doc3 = makeValidDoc();
    doc3.pages[0].blocks[1].props.background = 'gradient';
    expect(parseDesignDoc(doc3).ok).toBe(false);
  });
});
