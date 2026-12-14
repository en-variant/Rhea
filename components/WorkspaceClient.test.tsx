// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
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

describe('freelancer workspace routing', () => {
  it('shows freelancer accounts the client-area access restriction instead of a client sign-out control', async () => {
    const guestStorageKey = `rhea-freelancer-guest:${guestFreelancer.id}`;
    sessionStorage.setItem(guestStorageKey, 'temporary guest data');
    sessionStorage.setItem('unrelated-session-data', 'keep');
    render(<WorkspaceClient user={guestFreelancer} />);
    expect(screen.getByRole('heading', { name: 'This area is for client accounts' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to freelancer home' })).toHaveAttribute('href', '/freelancer');
    expect(screen.queryByRole('button', { name: 'Sign out' })).not.toBeInTheDocument();
    expect(sessionStorage.getItem(guestStorageKey)).toBe('temporary guest data');
    expect(sessionStorage.getItem('unrelated-session-data')).toBe('keep');
    expect(mocks.fetch).not.toHaveBeenCalled();
    expect(mocks.replace).not.toHaveBeenCalled();
  });
});
