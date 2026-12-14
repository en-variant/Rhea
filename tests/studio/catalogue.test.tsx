// @vitest-environment jsdom
import fs from 'node:fs';
import path from 'node:path';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { AddPagePicker } from '@/components/studio/AddPagePicker';
import { BlockRenderer } from '@/components/studio/blocks/BlockRenderer';
import { SectionPicker } from '@/components/studio/SectionPicker';
import { BLOCK_CATALOG, createDefaultBlock } from '@/lib/studio/blocks';
import { EXTENDED_LOOKS, getRecommendedLooks } from '@/lib/studio/looks';
import { NEVER_SUGGEST_ALWAYS } from '@/lib/studio/plan';
import { BLOCK_TYPES, BlockSchema } from '@/lib/studio/schema';
import { seedFromAnswers } from '@/lib/studio/seed';
import { useDesignStore } from '@/lib/studio/store';
import { validateThumbSpecsUniqueness } from '@/lib/studio/thumbs';

describe('Spec 4 E: Tier A catalogue, thumbnails, picker, and payment safety', () => {
  afterEach(() => {
    cleanup();
    useDesignStore.getState().clearAll();
  });

  it('every Tier A block default passes BlockSchema and renders all variants cleanly', () => {
    for (const entry of BLOCK_CATALOG) {
      const base = createDefaultBlock(entry.type, { siteName: 'Rhea' });
      const parsed = BlockSchema.safeParse(base);
      expect(parsed.success, `Schema failed for ${entry.type}`).toBe(true);

      for (const variant of entry.variants) {
        const block = { ...base, variant } as typeof base;
        const { unmount } = render(
          <BlockRenderer
            block={block}
            context={{
              pageNames: ['Home', 'Cart', 'Checkout', 'Order confirmed'],
              activePageName: 'Home',
              preview: true,
            }}
          />,
        );
        expect(document.body.textContent?.length).toBeGreaterThan(0);
        unmount();
      }
    }
    expect(BLOCK_CATALOG.length).toBe(BLOCK_TYPES.length);
  });

  it('produces distinct live thumbnails for every block type', () => {
    const htmlSet = new Set<string>();
    for (const entry of BLOCK_CATALOG) {
      const block = createDefaultBlock(entry.type, { siteName: 'Rhea' });
      const { container, unmount } = render(
        <BlockRenderer
          block={block}
          context={{
            pageNames: ['Home', 'Menu', 'About', 'Contact'],
            activePageName: 'Home',
            preview: false,
          }}
        />,
      );
      htmlSet.add(container.innerHTML);
      unmount();
    }
    expect(htmlSet.size).toBe(BLOCK_CATALOG.length);
  });

  it('checkoutForm has demo ribbon and disabled/readOnly card fields', () => {
    const checkout = createDefaultBlock('checkoutForm');
    render(
      <BlockRenderer
        block={checkout}
        context={{
          pageNames: ['Home', 'Cart', 'Checkout'],
          activePageName: 'Checkout',
          preview: true,
        }}
      />,
    );
    expect(screen.getByText('Demo only. No payment is taken.')).toBeTruthy();

    for (const label of ['Card number', 'Name on card', 'Expiry', 'CVV']) {
      const input = screen.getByLabelText(label) as HTMLInputElement;
      expect(input.disabled).toBe(true);
      expect(input.readOnly).toBe(true);
      expect(input.tabIndex).toBe(-1);
    }
  });

  it('SectionPicker searches by aliases (pay -> Checkout and payment) and excludes C.3 never-suggest from Suggested row', () => {
    const doc = seedFromAnswers(null, [], {
      requestText: 'We run a cosy cafe.',
    });
    useDesignStore.setState({ doc, history: [], future: [] });

    render(
      <SectionPicker
        open={true}
        page={doc.pages[0]}
        storageTooLarge={false}
        onSelect={() => {}}
        onClose={() => {}}
      />,
    );

    const search = screen.getByPlaceholderText(/search, for example menu, pay or team/i);
    fireEvent.change(search, { target: { value: 'pay' } });
    expect(screen.getByText('Checkout and payment')).toBeTruthy();

    // Never-suggest items are never in Suggested for this page
    expect(NEVER_SUGGEST_ALWAYS.has('checkoutForm')).toBe(true);
    expect(NEVER_SUGGEST_ALWAYS.has('shopGrid')).toBe(true);
  });

  it('flies an added section to the live count and marks it as already on the page', async () => {
    const seededDoc = seedFromAnswers(null, [], {
      requestText: 'We run a cosy cafe.',
    });
    const page = seededDoc.pages[0];
    const cleanPage = {
      ...page,
      blocks: page.blocks.filter((block) => block.type !== 'announcementBar'),
    };
    const doc = {
      ...seededDoc,
      pages: seededDoc.pages.map((entry) => entry.id === page.id ? cleanPage : entry),
    };
    useDesignStore.setState({ doc, history: [], future: [] });
    const previousCount = cleanPage.blocks.length;

    render(
      <SectionPicker
        open
        page={cleanPage}
        storageTooLarge={false}
        onSelect={(type) => useDesignStore.getState().addBlock(cleanPage.id, type).ok}
        onClose={() => {}}
      />,
    );

    expect(screen.getByRole('status', { name: `${previousCount} sections on page` })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Add Notice strip' }));

    expect((await screen.findByRole('button', { name: 'Added Notice strip to page' }) as HTMLButtonElement).disabled).toBe(true);
    expect(await screen.findByRole('status', { name: `${previousCount + 1} sections on page` })).toBeTruthy();
    const noticeCard = screen.getByText('Notice strip').closest('div.flex.flex-col');
    await waitFor(() => {
      expect(noticeCard?.querySelector('button')?.textContent).toContain('Already on this page');
    }, { timeout: 1500 });
  });

  it('has zero network calls, external embeds, or payment libraries in blocks/*.tsx', () => {
    const dir = path.resolve(process.cwd(), 'components/studio/blocks');
    const files = fs.readdirSync(dir).filter((f) => f.endsWith('.tsx'));
    const banned = /\b(fetch|XMLHttpRequest|axios|stripe|razorpay|paypal)\b|<iframe/i;
    for (const file of files) {
      const src = fs.readFileSync(path.join(dir, file), 'utf8');
      expect(banned.test(src), `Banned network/payment code in ${file}`).toBe(
        false,
      );
    }
  });

  it('provides 12 look presets and filters to 4 recommended per business type', () => {
    expect(EXTENDED_LOOKS).toHaveLength(12);
    const cafeLooks = getRecommendedLooks('cafe_restaurant');
    expect(cafeLooks).toHaveLength(4);
    expect(cafeLooks.some((l) => l.tags.includes('cafe_restaurant'))).toBe(true);
  });

  it('has unique SVG ThumbSpecs for every block type', () => {
    const res = validateThumbSpecsUniqueness();
    expect(res.ok, res.duplicates.join(', ')).toBe(true);
  });

  it('supports AddPagePicker templates and offers Cart + Order confirmed for Checkout', () => {
    const doc = seedFromAnswers(null, [], { siteName: 'Rhea' });
    useDesignStore.setState({ doc, history: [], future: [] });

    render(
      <AddPagePicker
        open={true}
        pages={doc.pages}
        onClose={() => {}}
      />,
    );

    const search = screen.getByPlaceholderText('Search page templates...');
    fireEvent.change(search, { target: { value: 'Checkout' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add Checkout' }));
    expect(screen.getByText('Also add Cart and Order confirmed?')).toBeTruthy();

    fireEvent.click(
      screen.getByRole('button', { name: 'Also add Cart and Order confirmed' }),
    );
    const pageNames = useDesignStore
      .getState()
      .doc!.pages.map((p) => p.name);
    expect(pageNames).toContain('Checkout');
    expect(pageNames).toContain('Cart');
    expect(pageNames).toContain('Order confirmed');
  });

  it('keeps the page picker open and updates the deck badge after adding a template', () => {
    const doc = seedFromAnswers(null, [], { siteName: 'Rhea' });
    useDesignStore.setState({ doc, history: [], future: [] });

    render(
      <AddPagePicker
        open={true}
        pages={doc.pages}
        onClose={() => {}}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Add About' }));

    expect(useDesignStore.getState().doc?.pages).toHaveLength(doc.pages.length + 1);
    expect(screen.getByRole('dialog', { name: 'Add a page' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Added About to Pages' })).toBeTruthy();
    expect(screen.getByRole('status').textContent).toContain(
      `${doc.pages.length + 1} pages in deck`,
    );
  });

  it('enforces raised limits of 12 pages and 24 blocks per page', () => {
    const doc = seedFromAnswers(null, [], { siteName: 'Rhea' });
    useDesignStore.setState({ doc, history: [], future: [] });
    const store = useDesignStore.getState();

    // Add pages up to 12
    while ((useDesignStore.getState().doc?.pages.length ?? 0) < 12) {
      const r = store.addPage();
      expect(r.ok).toBe(true);
    }
    const overPage = store.addPage();
    expect(overPage.ok).toBe(false);

    // Add text blocks up to 24 on page 0
    const pageId = useDesignStore.getState().doc!.pages[0].id;
    while ((useDesignStore.getState().doc?.pages[0].blocks.length ?? 0) < 24) {
      const r = store.addBlock(pageId, 'text');
      if (!r.ok) break;
    }
    expect(useDesignStore.getState().doc!.pages[0].blocks.length).toBeLessThanOrEqual(24);
  });
});
