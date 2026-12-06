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

  it('fits oversized regions and clamps maximum zoom to 4x', () => {
    expect(cameraTransform(
      { x: 0, y: 0, width: 360, height: 320 },
      { x: 0, y: 0, width: 600, height: 200 },
    ).scale).toBeCloseTo(0.528);
    expect(cameraTransform(
      { x: 0, y: 0, width: 1440, height: 900 },
      { x: 0, y: 0, width: 100, height: 80 },
    ).scale).toBe(4);
  });

  it.each([
    [{ x: 0, y: 0, width: 240, height: 300 }, { x: 20, y: 100, width: 360, height: 650 }],
    [{ x: 0, y: 0, width: 600, height: 240 }, { x: 10, y: 40, width: 160, height: 400 }],
  ])('keeps the zoom target inside both viewport axes', (viewport, region) => {
    const zoom = cameraTransform(viewport, region);
    expect(zoom.scale * region.width).toBeLessThanOrEqual(viewport.width);
    expect(zoom.scale * region.height).toBeLessThanOrEqual(viewport.height);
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
