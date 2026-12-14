// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LoginForm } from './LoginForm';

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  reducedMotion: { value: false },
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mocks.push, replace: vi.fn(), refresh: vi.fn() }),
}));

vi.mock('@/components/auth/AuthProvider', () => ({
  useAuth: () => ({
    user: null,
    accountsAvailable: true,
    setUser: vi.fn(),
  }),
}));

vi.mock('framer-motion', async (importOriginal) => ({
  ...await importOriginal<typeof import('framer-motion')>(),
  useReducedMotion: () => mocks.reducedMotion.value,
}));

afterEach(() => {
  cleanup();
  mocks.push.mockClear();
  mocks.reducedMotion.value = false;
  vi.useRealTimers();
});

describe('LoginForm navigation', () => {
  it('provides a matching Back to Puzzle board link', () => {
    render(<LoginForm />);

    expect(
      screen.getByRole('link', { name: 'Back to Puzzle board' }),
    ).toHaveAttribute('href', '/studio');
    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
  });

  it('animates Back out before navigating and skips the delay for reduced motion', () => {
    vi.useFakeTimers();
    render(<LoginForm />);
    fireEvent.click(screen.getByRole('link', { name: 'Back to Puzzle board' }));

    expect(mocks.push).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(280));
    expect(mocks.push).toHaveBeenCalledExactlyOnceWith('/studio');

    mocks.push.mockClear();
    cleanup();
    mocks.reducedMotion.value = true;
    render(<LoginForm />);
    fireEvent.click(screen.getByRole('link', { name: 'Back to Puzzle board' }));
    expect(mocks.push).toHaveBeenCalledExactlyOnceWith('/studio');
  });
});
