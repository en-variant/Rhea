// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { KineticActionButton } from './KineticAction';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('KineticActionButton labels', () => {
  it('swaps save feedback in the label slot beside a fixed icon slot', () => {
    vi.useFakeTimers();
    const onSave = vi.fn();
    render(
      <KineticActionButton
        kind="save"
        label="Save my design"
        feedbackLabel="Design stamped!"
        onClick={onSave}
      />,
    );

    const button = screen.getByRole('button', { name: 'Save my design' });
    const idleLabel = button.querySelector('.animated-button-label__idle');
    const activeLabel = button.querySelector('.animated-button-label__active');

    expect(button.querySelector('.h-4.w-4.shrink-0')).toBeInTheDocument();
    expect(idleLabel).toHaveAttribute('aria-hidden', 'false');
    expect(activeLabel).toHaveAttribute('aria-hidden', 'true');

    fireEvent.click(button);
    expect(onSave).toHaveBeenCalledOnce();
    act(() => vi.advanceTimersByTime(360));

    expect(idleLabel).toHaveAttribute('aria-hidden', 'true');
    expect(activeLabel).toHaveAttribute('aria-hidden', 'false');
    expect(idleLabel).toHaveStyle({ opacity: '0', transform: 'translateY(-6px)' });
    expect(activeLabel).toHaveStyle({ opacity: '1', transform: 'translateY(0)' });
  });

  it('keeps delete text stationary while the trash icon animates', () => {
    vi.useFakeTimers();
    render(<KineticActionButton kind="delete" label="Remove" onClick={() => {}} />);

    const button = screen.getByRole('button', { name: 'Remove' });
    const idleLabel = button.querySelector('.animated-button-label__idle');
    const activeLabel = button.querySelector('.animated-button-label__active');

    fireEvent.click(button);
    act(() => vi.advanceTimersByTime(360));

    expect(idleLabel).toHaveAttribute('aria-hidden', 'true');
    expect(activeLabel).toHaveTextContent('Removed');
    expect(activeLabel).toHaveAttribute('aria-hidden', 'false');
    expect(button.querySelector('.will-change-transform')).not.toBeInTheDocument();
  });
});
