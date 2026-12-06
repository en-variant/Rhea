// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { useRheaStore } from '@/lib/store';

const initialStage = { activeTopicId: null, mode: 'idle' as const, hoverOptionId: null, pinned: [null, null] as [null, null], seenZoom: false };

beforeEach(() => useRheaStore.setState({ stage: initialStage }));

describe('option stage store', () => {
  it('replaces the oldest pin when a third option is pinned', () => {
    useRheaStore.getState().openTopic('menu');
    useRheaStore.getState().pinOption('A');
    useRheaStore.getState().pinOption('B');
    useRheaStore.getState().pinOption('C');
    expect(useRheaStore.getState().stage.pinned).toEqual(['B', 'C']);
    expect(useRheaStore.getState().stage.mode).toBe('comparing');
  });

  it('keeps compare mode if a delayed zoom completion arrives after two pins', () => {
    useRheaStore.getState().openTopic('menu');
    useRheaStore.getState().pinOption('A');
    useRheaStore.getState().pinOption('B');
    useRheaStore.getState().finishZoom();
    expect(useRheaStore.getState().stage.pinned).toEqual(['A', 'B']);
    expect(useRheaStore.getState().stage.mode).toBe('comparing');
  });

  it('does not let hover change pinned options', () => {
    useRheaStore.getState().openTopic('menu');
    useRheaStore.getState().pinOption('A');
    useRheaStore.getState().hoverOption('B');
    expect(useRheaStore.getState().stage.pinned).toEqual(['A', null]);
    useRheaStore.getState().hoverOption(null);
    expect(useRheaStore.getState().stage.pinned).toEqual(['A', null]);
  });

  it('remembers the first zoom only for the current session', () => {
    useRheaStore.getState().openTopic('menu');
    useRheaStore.getState().skipZoom();
    useRheaStore.getState().clear();
    useRheaStore.getState().openTopic('form');
    expect(useRheaStore.getState().stage.seenZoom).toBe(true);
    expect(useRheaStore.getState().stage.mode).toBe('zooming');
  });
});
