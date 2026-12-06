// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import type { Answer } from '@/lib/schemas';
import { useRheaStore } from '@/lib/store';

afterEach(() => {
  useRheaStore.persist.clearStorage();
  localStorage.clear();
});

describe('stage state invariants', () => {
  it('previews, hovers, pins and zooms without changing confirmed answers', () => {
    const answer: Answer = { itemId: 'menu-item', topicId: 'menu', choice: 'A', value: 'A simple menu with 5 links.', status: 'confirmed', at: '2026-12-06T00:00:00Z' };
    useRheaStore.setState({ answers: [answer] });
    useRheaStore.getState().openTopic('menu');
    useRheaStore.getState().hoverOption('B');
    useRheaStore.getState().pinOption('A');
    useRheaStore.getState().finishZoom();
    useRheaStore.getState().hoverOption(null);
    expect(useRheaStore.getState().answers).toEqual([answer]);
  });

  it('does not persist active, hover, pinned or zoom state', () => {
    useRheaStore.getState().setPreviewOption('menu', 'A');
    useRheaStore.getState().openTopic('menu');
    useRheaStore.getState().hoverOption('B');
    const serialized = localStorage.getItem('rhea-workflow-v1');
    expect(serialized).not.toBeNull();
    const persisted = JSON.parse(serialized as string).state as Record<string, unknown>;
    expect(persisted).not.toHaveProperty('stage');
    expect(persisted).not.toHaveProperty('previewOption');
    expect(persisted).not.toHaveProperty('activeTopicId');
  });
});
