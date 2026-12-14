// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BlockRenderer } from '@/components/studio/blocks/BlockRenderer';
import type { BlockRenderContext } from '@/components/studio/blocks/types';
import { ExportMenu } from '@/components/studio/ExportMenu';
import { LoadingProvider } from '@/components/LoadingProvider';
import { createDefaultBlock } from '@/lib/studio/blocks';
import { tokensToCssVars } from '@/lib/studio/cssVars';
import { generateDesignJson, generateTokensCss } from '@/lib/studio/export';
import { parseDesignDoc, type Block } from '@/lib/studio/schema';
import { seedFromAnswers } from '@/lib/studio/seed';
import { useDesignStore } from '@/lib/studio/store';

vi.mock('html-to-image', () => ({
  toPng: vi.fn(async () => 'data:image/png;base64,AAAA'),
}));

afterEach(() => {
  cleanup();
});

const ctx: BlockRenderContext = {
  pageNames: ['Home'],
  activePageName: 'Home',
  preview: false,
};

function withVariant<T extends Block['type']>(
  type: T,
  variant: Extract<Block, { type: T }>['variant'],
): Extract<Block, { type: T }> {
  const b = createDefaultBlock(type) as Extract<Block, { type: T }>;
  return { ...b, variant };
}

describe('Tier 2 Studio blocks and exports', () => {
  it('renders every Tier 2 block in every variant without throwing', () => {
    const cases: Block[] = [
      withVariant('registerForm', 'card'),
      withVariant('registerForm', 'split'),
      withVariant('newsletter', 'default'),
      withVariant('ctaBanner', 'default'),
      withVariant('gallery', 'grid3'),
      withVariant('gallery', 'grid4'),
      withVariant('blogList', 'cards'),
      withVariant('blogList', 'list'),
      withVariant('shopGrid', 'grid3'),
      withVariant('shopGrid', 'grid4'),
    ];

    for (const block of cases) {
      const { unmount } = render(<BlockRenderer block={block} context={ctx} />);
      unmount();
    }
  });

  it('enforces max counts and ranges for Tier 2 blocks', () => {
    const store = useDesignStore.getState();
    store.clearAll();
    store.ensureSeeded(null, []);
    const pageId = useDesignStore.getState().doc!.pages[0].id;

    // Max 6 gallery blocks per page
    for (let i = 0; i < 6; i++) {
      expect(store.addBlock(pageId, 'gallery').ok).toBe(true);
    }
    const seventh = store.addBlock(pageId, 'gallery');
    expect(seventh.ok).toBe(false);

    // Gallery count range 3..12 enforced
    const galleryId = useDesignStore
      .getState()
      .doc!.pages[0].blocks.find((b) => b.type === 'gallery')!.id;
    expect(store.updateBlockProps(pageId, galleryId, { count: 2 }).ok).toBe(false);
    expect(store.updateBlockProps(pageId, galleryId, { count: 13 }).ok).toBe(false);
    expect(store.updateBlockProps(pageId, galleryId, { count: 12 }).ok).toBe(true);
  });

  it('exports valid tokens.css with every --d- variable and valid design.json', () => {
    const doc = seedFromAnswers(null, []);
    const css = generateTokensCss(doc.tokens);
    expect(css).toContain(':root {');
    for (const key of Object.keys(tokensToCssVars(doc.tokens))) {
      expect(css).toContain(`${key}:`);
    }

    const json = generateDesignJson(doc);
    const parsed = parseDesignDoc(JSON.parse(json));
    expect(parsed.ok).toBe(true);
  });

  it('triggers Download picture via dynamic html-to-image import and stays responsive', async () => {
    const doc = seedFromAnswers(null, []);
    const canvasRoot = document.createElement('div');
    canvasRoot.setAttribute('data-testid', 'canvas-root');
    document.body.appendChild(canvasRoot);

    render(
      <div>
        <LoadingProvider>
          <ExportMenu doc={doc} answers={[]} onAnnounce={() => {}} />
        </LoadingProvider>
      </div>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Export' }));
    const picBtn = screen.getByRole('menuitem', { name: 'Download picture' });
    fireEvent.click(picBtn);

    await waitFor(() => {
      expect(screen.queryByRole('menu')).toBeNull();
    });

    // Re-open Export menu to confirm UI remains responsive
    fireEvent.click(screen.getByRole('button', { name: 'Export' }));
    expect(screen.getByRole('menuitem', { name: 'Download picture' })).toBeTruthy();
    canvasRoot.remove();
  });
});
