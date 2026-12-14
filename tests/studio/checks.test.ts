import { describe, expect, it } from 'vitest';
import { checkContrast, repairContrastColors } from '@/lib/studio/checks';
import { seedFromAnswers } from '@/lib/studio/seed';

describe('Studio contrast repair', () => {
  it('repairs each supported contrast pair without mutating the original colors', () => {
    const doc = seedFromAnswers(null, []);
    const colors = {
      ...doc.tokens.colors,
      primary: '#FFFFFF',
      accent: '#FFFFFF',
      background: '#FFFFFF',
      surface: '#FFFFFF',
      text: '#FFFFFF',
      muted: '#FFFFFF',
      border: '#FFFFFF',
    };
    const fixed = repairContrastColors(colors, [
      { pair: 'text on background', ratio: 1, required: 4.5 },
      { pair: 'text on surface', ratio: 1, required: 4.5 },
      { pair: 'onPrimary on primary', ratio: 1, required: 4.5 },
      { pair: 'onAccent on accent', ratio: 1, required: 4.5 },
      { pair: 'muted on background', ratio: 1, required: 4.5 },
      { pair: 'border on background', ratio: 1, required: 1.5 },
    ]);

    expect(colors.primary).toBe('#FFFFFF');
    expect(checkContrast({ ...doc, tokens: { ...doc.tokens, colors: fixed } })).toEqual([]);
  });
});
