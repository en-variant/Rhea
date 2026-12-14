// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { StudioNavigation } from './StudioNavigation';
import type { AuthUser } from '@/lib/auth';

const { auth } = vi.hoisted(() => ({ auth: { user: null as AuthUser | null } }));

vi.mock('@/components/auth/AuthProvider', () => ({
  useAuth: () => auth,
  useOptionalAuth: () => auth,
}));

afterEach(() => {
  cleanup();
  auth.user = null;
});

describe('StudioNavigation', () => {
  it('exposes workspace navigation and messaging for a signed-in user', () => {
    auth.user = {
      id: 'client-1',
      email: 'client@example.test',
      name: 'Client',
      role: 'client',
    };

    render(<StudioNavigation />);

    expect(screen.getByRole('navigation', { name: 'Main navigation' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Workspace' })).toHaveAttribute('href', '/workspace');
    expect(screen.getByRole('link', { name: 'Messages' })).toHaveAttribute('href', '/inbox');
    expect(screen.queryByRole('link', { name: 'Sign in' })).not.toBeInTheDocument();
  });
});
