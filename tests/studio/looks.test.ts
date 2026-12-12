import { describe, expect, it } from 'vitest';
import { contrast, onColor } from '@/lib/studio/contrast';
import { STUDIO_LOOKS } from '@/lib/studio/looks';
import { TokensSchema } from '@/lib/studio/schema';

describe('Studio looks', () => {
  it('validates every look against TokensSchema', () => {
    expect(STUDIO_LOOKS).toHaveLength(4);
    for (const look of STUDIO_LOOKS) {
      const parsed = TokensSchema.safeParse(look.tokens);
      expect(parsed.success).toBe(true);
    }
  });

  it('ensures every look passes Spec 1 section 5.2 contrast checks', () => {
    for (const look of STUDIO_LOOKS) {
      const { text, background, surface, primary } = look.tokens.colors;
      const onPrimary = onColor(primary);
      expect(contrast(text, background)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(text, surface)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(onPrimary, primary)).toBeGreaterThanOrEqual(4.5);
    }
  });
});
