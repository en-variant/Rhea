// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { StudioNavigation } from './StudioNavigation';
import type { AuthUser } from '@/lib/auth';

const { auth } = vi.hoisted(() => ({ auth: { user: null as AuthUser | null } }));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => '/studio',
}));

vi.mock('@/components/auth/AuthProvider', () => ({
  useAuth: () => ({
    ...auth,
    authFetch: vi.fn().mockResolvedValue({ ok: true, json: async () => ({ notifications: [], unreadCount: 0 }) }),
    logout: vi.fn(),
  }),
  useOptionalAuth: () => ({
    ...auth,
    authFetch: vi.fn().mockResolvedValue({ ok: true, json: async () => ({ notifications: [], unreadCount: 0 }) }),
    logout: vi.fn(),
  }),
}));

afterEach(() => {
  cleanup();
  auth.user = null;
});

describe('StudioNavigation', () => {
  it('renders the client navbar with progress steps for a signed-in client', () => {
    auth.user = {
      id: 'client-1',
      email: 'client@example.test',
      name: 'Client',
      role: 'client',
    };

    render(<StudioNavigation />);

    expect(screen.getByRole('navigation', { name: 'Workflow steps' })).toBeInTheDocument();
    expect(screen.getByText('Puzzle Board')).toBeInTheDocument();
    expect(screen.getByText(/Brief/)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Find freelancers' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Sign in' })).not.toBeInTheDocument();
  });
});
