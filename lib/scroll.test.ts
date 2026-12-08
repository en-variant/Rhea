import { describe, expect, it } from 'vitest';
import { clamp, easeInOutCubic, seg } from './scroll';

describe('scroll helpers', () => {
  it('clamps values to the requested range', () => {
    expect(clamp(-1, 0, 1)).toBe(0);
    expect(clamp(0.4, 0, 1)).toBe(0.4);
    expect(clamp(2, 0, 1)).toBe(1);
  });

  it('normalizes a progress segment and rejects an invalid range', () => {
    expect(seg(0.1, 0.2, 0.8)).toBe(0);
    expect(seg(0.5, 0.2, 0.8)).toBeCloseTo(0.5);
    expect(seg(0.9, 0.2, 0.8)).toBe(1);
    expect(() => seg(0.5, 0.8, 0.2)).toThrow(RangeError);
  });

  it('eases progress symmetrically and clamps its endpoints', () => {
    expect(easeInOutCubic(-1)).toBe(0);
    expect(easeInOutCubic(0.5)).toBe(0.5);
    expect(easeInOutCubic(1)).toBe(1);
    expect(easeInOutCubic(2)).toBe(1);
  });
});
