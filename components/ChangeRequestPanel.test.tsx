// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const motionPreference = vi.hoisted(() => ({ reduced: false }));

vi.mock('motion/react', () => ({
  useReducedMotion: () => motionPreference.reduced,
}));

import { ChangeRequestPanel } from './ChangeRequestPanel';
import { useRheaStore } from '@/lib/store';

describe('ChangeRequestPanel add action', () => {
  beforeEach(() => {
    motionPreference.reduced = false;
    useRheaStore.setState(useRheaStore.getInitialState(), true);
  });

  afterEach(() => {
    vi.useRealTimers();
    cleanup();
    vi.unstubAllGlobals();
    useRheaStore.setState(useRheaStore.getInitialState(), true);
  });

  it('requires both fields and animates the change request add action', () => {
    vi.useFakeTimers();
    render(<ChangeRequestPanel />);

    const button = screen.getByRole('button', { name: 'Add change request' });
    const title = screen.getByLabelText('Title');
    const description = screen.getByLabelText('Description');

    expect(button).toBeDisabled();
    expect(button).toHaveClass('bg-[#8E9E91]', 'text-white/90');

    fireEvent.change(description, { target: { value: 'Additional work' } });
    expect(button).toBeDisabled();

    fireEvent.change(title, { target: { value: 'New request' } });
    expect(button).toBeEnabled();
    expect(button).toHaveClass('bg-[#1A3C2B]', 'text-white');

    fireEvent.change(description, { target: { value: '   ' } });
    expect(button).toBeDisabled();
    fireEvent.change(description, { target: { value: 'Additional work' } });

    fireEvent.click(button);
    expect(button.querySelector('.animate-plus-pop')).not.toBeNull();
    expect(screen.getByText('+1')).toBeInTheDocument();
    expect(useRheaStore.getState().changeRequests).toHaveLength(0);

    act(() => {
      vi.advanceTimersByTime(340);
    });

    expect(useRheaStore.getState().changeRequests).toMatchObject([
      { title: 'New request', description: 'Additional work' },
    ]);
    expect(screen.getByRole('button', { name: 'Added!' })).toBeInTheDocument();
    expect(button.querySelector('.animate-tick-pop')).not.toBeNull();
    expect(screen.getByText('+1')).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1160);
    });

    expect(screen.getByRole('button', { name: 'Add change request' })).toBeDisabled();
    expect(screen.queryByText('+1')).not.toBeInTheDocument();
  });

  it('adds immediately without motion when reduced motion is preferred', () => {
    vi.useFakeTimers();
    motionPreference.reduced = true;
    render(<ChangeRequestPanel />);

    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'New request' } });
    fireEvent.change(screen.getByLabelText('Description'), { target: { value: 'Additional work' } });
    const button = screen.getByRole('button', { name: 'Add change request' });
    fireEvent.click(button);

    expect(useRheaStore.getState().changeRequests).toMatchObject([
      { title: 'New request', description: 'Additional work' },
    ]);
    expect(screen.getByRole('button', { name: 'Added!' })).toBeInTheDocument();
    expect(screen.queryByText('+1')).not.toBeInTheDocument();
    expect(button.querySelector('.animate-plus-pop')).not.toBeInTheDocument();
  });
});
