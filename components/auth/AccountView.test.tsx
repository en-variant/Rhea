// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthUser } from '@/lib/auth';

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  setUser: vi.fn(),
  authFetch: vi.fn(),
  fetch: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mocks.push, replace: mocks.replace }),
}));

vi.mock('@/components/auth/AuthProvider', () => ({
  useAuth: () => ({ setUser: mocks.setUser, authFetch: mocks.authFetch }),
}));

import { AccountView } from './AccountView';

const guestUser: AuthUser = {
  id: 'guest-1',
  name: 'Guest',
  email: 'guest@example.test',
  role: 'freelancer',
  guest: true,
};

const clientUser: AuthUser = {
  id: 'client-1',
  name: 'Client',
  email: 'client@example.test',
  role: 'client',
  guest: false,
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.fetch.mockResolvedValue({ ok: true });
  vi.stubGlobal('fetch', mocks.fetch);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('account logout routing', () => {
  it('returns guest accounts to the landing page instead of the sign-in screen', async () => {
    const storageKey = 'rhea-freelancer-guest:' + guestUser.id;
    sessionStorage.setItem(storageKey, 'guest demo data');
    render(<AccountView initialUser={guestUser} />);

    fireEvent.click(screen.getByRole('button', { name: 'Sign out of guest mode' }));

    await waitFor(() => {
      expect(mocks.setUser).toHaveBeenCalledWith(null);
      expect(mocks.replace).toHaveBeenCalledWith('/');
    });
    expect(mocks.push).not.toHaveBeenCalledWith('/login');
    expect(sessionStorage.getItem(storageKey)).toBeNull();
  });

  it('returns signed-in accounts to the landing page when signing out', async () => {
    render(<AccountView initialUser={clientUser} />);

    fireEvent.click(screen.getByRole('button', { name: /^Sign out$/ }));

    await waitFor(() => {
      expect(mocks.setUser).toHaveBeenCalledWith(null);
      expect(mocks.replace).toHaveBeenCalledWith('/');
    });
    expect(mocks.push).not.toHaveBeenCalledWith('/login');
  });
});
