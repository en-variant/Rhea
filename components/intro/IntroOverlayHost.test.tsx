// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';

const { usePathnameMock } = vi.hoisted(() => ({
  usePathnameMock: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  usePathname: usePathnameMock,
}));

vi.mock('next/dynamic', () => ({
  default: () =>
    ({ onComplete }: { onComplete: () => void }) => (
      <button type="button" data-testid="intro-overlay" onClick={onComplete}>
        Continue
      </button>
    ),
}));

import IntroOverlayHost from './IntroOverlayHost';

let originalMatchMedia: PropertyDescriptor | undefined;

beforeEach(() => {
  vi.useFakeTimers();
  usePathnameMock.mockReturnValue('/');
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
  vi.clearAllMocks();
  if (originalMatchMedia) Object.defineProperty(window, 'matchMedia', originalMatchMedia);
  else Reflect.deleteProperty(window, 'matchMedia');
});

describe('IntroOverlayHost', () => {
  it('shows the brand loader before the intro on the home route', () => {
    const { rerender } = render(<IntroOverlayHost />);

    expect(screen.getByRole('progressbar', { name: 'Loading Rhea Notebook' })).toBeInTheDocument();
    expect(screen.queryByTestId('intro-overlay')).not.toBeInTheDocument();

    act(() => vi.advanceTimersByTime(2800));

    expect(screen.queryByRole('progressbar', { name: 'Loading Rhea Notebook' })).not.toBeInTheDocument();
    expect(screen.getByTestId('intro-overlay')).toBeInTheDocument();

    usePathnameMock.mockReturnValue('/choose');
    rerender(<IntroOverlayHost />);
    expect(screen.getByTestId('intro-overlay')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('intro-overlay'));
    expect(screen.queryByTestId('intro-overlay')).not.toBeInTheDocument();
  });

  it('does not show the startup loader on other routes', () => {
    usePathnameMock.mockReturnValue('/choose');
    render(<IntroOverlayHost />);

    expect(screen.queryByRole('progressbar', { name: 'Loading Rhea Notebook' })).not.toBeInTheDocument();
    expect(screen.queryByTestId('intro-overlay')).not.toBeInTheDocument();
  });
});
