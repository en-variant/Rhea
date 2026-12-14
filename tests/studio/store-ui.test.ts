import { beforeEach, describe, expect, it } from 'vitest';
import type { Answer } from '@/lib/schemas';
import { useDesignStore } from '@/lib/studio/store';

function ans(topicId: string, choice: Answer['choice']): Answer {
  return {
    itemId: `item_${topicId}`,
    topicId,
    choice,
    value: 'Selected',
    status: 'confirmed',
    at: '2026-12-12T00:00:00.000Z',
  };
}

describe('Studio store UI slice and guided actions', () => {
  beforeEach(() => {
    useDesignStore.getState().clearAll();
  });

  it('step and UI changes never mutate DesignDoc or add history entries', () => {
    const store = useDesignStore.getState();
    store.ensureSeeded(null, [ans('pages', 'B')]);
    const docRef = useDesignStore.getState().doc;

    store.setStep(2);
    store.setTrying(true);
    store.setPickerOpen(true);
    store.setAdvancedOpen(true);

    expect(useDesignStore.getState().doc).toBe(docRef);
    expect(useDesignStore.getState().history).toHaveLength(0);
  });

  it('applyToAllPages updates every page header in one undo step and undo restores exact ref', () => {
    const store = useDesignStore.getState();
    store.ensureSeeded(null, [ans('pages', 'B')]);
    const beforeDoc = useDesignStore.getState().doc!;
    expect(beforeDoc.pages).toHaveLength(5);

    const res = store.applyToAllPages('header', {
      variant: 'centered',
      props: { siteName: 'Acme Co' },
    });
    expect(res.ok).toBe(true);
    expect(useDesignStore.getState().history).toHaveLength(1);

    const afterDoc = useDesignStore.getState().doc!;
    for (const page of afterDoc.pages) {
      const header = page.blocks.find((b) => b.type === 'header');
      expect(header?.variant).toBe('centered');
      expect(header?.type === 'header' && header.props.siteName).toBe('Acme Co');
    }

    expect(useDesignStore.getState().undo()).toBe(true);
    expect(useDesignStore.getState().doc).toBe(beforeDoc);
  });

  it('guided token actions set touched flags and produce one history entry each', () => {
    const store = useDesignStore.getState();
    store.ensureSeeded(null, [ans('pages', 'A')]);

    store.applyMainColour('#1F4D3A');
    expect(useDesignStore.getState().doc!.touched.colors).toBe(true);
    expect(useDesignStore.getState().history).toHaveLength(1);

    store.applyFontPair('elegant');
    expect(useDesignStore.getState().doc!.touched.typography).toBe(true);
    expect(useDesignStore.getState().history).toHaveLength(2);

    store.applyTextSize('large');
    expect(useDesignStore.getState().doc!.tokens.typography.baseSize).toBe(18);
    expect(useDesignStore.getState().history).toHaveLength(3);

    store.applyCorners('pill');
    expect(useDesignStore.getState().doc!.touched.shape).toBe(true);
    expect(useDesignStore.getState().doc!.tokens.shape.radius).toBe(999);
    expect(useDesignStore.getState().history).toHaveLength(4);

    store.applyBlend('ocean');
    expect(useDesignStore.getState().doc!.touched.gradient).toBe(true);
    expect(useDesignStore.getState().doc!.tokens.gradient.enabled).toBe(true);
    expect(useDesignStore.getState().history).toHaveLength(5);
  });

  it('applies custom blend stops to the hero and primary button within the schema limit', () => {
    const store = useDesignStore.getState();
    store.ensureSeeded(null, [ans('pages', 'A')]);
    store.applyBlend('sunset');
    const presetStops = useDesignStore.getState().doc!.tokens.gradient.stops;

    const result = useDesignStore.getState().applyCustomBlend([
      { color: presetStops[0].color, pos: 0 },
      { color: '#14B8A6', pos: 50 },
      { color: presetStops[1].color, pos: 100 },
    ]);

    expect(result.ok).toBe(true);
    const gradient = useDesignStore.getState().doc!.tokens.gradient;
    expect(gradient.enabled).toBe(true);
    expect(gradient.stops).toHaveLength(3);
    expect(gradient.stops[1]).toEqual({ color: '#14B8A6', pos: 50 });
    expect(gradient.usedOn).toEqual(['hero', 'primaryButton']);

    const beforeInvalidUpdate = useDesignStore.getState().doc;
    const invalidResult = useDesignStore.getState().applyCustomBlend([
      { color: '#111111', pos: 0 },
      { color: '#222222', pos: 25 },
      { color: '#333333', pos: 50 },
      { color: '#444444', pos: 100 },
    ]);
    expect(invalidResult).toEqual({
      ok: false,
      reason: 'Invalid custom colour blend.',
    });
    expect(useDesignStore.getState().doc).toBe(beforeInvalidUpdate);
  });
});
