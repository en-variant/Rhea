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

  it('leaves nested role-card arrows and controls stationary', () => {
    render(
      <>
        <InteractiveEffects />
        <article data-interactive-card="role">
          <a href="#client">
            Explore <svg className="lucide lucide-arrow-right" aria-hidden="true" />
          </a>
          <button type="button">Choose Client</button>
        </article>
      </>,
    );
    const card = document.querySelector('article[data-interactive-card="role"]');
    const link = screen.getByRole('link', { name: 'Explore' });
    const control = screen.getByRole('button', { name: 'Choose Client' });
    const arrow = link.querySelector('svg');
    if (!arrow) throw new Error('Expected the role card arrow to render.');

    if (!card) throw new Error('Expected the role card to render.');
    fireEvent.pointerOver(card);
    fireEvent.pointerOver(link, { relatedTarget: card });

    expect(arrow).not.toHaveAttribute('data-interactive-arrow-active');
    expect(link).not.toHaveAttribute('data-interactive-hover');
    expect(document.body.querySelector('.rhea-interactive-arrow-clone')).not.toBeInTheDocument();

    fireEvent.pointerDown(control);
    fireEvent.click(control);
    expect(control).not.toHaveAttribute('data-interactive-pressed');
    expect(control).not.toHaveAttribute('data-interactive-clicked');
  });

  it('activates custom role buttons with Enter without adding detached effects', () => {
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
    expect(container.ownerDocument.body.querySelector('.rhea-interactive-ripple-layer')).not.toBeInTheDocument();
  });

  it('does not override passive paper cards or neutral preview examples', () => {
    render(<><InteractiveEffects /><div className="paper-card"><button>Review</button></div><div data-preview-example=""><button>Example</button></div></>);
    const review = screen.getByRole('button', { name: 'Review' });
    fireEvent.pointerOver(review);
    expect(review.parentElement).not.toHaveAttribute('data-interactive-kind');
    const example = screen.getByRole('button', { name: 'Example' });
    fireEvent.pointerOver(example, { relatedTarget: review });
    expect(example).not.toHaveAttribute('data-interactive-kind');
  });

  it('cleans up delegated handlers and click state on unmount', () => {
    const { unmount } = render(
      <>
        <InteractiveEffects />
        <button type="button">Continue</button>
      </>,
    );
    const button = screen.getByRole('button', { name: 'Continue' });
    fireEvent.click(button);
    expect(button).toHaveAttribute('data-interactive-clicked', 'true');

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
