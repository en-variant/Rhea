// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import HoverFillCard from './HoverFillCard';

afterEach(cleanup);

describe('HoverFillCard', () => {
  it('fills from the entry edge and retracts toward the exit edge', () => {
    const { container } = render(<HoverFillCard>Card content</HoverFillCard>);
    const card = container.querySelector('.hfc');
    const fill = container.querySelector('.hfc__fill');

    card.getBoundingClientRect = () => ({
      left: 0,
      top: 0,
      right: 100,
      bottom: 50,
      width: 100,
      height: 50,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });

    fireEvent.pointerEnter(card, { pointerType: 'mouse', clientX: 95, clientY: 25 });
    expect(card).toHaveAttribute('data-side', 'right');
    expect(card).toHaveAttribute('data-state', 'open');

    fireEvent.pointerLeave(card, { pointerType: 'mouse', clientX: 2, clientY: 25 });
    expect(card).toHaveAttribute('data-side', 'left');
    expect(card).toHaveAttribute('data-state', 'leaving');

    fireEvent.transitionEnd(card, { propertyName: 'clip-path' });
    expect(card).toHaveAttribute('data-state', 'idle');
    expect(fill).toHaveAttribute('inert');
  });

  it('preserves caller focus handlers and ignores touch hover', () => {
    const onFocus = vi.fn();
    const { container } = render(<HoverFillCard onFocus={onFocus}>Card content</HoverFillCard>);
    const card = container.querySelector('.hfc');

    fireEvent.pointerEnter(card, { pointerType: 'touch', clientX: 50, clientY: 25 });
    expect(card).toHaveAttribute('data-state', 'idle');

    fireEvent.focus(card);
    expect(onFocus).toHaveBeenCalledOnce();
  });
});
