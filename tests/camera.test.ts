import { describe, expect, it } from 'vitest';
import { cameraTransform, overviewTransform } from '@/lib/preview/camera';

describe('preview camera math', () => {
  it.each([
    [{ x: 0, y: 0, width: 800, height: 500 }, { x: 100, y: 300, width: 180, height: 100 }],
    [{ x: 0, y: 0, width: 360, height: 320 }, { x: 20, y: 80, width: 240, height: 120 }],
    [{ x: 0, y: 0, width: 1440, height: 900 }, { x: 200, y: 440, width: 420, height: 150 }],
  ])('centres a region in its viewport', (viewport, region) => {
    const transform = cameraTransform(viewport, region);
    expect(transform.x + (region.x + region.width / 2) * transform.scale).toBeCloseTo(viewport.width / 2);
    expect(transform.y + (region.y + region.height / 2) * transform.scale).toBeCloseTo(viewport.height / 2);
  });

  it('clamps zoom between 1x and 4x', () => {
    expect(cameraTransform(
      { x: 0, y: 0, width: 360, height: 320 },
      { x: 0, y: 0, width: 600, height: 200 },
    ).scale).toBe(1);
    expect(cameraTransform(
      { x: 0, y: 0, width: 1440, height: 900 },
      { x: 0, y: 0, width: 100, height: 80 },
    ).scale).toBe(4);
  });

  it('fits the whole page within the viewport for the overview', () => {
    const transform = overviewTransform(
      { x: 0, y: 0, width: 360, height: 320 },
      { x: 0, y: 0, width: 360, height: 620 },
    );
    expect(transform.scale).toBeLessThan(1);
    expect(transform.x).toBeGreaterThanOrEqual(0);
    expect(transform.y).toBeGreaterThanOrEqual(0);
  });
});
