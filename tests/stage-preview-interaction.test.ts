import { beforeEach, describe, expect, it } from 'vitest';
import { useRheaStore } from '@/lib/store';
import { selectedPreviewIds } from '@/lib/preview/selection';

const store = useRheaStore.getState;
beforeEach(() => {
  useRheaStore.setState({
    stage: { activeTopicId: 'pages', mode: 'idle', hoverOptionId: null, pinned: [null, null], seenZoom: false },
    ui: { stageWidthPercent: 45, stageOpen: false, stageDismissed: false, sessionTopicIds: ['pages'], deferredTopicIds: [] },
    answers: [],
  });
});

describe('passive Decide preview interaction', () => {
  it('opens on initial hover, retains the option and switches only when another is explored', () => {
    expect(store().previewDecideOption('B')).toBe(true);
    expect(store().ui.stageOpen).toBe(true);
    expect(store().stage.hoverOptionId).toBe('B');
    expect(selectedPreviewIds(store().stage)).toEqual(['B']);
    store().finishZoom();
    expect(store().stage.hoverOptionId).toBe('B');
    store().previewDecideOption('A');
    expect(store().stage.hoverOptionId).toBe('A');
    expect(selectedPreviewIds(store().stage)).toEqual(['A']);
    expect(store().answers).toEqual([]);
  });

  it('does not reopen after dismissal, even for a different option or topic', () => {
    store().previewDecideOption('A');
    store().closeDecideStage();
    expect(store().previewDecideOption('B')).toBe(false);
    expect(store().ui.stageOpen).toBe(false);
    expect(store().stage.hoverOptionId).toBe('A');
    store().openTopic('menu');
    expect(store().previewDecideOption('B')).toBe(false);
    expect(store().ui.stageOpen).toBe(false);
    expect(store().stage.hoverOptionId).toBeNull();
  });

  it('allows explicit reopening and subsequent hover without changing answers', () => {
    store().previewDecideOption('A');
    store().closeDecideStage();
    store().openDecideStage();
    expect(store().previewDecideOption('B')).toBe(true);
    expect(store().stage.hoverOptionId).toBe('B');
    expect(store().answers).toEqual([]);
    store().closeDecideStage();
    expect(store().previewDecideOption('A')).toBe(false);
  });

  it('locks A against accidental hover and focus, then replaces the lock on click B', () => {
    store().previewDecideOption('A');
    store().toggleDecideOptionLock('A');
    expect(store().previewDecideOption('B')).toBe(false);
    expect(selectedPreviewIds(store().stage)).toEqual(['A']);
    store().finishZoom();
    expect(selectedPreviewIds(store().stage)).toEqual(['A']);
    store().toggleDecideOptionLock('B');
    expect(store().stage).toMatchObject({ pinned: ['B', null], mode: 'explaining', hoverOptionId: null });
    expect(store().previewDecideOption('A')).toBe(false);
    expect(selectedPreviewIds(store().stage)).toEqual(['B']);
    const locked = store().stage;
    store().lockDecideOption('B');
    expect(store().stage).toBe(locked);
    expect(store().answers).toEqual([]);
  });

  it.each(['A', 'B'] as const)('clicking %s again unlocks and restores hover, then can lock again', (optionId) => {
    const other = optionId === 'A' ? 'B' : 'A';
    store().previewDecideOption(optionId);
    store().toggleDecideOptionLock(optionId);
    expect(store().previewDecideOption(other)).toBe(false);
    store().toggleDecideOptionLock(optionId);
    expect(store().ui.stageOpen).toBe(true);
    expect(store().stage).toMatchObject({ pinned: [null, null], hoverOptionId: optionId, mode: 'previewing' });
    expect(selectedPreviewIds(store().stage)).toEqual([optionId]);
    expect(store().previewDecideOption(other)).toBe(true);
    expect(selectedPreviewIds(store().stage)).toEqual([other]);
    store().toggleDecideOptionLock(other);
    expect(store().previewDecideOption(optionId)).toBe(false);
    expect(selectedPreviewIds(store().stage)).toEqual([other]);
    expect(store().answers).toEqual([]);
  });

  it('releases a single lock on close, but only an explicit action reopens it', () => {
    store().lockDecideOption('A');
    store().closeDecideStage();
    expect(store().stage.pinned).toEqual([null, null]);
    expect(store().previewDecideOption('B')).toBe(false);
    expect(selectedPreviewIds(store().stage)).toEqual(['A']);
    store().openDecideStage();
    expect(store().previewDecideOption('B')).toBe(true);
    expect(selectedPreviewIds(store().stage)).toEqual(['B']);
    store().lockDecideOption('B');
    store().openTopic('menu');
    expect(store().stage.pinned).toEqual([null, null]);
    expect(store().previewDecideOption('A')).toBe(true);
    expect(selectedPreviewIds(store().stage)).toEqual(['A']);
  });

  it('compares only on the separate compare action and exits comparison on card click', () => {
    store().lockDecideOption('A');
    store().lockDecideOption('B');
    expect(selectedPreviewIds(store().stage)).toEqual(['B']);
    store().compareDecideOptions('A', 'B');
    expect(store().previewDecideOption('C')).toBe(false);
    expect(store().stage.mode).toBe('comparing');
    expect(selectedPreviewIds(store().stage)).toEqual(['A', 'B']);
    store().toggleDecideOptionLock('A');
    expect(selectedPreviewIds(store().stage)).toEqual(['A']);
    expect(store().answers).toEqual([]);
  });
});
