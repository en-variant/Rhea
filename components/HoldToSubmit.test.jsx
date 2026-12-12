// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import HoldToSubmit from './HoldToSubmit';

describe('HoldToSubmit', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('only completes after the full hold and cancels on early release', () => {
    const onComplete = vi.fn();
    render(<HoldToSubmit onComplete={onComplete}>Review request</HoldToSubmit>);
    const button = screen.getByRole('button', {
      name: 'Review request. Press and hold to confirm.',
    });

    fireEvent.click(button);
    fireEvent.pointerDown(button, { button: 0, isPrimary: true, pointerId: 1 });
    expect(button).toHaveAttribute('data-phase', 'holding');

    act(() => vi.advanceTimersByTime(899));
    expect(onComplete).not.toHaveBeenCalled();

    fireEvent.pointerUp(button, { pointerId: 1 });
    act(() => vi.advanceTimersByTime(1));
    expect(onComplete).not.toHaveBeenCalled();
  });

  it('completes a keyboard hold once the duration expires', () => {
    const onComplete = vi.fn();
    render(<HoldToSubmit onComplete={onComplete}>Review request</HoldToSubmit>);
    const button = screen.getByRole('button', {
      name: 'Review request. Press and hold to confirm.',
    });

    fireEvent.keyDown(button, { key: 'Enter' });
    act(() => vi.advanceTimersByTime(900));

    expect(onComplete).toHaveBeenCalledOnce();
    expect(button).toHaveAttribute('data-phase', 'done');
    fireEvent.keyUp(button, { key: 'Enter' });
    expect(onComplete).toHaveBeenCalledOnce();
  });

  it('cancels an active hold when the window loses focus', () => {
    const onComplete = vi.fn();
    render(<HoldToSubmit onComplete={onComplete}>Review request</HoldToSubmit>);
    const button = screen.getByRole('button', {
      name: 'Review request. Press and hold to confirm.',
    });

    fireEvent.pointerDown(button, { button: 0, isPrimary: true, pointerId: 1 });
    fireEvent(window, new Event('blur'));
    act(() => vi.advanceTimersByTime(900));

    expect(onComplete).not.toHaveBeenCalled();
    expect(button).toHaveAttribute('data-phase', 'idle');
  });

  it('ignores pointer-up events from another pointer', () => {
    const onComplete = vi.fn();
    render(<HoldToSubmit onComplete={onComplete}>Review request</HoldToSubmit>);
    const button = screen.getByRole('button', {
      name: 'Review request. Press and hold to confirm.',
    });

    fireEvent.pointerDown(button, { button: 0, isPrimary: true, pointerId: 1 });
    fireEvent.pointerDown(button, { button: 0, isPrimary: false, pointerId: 2 });
    fireEvent.pointerUp(button, { pointerId: 2 });
    act(() => vi.advanceTimersByTime(900));

    expect(onComplete).toHaveBeenCalledOnce();
  });
});
