// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import WorkspaceClient from './WorkspaceClient';
import type { AuthUser } from '@/lib/auth';

const mocks = vi.hoisted(() => ({
  replace: vi.fn(),
  setAuthUser: vi.fn(),
  setStoreUser: vi.fn(),
  setAuthChecked: vi.fn(),
  fetch: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mocks.replace }),
}));
vi.mock('@/components/auth/AuthProvider', () => ({
  useAuth: () => ({ setUser: mocks.setAuthUser }),
}));
vi.mock('@/lib/store', () => ({
  useRheaStore: <T,>(
    selector: (state: {
      setUser: typeof mocks.setStoreUser;
      setAuthChecked: typeof mocks.setAuthChecked;
    }) => T,
  ) =>
    selector({
      setUser: mocks.setStoreUser,
      setAuthChecked: mocks.setAuthChecked,
    }),
}));
vi.mock('@/components/freelancer/FreelancerDashboard', () => ({
  FreelancerDashboard: ({ onLogout }: { onLogout: () => Promise<void> }) => (
    <button type="button" onClick={() => void onLogout()}>
      Sign out
    </button>
  ),
}));
vi.mock('@/components/AuthenticatedWorkspace', () => ({ default: () => null }));
vi.mock('@/components/ClientProjects', () => ({ default: () => null }));

const guestFreelancer: AuthUser = {
  id: 'guest:freelancer-1',
  name: 'Guest (Freelancer)',
  email: 'guest@rhea.local',
  role: 'freelancer',
  guest: true,
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.fetch.mockResolvedValue({ ok: true });
  vi.stubGlobal('fetch', mocks.fetch);
  sessionStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('freelancer logout', () => {
  it('clears auth state and this guest workspace before returning to the landing page', async () => {
    const guestStorageKey = `rhea-freelancer-guest:${guestFreelancer.id}`;
    sessionStorage.setItem(guestStorageKey, 'temporary guest data');
    sessionStorage.setItem('unrelated-session-data', 'keep');
    render(<WorkspaceClient user={guestFreelancer} />);

    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));

    await waitFor(() => {
      expect(mocks.setAuthUser).toHaveBeenCalledWith(null);
      expect(mocks.setStoreUser).toHaveBeenCalledWith(null);
      expect(mocks.setAuthChecked).toHaveBeenCalledWith(true);
      expect(mocks.replace).toHaveBeenCalledWith('/choose');
    });
    expect(mocks.fetch).toHaveBeenCalledWith(
      '/api/auth/logout',
      expect.objectContaining({ method: 'POST' }),
    );
    expect(sessionStorage.getItem(guestStorageKey)).toBeNull();
    expect(sessionStorage.getItem('unrelated-session-data')).toBe('keep');
  });
});
