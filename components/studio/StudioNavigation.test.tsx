// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { StudioNavigation } from './StudioNavigation';
import type { AuthUser } from '@/lib/auth';

const mocks = vi.hoisted(() => ({
  auth: { user: null as AuthUser | null },
  push: vi.fn(),
  startWorkspaceTransition: vi.fn(),
  reducedMotion: { value: false },
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => '/studio',
}));

vi.mock('@/components/auth/AuthProvider', () => ({
  useAuth: () => ({
    ...mocks.auth,
    authFetch: vi.fn().mockResolvedValue({ ok: true, json: async () => ({ notifications: [], unreadCount: 0 }) }),
    logout: vi.fn(),
  }),
  useOptionalAuth: () => ({
    ...mocks.auth,
    authFetch: vi.fn().mockResolvedValue({ ok: true, json: async () => ({ notifications: [], unreadCount: 0 }) }),
    logout: vi.fn(),
  }),
}));

vi.mock('@/components/TransitionProvider', () => ({
  useWorkspaceTransition: () => mocks.startWorkspaceTransition,
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mocks.push }),
  usePathname: () => '/studio',
}));

vi.mock('framer-motion', async (importOriginal) => ({
  ...await importOriginal<typeof import('framer-motion')>(),
  useReducedMotion: () => mocks.reducedMotion.value,
}));

afterEach(() => {
  cleanup();
  mocks.auth.user = null;
  mocks.push.mockClear();
  mocks.startWorkspaceTransition.mockClear();
  mocks.reducedMotion.value = false;
  vi.useRealTimers();
});

describe('StudioNavigation', () => {
  it('renders the client navbar with progress steps for a signed-in client', () => {
    mocks.auth.user = {
      id: 'client-1',
      email: 'client@example.test',
      name: 'Client',
      role: 'client',
    };

    render(<StudioNavigation />);

    expect(screen.getByRole('navigation', { name: 'Workflow steps' })).toBeInTheDocument();
    expect(screen.getByText('Puzzle board')).toBeInTheDocument();
    expect(screen.getByText(/Brief/)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Find freelancers' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Sign in' })).not.toBeInTheDocument();
  });

  it('plays the freelancer search micro-animation before navigating', () => {
    vi.useFakeTimers();
    render(<StudioNavigation />);
    const link = screen.getByRole('link', { name: 'Find freelancers' });

    fireEvent.click(link);
    expect(screen.getByText('Searching…')).toBeInTheDocument();
    expect(link.querySelector('.animate-search-sweep')).toBeInTheDocument();
    expect(mocks.push).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(520));
    expect(mocks.push).toHaveBeenCalledExactlyOnceWith('/freelancers');
  });

  it('plays the workspace impact before starting the existing route transition', () => {
    vi.useFakeTimers();
    render(<StudioNavigation />);
    const link = screen.getByRole('link', { name: 'Workspace' });

    fireEvent.click(link);
    expect(link).toHaveAttribute('aria-busy', 'true');
    expect(mocks.startWorkspaceTransition).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(480));
    expect(mocks.startWorkspaceTransition).toHaveBeenCalledOnce();
  });

  it('slides the Sign in arrow before navigating, and skips delay for reduced motion', () => {
    vi.useFakeTimers();
    const view = render(<StudioNavigation />);
    const link = screen.getByRole('link', { name: 'Sign in' });

    fireEvent.click(link);
    expect(link).toHaveAttribute('aria-busy', 'true');
    act(() => vi.advanceTimersByTime(380));
    expect(mocks.push).toHaveBeenCalledExactlyOnceWith('/login');

    mocks.push.mockClear();
    mocks.reducedMotion.value = true;
    view.rerender(<StudioNavigation />);
    fireEvent.click(screen.getByRole('link', { name: 'Sign in' }));
    expect(mocks.push).toHaveBeenCalledExactlyOnceWith('/login');
  });
});
