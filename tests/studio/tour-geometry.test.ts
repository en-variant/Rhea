// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { placeCard, visibleBox } from '@/components/studio/tour/geometry';

describe('tour geometry', () => {
  it('placeCard never overlaps the spot when a free side exists', () => {
    const result = placeCard(
      { x: 100, y: 100, w: 200, h: 150 },
      { w: 320, h: 290 },
      { w: 1280, h: 800 },
      [],
    );
    const card = { x: result.x, y: result.y, w: 320, h: 290 };
    const spot = { x: 100, y: 100, w: 200, h: 150 };
    const overlaps =
      card.x < spot.x + spot.w &&
      card.x + card.w > spot.x &&
      card.y < spot.y + spot.h &&
      card.y + card.h > spot.y;
    expect(overlaps).toBe(false);
  });

  it('placeCard docks when every side is blocked', () => {
    const spot = { x: 480, y: 255, w: 320, h: 290 };
    const avoid = [
      { x: 0, y: 0, w: 1280, h: 800 },
    ];
    const result = placeCard(spot, { w: 320, h: 290 }, { w: 1280, h: 800 }, avoid);
    expect(result.side).toBe('dock');
  });

  it('visibleBox returns null for fully hidden and clamps partly hidden elements', () => {
    const clips: HTMLElement[] = [];
    const fullyHidden = document.createElement('div');
    vi.spyOn(fullyHidden, 'getBoundingClientRect').mockReturnValue({
      left: 1300, right: 1400, top: 100, bottom: 200,
      width: 100, height: 100, x: 1300, y: 100, toJSON: () => {},
    });
    expect(visibleBox(fullyHidden, clips)).toBeNull();

    const partial = document.createElement('div');
    vi.spyOn(partial, 'getBoundingClientRect').mockReturnValue({
      left: -40, right: 200, top: 100, bottom: 300,
      width: 240, height: 200, x: -40, y: 100, toJSON: () => {},
    });
    const box = visibleBox(partial, clips);
    expect(box).not.toBeNull();
    expect(box!.x).toBeGreaterThanOrEqual(4);
  });
});
