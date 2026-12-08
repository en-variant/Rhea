// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { InteractiveEffects } from './InteractiveEffects';

let originalMatchMedia: PropertyDescriptor | undefined;

beforeEach(() => {
  originalMatchMedia = Object.getOwnPropertyDescriptor(window, 'matchMedia');
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: (query: string) => ({
      matches: query === '(hover: hover) and (pointer: fine)',
      media: query,
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
    }),
  });
});

afterEach(() => {
  cleanup();
  document.body.querySelectorAll('.rhea-interactive-ripple-layer').forEach((layer) => layer.remove());
  if (originalMatchMedia) Object.defineProperty(window, 'matchMedia', originalMatchMedia);
  else Reflect.deleteProperty(window, 'matchMedia');
});

describe('InteractiveEffects', () => {
  it('marks hovered links and removes the state when the pointer leaves', () => {
    const { container } = render(
      <>
        <InteractiveEffects />
        <a href="#target">How it works</a>
      </>,
    );
    const link = screen.getByRole('link', { name: 'How it works' });

    fireEvent.pointerOver(link);
    expect(link).toHaveAttribute('data-interactive-hover', 'true');
    expect(link).toHaveAttribute('data-interactive-kind', 'button');

    fireEvent.pointerOut(link);
    expect(link).not.toHaveAttribute('data-interactive-hover');
    expect(container.querySelector('.rhea-interactive-arrow-clone')).not.toBeInTheDocument();
  });

  it('moves nested role-card arrows without rendering a duplicate arrow', () => {
    render(
      <>
        <InteractiveEffects />
        <article data-interactive-card="role">
          <a href="#client">
            Explore <svg className="lucide lucide-arrow-right" aria-hidden="true" />
          </a>
        </article>
      </>,
    );
    const card = document.querySelector('article[data-interactive-card="role"]');
    const link = screen.getByRole('link', { name: 'Explore' });
    const arrow = link.querySelector('svg');
    if (!arrow) throw new Error('Expected the role card arrow to render.');

    if (!card) throw new Error('Expected the role card to render.');
    fireEvent.pointerOver(card);
    fireEvent.pointerOver(link, { relatedTarget: card });

    expect(arrow).toHaveAttribute('data-interactive-arrow-active', 'true');
    expect(document.body.querySelector('.rhea-interactive-arrow-clone')).not.toBeInTheDocument();
  });

  it('activates custom role buttons with Enter and adds a click ripple at the pointer position', () => {
    const onClick = vi.fn();
    const { container } = render(
      <>
        <InteractiveEffects />
        <div role="button" tabIndex={0} onClick={onClick}>Select this card</div>
      </>,
    );
    const card = screen.getByRole('button', { name: 'Select this card' });
    vi.spyOn(card, 'getBoundingClientRect').mockReturnValue({
      x: 10,
      y: 20,
      left: 10,
      top: 20,
      right: 110,
      bottom: 70,
      width: 100,
      height: 50,
      toJSON: () => ({}),
    });

    fireEvent.keyDown(card, { key: 'Enter' });
    fireEvent.keyUp(card, { key: 'Enter' });

    expect(onClick).toHaveBeenCalledOnce();
    expect(card).toHaveAttribute('data-interactive-clicked', 'true');

    fireEvent.click(card, { detail: 1, clientX: 35, clientY: 55 });
    const ripples = container.ownerDocument.body.querySelectorAll('.rhea-interactive-ripple');
    const ripple = ripples.item(ripples.length - 1);
    expect(ripple).toHaveStyle({ left: '25px', top: '35px' });
  });

  it('cleans up delegated handlers and temporary ripple elements on unmount', () => {
    const { unmount } = render(
      <>
        <InteractiveEffects />
        <button type="button">Continue</button>
      </>,
    );
    const button = screen.getByRole('button', { name: 'Continue' });
    fireEvent.click(button);
    expect(document.body.querySelector('.rhea-interactive-ripple-layer')).toBeInTheDocument();

    unmount();
    expect(document.body.querySelector('.rhea-interactive-ripple-layer')).not.toBeInTheDocument();

    const detachedButton = document.createElement('button');
    detachedButton.type = 'button';
    document.body.append(detachedButton);
    fireEvent.click(detachedButton);
    expect(detachedButton).not.toHaveAttribute('data-interactive-clicked');
    detachedButton.remove();
  });
});
