// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { BlockRenderer } from '@/components/studio/blocks/BlockRenderer';
import type { BlockRenderContext } from '@/components/studio/blocks/types';
import { createDefaultBlock } from '@/lib/studio/blocks';
import type { Block } from '@/lib/studio/schema';

afterEach(() => cleanup());

const ctx: BlockRenderContext = {
  pageNames: ['Home', 'Page 2', 'Page 3', 'Page 4', 'Page 5'],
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

describe('Tier 1 Studio blocks', () => {
  it('renders every Tier 1 block in every variant without throwing', () => {
    const cases: Block[] = [
      withVariant('header', 'simple'),
      withVariant('header', 'centered'),
      {
        ...(createDefaultBlock('header') as Extract<Block, { type: 'header' }>),
        variant: 'withButton',
        props: {
          background: 'default',
          spacing: 'inherit',
          siteName: 'Site',
          navStyle: 'dropdown',
          ctaLabel: 'Contact',
        },
      },
      withVariant('hero', 'textOnly'),
      withVariant('hero', 'centered'),
      withVariant('hero', 'imageRight'),
      withVariant('hero', 'imageLeft'),
      withVariant('text', 'single'),
      withVariant('text', 'twoColumn'),
      withVariant('features', 'cards'),
      withVariant('features', 'list'),
      withVariant('features', 'numbered'),
      withVariant('contactForm', 'basic'),
      {
        ...(createDefaultBlock('contactForm') as Extract<Block, { type: 'contactForm' }>),
        variant: 'detailed',
        props: {
          background: 'default',
          spacing: 'inherit',
          heading: 'Contact',
          fields: ['name', 'email', 'phone', 'service', 'budget', 'message'],
          submitLabel: 'Send',
        },
      },
      withVariant('loginForm', 'card'),
      withVariant('loginForm', 'split'),
      withVariant('footer', 'simple'),
      withVariant('footer', 'columns'),
    ];

    for (const block of cases) {
      const { unmount } = render(<BlockRenderer block={block} context={ctx} />);
      unmount();
    }
  });

  it('renders script tags as escaped visible text', () => {
    const hero = createDefaultBlock('hero');
    if (hero.type === 'hero') {
      hero.props.headline = '<script>alert(1)</script>';
    }
    const { container } = render(<BlockRenderer block={hero} context={ctx} />);
    expect(container.querySelector('script')).toBeNull();
    expect(screen.getByText('<script>alert(1)</script>')).toBeTruthy();
  });

  it('hides elements when their text prop is empty', () => {
    const hero = createDefaultBlock('hero');
    if (hero.type === 'hero') {
      hero.props.headline = '';
      hero.props.subtext = '';
      hero.props.primaryLabel = '';
      hero.props.secondaryLabel = '';
    }
    const { container } = render(<BlockRenderer block={hero} context={ctx} />);
    expect(container.querySelector('h1')).toBeNull();
    expect(container.querySelector('p')).toBeNull();
    expect(container.querySelector('button')).toBeNull();
  });
});
