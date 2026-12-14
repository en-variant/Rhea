// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const motionPreference = vi.hoisted(() => ({ reduced: false }));

vi.mock('motion/react', () => ({
  useReducedMotion: () => motionPreference.reduced,
}));

import { RheaIllusionLoader } from './RheaIllusionLoader';

describe('RheaIllusionLoader', () => {
  beforeEach(() => {
    motionPreference.reduced = false;
  });

  afterEach(() => {
    vi.useRealTimers();
    cleanup();
    vi.unstubAllGlobals();
    document.body.style.overflow = '';
  });

  it('locks scrolling and lets the user skip through the exit curtain', () => {
    vi.useFakeTimers();
    vi.stubGlobal('requestAnimationFrame', vi.fn(() => 1));
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
    const onFinished = vi.fn();
    const { container } = render(<RheaIllusionLoader onFinished={onFinished} />);

    expect(document.body.style.overflow).toBe('hidden');
    expect(screen.getByRole('progressbar', { name: 'Loading Rhea Notebook' })).toHaveAttribute('aria-valuenow', '0');
    fireEvent.click(screen.getByRole('button', { name: 'Skip intro' }));
    expect(container.firstElementChild).toHaveClass('-translate-y-full');
    expect(onFinished).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(550);
    });

    expect(onFinished).toHaveBeenCalledTimes(1);
  });

  it('bypasses the loader when reduced motion is preferred', async () => {
    motionPreference.reduced = true;
    const onFinished = vi.fn();
    render(<RheaIllusionLoader onFinished={onFinished} />);

    await waitFor(() => expect(onFinished).toHaveBeenCalledTimes(1));
  });

  it('renders inline without locking page scrolling', () => {
    render(
      <RheaIllusionLoader
        variant="inline"
        compact
        label="Preparing an export"
      />,
    );

    expect(screen.getByRole('status')).toHaveTextContent('Preparing an export');
    expect(document.body.style.overflow).toBe('');
    expect(screen.queryByRole('button', { name: 'Skip intro' })).toBeNull();
  });
});
