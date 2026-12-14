// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { FindFreelancerPillButton } from './FindFreelancerPillButton';

const motion = vi.hoisted(() => ({ reduced: false }));

vi.mock('framer-motion', () => ({
  useReducedMotion: () => motion.reduced,
}));

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  motion.reduced = false;
});

describe('FindFreelancerPillButton', () => {
  it('shows the shared search animation before navigating', () => {
    vi.useFakeTimers();
    const onFindFreelancer = vi.fn();
    render(<FindFreelancerPillButton onFindFreelancer={onFindFreelancer} />);

    const button = screen.getByRole('button', { name: 'Find a freelancer' });
    expect(button).toHaveClass('bg-[#F3EDE0]', 'border-[#D8D3C6]', 'text-[#153022]');
    fireEvent.click(button);

    expect(screen.getByRole('button', { name: 'Searching…' })).toHaveAttribute('aria-busy', 'true');
    expect(button.querySelector('.animate-search-sweep')).toBeInTheDocument();
    expect(button).toHaveClass('ring-1', 'ring-[#1A3C2B]/30', 'bg-[#E8EFE9]');
    expect(onFindFreelancer).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(520));

    expect(onFindFreelancer).toHaveBeenCalledOnce();
  });

  it('navigates immediately when reduced motion is preferred', () => {
    motion.reduced = true;
    const onFindFreelancer = vi.fn();
    render(<FindFreelancerPillButton onFindFreelancer={onFindFreelancer} />);

    fireEvent.click(screen.getByRole('button', { name: 'Find a freelancer' }));

    expect(onFindFreelancer).toHaveBeenCalledOnce();
    expect(screen.queryByRole('button', { name: 'Searching…' })).not.toBeInTheDocument();
  });
});
