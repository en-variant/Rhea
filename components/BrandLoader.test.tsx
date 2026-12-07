// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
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
  it('announces the brand while the liquid fill completes', () => {
    const onComplete = vi.fn();
    render(<BrandLoader onComplete={onComplete} />);

    expect(screen.getByRole('progressbar', { name: 'Loading Rhea Notebook' })).toHaveAttribute('aria-valuenow', '0');
    expect(onComplete).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(2160));
    expect(onComplete).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(80));
    expect(onComplete).toHaveBeenCalledOnce();
    expect(screen.queryByRole('button', { name: 'Skip animation' })).not.toBeInTheDocument();
  });

  it('allows visitors to skip the liquid fill', () => {
    const onComplete = vi.fn();
    render(<BrandLoader onComplete={onComplete} />);

    fireEvent.click(screen.getByRole('button', { name: 'Skip animation' }));

    expect(onComplete).toHaveBeenCalledOnce();
    expect(screen.queryByRole('button', { name: 'Skip animation' })).not.toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Loading Rhea Notebook' })).toHaveAttribute('aria-valuenow', '100');
  });
});
