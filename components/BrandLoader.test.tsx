// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { BrandLoader } from './BrandLoader';

let originalMatchMedia: PropertyDescriptor | undefined;

beforeEach(() => {
  vi.useFakeTimers();
  originalMatchMedia = Object.getOwnPropertyDescriptor(window, 'matchMedia');
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: () => ({
      matches: false,
      media: '(prefers-reduced-motion: reduce)',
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
  vi.useRealTimers();
  if (originalMatchMedia) Object.defineProperty(window, 'matchMedia', originalMatchMedia);
  else Reflect.deleteProperty(window, 'matchMedia');
});

describe('BrandLoader', () => {
  it('announces progress, fades out, and completes without a skip control', () => {
    const onComplete = vi.fn();
    render(<BrandLoader onComplete={onComplete} />);

    expect(screen.getByRole('progressbar', { name: 'Loading Rhea Notebook' })).toHaveAttribute('aria-valuenow', '0');
    expect(onComplete).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(2360));
    expect(onComplete).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: /skip animation/i })).not.toBeInTheDocument();

    act(() => vi.advanceTimersByTime(80));
    expect(screen.getByRole('progressbar', { name: 'Loading Rhea Notebook' })).toHaveAttribute('aria-valuenow', '100');
    expect(onComplete).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(400));
    expect(onComplete).toHaveBeenCalledOnce();
    expect(
      screen.getByRole('progressbar', { name: 'Loading Rhea Notebook' }).closest('.rhea-brand-loader'),
    ).toHaveClass('rhea-brand-loader--fading');
  });
});
