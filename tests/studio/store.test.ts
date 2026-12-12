import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Answer } from '@/lib/schemas';
import { MAX_HISTORY, useDesignStore } from '@/lib/studio/store';

function ans(
  topicId: string,
  choice: Answer['choice'],
  value = 'Selected',
): Answer {
  return {
    itemId: `item_${topicId}`,
    topicId,
    choice,
    value,
    status: 'confirmed',
    at: '2026-12-12T00:00:00.000Z',
  };
}

describe('Studio store', () => {
  beforeEach(() => {
    useDesignStore.getState().clearAll();
  });

  it('caps history at 50 entries and undo restores exact previous doc reference', () => {
    const store = useDesignStore.getState();
    store.ensureSeeded(null, [ans('pages', 'A')]);
    const pageId = useDesignStore.getState().doc!.pages[0].id;
    const heroId = useDesignStore.getState().doc!.pages[0].blocks[1].id;

    let docBeforeLast: ReturnType<typeof useDesignStore.getState>['doc'] = null;
    for (let i = 0; i < 60; i++) {
      docBeforeLast = useDesignStore.getState().doc;
      useDesignStore
        .getState()
        .updateBlockProps(pageId, heroId, { headline: `Headline ${i}` });
    }

    expect(useDesignStore.getState().history.length).toBe(MAX_HISTORY);
    const undone = useDesignStore.getState().undo();
    expect(undone).toBe(true);
    expect(useDesignStore.getState().doc).toBe(docBeforeLast);
  });

  it('coalesces repeated edits with the same key within 1000 ms', () => {
    const store = useDesignStore.getState();
    store.ensureSeeded(null, [ans('pages', 'A')]);
    const pageId = useDesignStore.getState().doc!.pages[0].id;
    const heroId = useDesignStore.getState().doc!.pages[0].blocks[1].id;

    store.updateBlockProps(pageId, heroId, { headline: 'Step 1' }, 'hero-headline');
    store.updateBlockProps(pageId, heroId, { headline: 'Step 2' }, 'hero-headline');
    store.updateBlockProps(pageId, heroId, { headline: 'Step 3' }, 'hero-headline');

    expect(useDesignStore.getState().history.length).toBe(1);
  });

  it('blocks adding when document size would exceed 200 KB', () => {
    const store = useDesignStore.getState();
    store.ensureSeeded(null, [ans('pages', 'A')]);
    const pageId = useDesignStore.getState().doc!.pages[0].id;

    const encodeSpy = vi
      .spyOn(TextEncoder.prototype, 'encode')
      .mockReturnValueOnce(new Uint8Array(200 * 1024 + 1));

    const res = store.addBlock(pageId, 'text');
    encodeSpy.mockRestore();

    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.reason).toBe('Design is too large to save. Remove a piece.');
    }
    expect(useDesignStore.getState().storageTooLarge).toBe(true);
  });

  it('applyNewSuggestions never removes or edits a client block or a touched group', () => {
    const store = useDesignStore.getState();
    store.ensureSeeded(null, [ans('pages', 'A'), ans('visual_style', 'A')]);

    const pageId = useDesignStore.getState().doc!.pages[0].id;
    const added = store.addBlock(pageId, 'text');
    expect(added.ok).toBe(true);
    if (!added.ok) return;

    store.updateBlockProps(pageId, added.data.id, { heading: 'Client Heading' });
    store.setTokenGroup('colors', {
      ...useDesignStore.getState().doc!.tokens.colors,
      primary: '#1F4D3A',
    });

    // Now answers change to Bold and expressive + unanswered blog (new socket)
    store.applyNewSuggestions(null, [
      ans('pages', 'A'),
      ans('visual_style', 'B'),
    ]);

    const updated = useDesignStore.getState().doc!;
    // Touched colors preserved
    expect(updated.tokens.colors.primary).toBe('#1F4D3A');
    expect(updated.touched.colors).toBe(true);
    // Untouched typography updated from style B
    expect(updated.tokens.typography.headingFont).toBe('montserrat');
    // Client block preserved
    const clientBlock = updated.pages[0].blocks.find((b) => b.id === added.data.id);
    expect(clientBlock).toBeDefined();
    expect(clientBlock?.type === 'text' && clientBlock.props.heading).toBe('Client Heading');
    // New socket added
    expect(updated.sockets.some((s) => s.topicId === 'blog')).toBe(true);
  });
});
