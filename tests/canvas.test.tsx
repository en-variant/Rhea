// @vitest-environment jsdom

import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import fc from 'fast-check';
import '@testing-library/jest-dom/vitest';
import { analyze } from '@/lib/engine';
import { deriveSpec, stateFor } from '@/lib/preview/deriveSpec';
import { BlockView } from '@/components/canvas/BlockView';
import { SiteCanvas } from '@/components/canvas/SiteCanvas';
import { useRheaStore } from '@/lib/store';

beforeAll(() => {
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    disconnect() {}
  });
});

beforeEach(() => {
  useRheaStore.setState({
    analysis: null,
    answers: [],
    boardLog: [],
    text: '',
    projectType: 'website',
  });
});

describe('Site Canvas derivation', () => {
  it.each([
    [undefined, undefined, 'tbc'],
    [{ label: 'missing' }, { status: 'suggested' }, 'suggested'],
    [{ label: 'confirmed', quote: undefined }, undefined, 'tbc'],
    [{ label: 'confirmed', quote: { text: 'a menu', start: 0, end: 6 } }, undefined, 'confirmed'],
    [{ label: 'missing' }, { status: 'confirmed' }, 'confirmed'],
  ] as const)('uses only an explicit confirmation source', (item, answer, expected) => {
    expect(stateFor(item as never, answer as never)).toBe(expected);
  });

  it('maps the worked example to confirmed menu/form, TBC pages, and hatched style', () => {
    const analysis = analyze(
      'Build a modern website quickly. It should have a menu and a contact form.',
      'website'
    );
    const spec = deriveSpec(analysis, []);
    const blocks = spec.pages.flatMap((page) => page.blocks);

    expect(blocks.find((block) => block.id === 'canvas-header-menu')?.state).toBe('confirmed');
    expect(blocks.find((block) => block.id === 'canvas-form')?.state).toBe('confirmed');
    expect(blocks.find((block) => block.id === 'canvas-pages')?.state).toBe('tbc');
    expect(blocks.find((block) => block.id === 'canvas-style-note')?.state).toBe('suggested');
    expect(blocks.some((block) => block.id === 'canvas-nav')).toBe(false);
    expect(blocks.find((block) => block.id === 'canvas-blog')?.state).toBe('tbc');
    expect(blocks.find((block) => block.id === 'canvas-shop')?.state).toBe('tbc');
    expect(blocks.find((block) => block.id === 'canvas-content-tag')).toBeUndefined();
  });

  it('never marks a block confirmed without a quote or confirmed answer', () => {
    fc.assert(fc.property(fc.string({ maxLength: 250 }), (text) => {
      const analysis = analyze(text, 'website');
      const spec = deriveSpec(analysis, []);

      for (const block of spec.pages.flatMap((page) => page.blocks)) {
        if (block.state !== 'confirmed') continue;
        const sourceItem = analysis.items.find((item) => block.topicIds.includes(item.topicId));
        expect(sourceItem?.label === 'confirmed' && Boolean(sourceItem.quote)).toBe(true);
      }
    }));
  });

  it('updates the page spec immediately when a confirmed answer replaces the answer', () => {
    const analysis = analyze('Build a modern website quickly.', 'website');
    const before = deriveSpec(analysis, []);
    const beforePage = before.pages[0].blocks.find((block) => block.id === 'canvas-pages');
    expect(beforePage?.props?.items).toEqual(['Page 1', 'Page 2', 'Page 3']);

    const pagesItem = analysis.items.find((item) => item.topicId === 'pages')!;
    const answer = [{ itemId: pagesItem.id, topicId: 'pages', choice: 'B' as const, value: 'Up to 5 core pages', status: 'confirmed' as const, at: '2026-12-06T00:00:00.000Z' }];
    const after = deriveSpec(analysis, answer);
    expect(after.pages[0].blocks.find((block) => block.id === 'canvas-pages')?.props?.items).toEqual(['Page 1', 'Page 2', 'Page 3', 'Page 4', 'Page 5']);
  });

  it('uses ghost preview props without changing answers or brief state', () => {
    const analysis = analyze('Build a website.', 'website');
    const spec = deriveSpec(analysis, [], { topicId: 'pages', optionId: 'A' });
    const pageBlock = spec.pages[0].blocks.find((block) => block.id === 'canvas-pages');
    expect(pageBlock?.state).toBe('previewing');
    expect(pageBlock?.props?.items).toEqual(['Page 1']);
  });

  it('renders a suggested answer hatched and never solid', () => {
    const analysis = analyze('Build a modern website quickly.', 'website');
    const pagesItem = analysis.items.find((item) => item.topicId === 'pages')!;
    const answers = [{
      itemId: pagesItem.id,
      topicId: 'pages',
      choice: 'suggested' as const,
      value: 'Single landing page',
      status: 'suggested' as const,
      at: '2026-12-06T00:00:00.000Z',
    }];

    const spec = deriveSpec(analysis, answers);
    expect(spec.pages[0].blocks.find((block) => block.id === 'canvas-pages')?.state).toBe('suggested');
  });
});

describe('Site Canvas components', () => {
  it('opens a topic from a dashed block and confirming appends one log entry', () => {
    const analysis = analyze('Build a menu website.', 'website');
    useRheaStore.setState({ analysis, answers: [], text: analysis.text, projectType: 'website' });

    render(<SiteCanvas />);

    const pagesBlock = document.querySelector<HTMLElement>('[data-topic~="pages"] button');
    expect(pagesBlock).not.toBeNull();
    fireEvent.click(pagesBlock!);

    expect(screen.getByRole('region', { name: /Editor for Number of pages/i })).toBeInTheDocument();

    const option = screen.getByRole('button', { name: /Single landing page/i });
    fireEvent.mouseEnter(option);
    expect(useRheaStore.getState().previewOption).toEqual({ topicId: 'pages', optionId: 'A' });
    fireEvent.mouseLeave(option);
    fireEvent.click(option);

    expect(useRheaStore.getState().answers.find((answer) => answer.topicId === 'pages')?.status).toBe('confirmed');
    expect(useRheaStore.getState().boardLog).toHaveLength(1);
    expect(document.querySelector('[data-topic~="pages"]')?.getAttribute('data-state')).toBe('confirmed');
  });

  it('activates only non-confirmed BlockView controls', () => {
    const activate = vi.fn();
    render(
      <BlockView
        block={{ id: 'test', kind: 'form', label: 'Contact form', state: 'tbc', topicIds: ['contact_form'] }}
        onActivate={activate}
        onHover={() => undefined}
        onMouseMove={() => undefined}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Contact form.*To be confirmed/i }));
    expect(activate).toHaveBeenCalledOnce();
    expect(screen.getByText('Contact form').closest('[data-state="tbc"]')?.children).toHaveLength(1);
  });
});
