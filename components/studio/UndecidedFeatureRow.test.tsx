// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const motionPreference = vi.hoisted(() => ({ reduced: false }));

vi.mock('motion/react', () => ({
  useReducedMotion: () => motionPreference.reduced,
}));

import { UndecidedFeatureRow } from './UndecidedFeatureRow';

describe('UndecidedFeatureRow', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    motionPreference.reduced = false;
  });

  it('shows the action visual and waits for its animation before adding', () => {
    vi.useFakeTimers();
    const onAdd = vi.fn();
    render(
      <UndecidedFeatureRow
        prompt="Not decided yet"
        label="Contact form"
        blockType="contactForm"
        onAdd={onAdd}
        onSkip={vi.fn()}
      />,
    );

    const button = screen.getByRole('button', { name: 'Add Contact form' });
    fireEvent.click(button);

    expect(onAdd).not.toHaveBeenCalled();
    expect(button.hasAttribute('disabled')).toBe(true);
    expect(document.querySelector('.socket-feature__digits')).not.toBeNull();

    act(() => {
      vi.advanceTimersByTime(439);
    });
    expect(onAdd).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(onAdd).toHaveBeenCalledOnce();
  });

  it('slides the row away before skipping', () => {
    vi.useFakeTimers();
    const onSkip = vi.fn();
    const { container } = render(
      <UndecidedFeatureRow
        prompt="Not decided yet"
        label="Shop"
        blockType="shopGrid"
        onAdd={vi.fn()}
        onSkip={onSkip}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Skip for now' }));
    expect(onSkip).not.toHaveBeenCalled();
    expect(container.querySelector('.socket-undecided__row--skipping')).not.toBeNull();

    act(() => {
      vi.advanceTimersByTime(320);
    });
    expect(onSkip).toHaveBeenCalledOnce();
  });

  it('does not delay actions when reduced motion is enabled', () => {
    motionPreference.reduced = true;
    const onAdd = vi.fn();
    render(
      <UndecidedFeatureRow
        prompt="Not decided yet"
        label="Blog posts"
        blockType="blogList"
        onAdd={onAdd}
        onSkip={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Add Blog posts' }));
    expect(onAdd).toHaveBeenCalledOnce();
  });
});
