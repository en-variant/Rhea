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
  closeClientProject: vi.fn(),
  clearClientProjectCache: vi.fn(),
  clearDesign: vi.fn(),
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
vi.mock('@/lib/client-projects', () => ({
    closeClientProject: mocks.closeClientProject,
    clearClientProjectCache: mocks.clearClientProjectCache,
}));
vi.mock('@/lib/studio/store', () => ({
    useDesignStore: { getState: () => ({ clearAll: mocks.clearDesign }) },
}));
vi.mock('@/components/freelancer/FreelancerDashboard', () => ({
  FreelancerDashboard: ({ onLogout }: { onLogout: () => Promise<void> }) => (
    <button type="button" onClick={() => void onLogout()}>
      Sign out
    </button>
  ),
}));
vi.mock('@/components/AuthenticatedWorkspace', () => ({
  default: ({ onLogout }: { onLogout: () => Promise<void> }) => (
    <button type="button" onClick={() => void onLogout()}>
      Sign out
    </button>
  ),
}));
vi.mock('@/components/ClientProjects', () => ({ default: () => null }));

const guestClient: AuthUser = {
  id: 'guest:client-1',
  name: 'Guest (Client)',
  email: 'guest@rhea.local',
  role: 'client',
  guest: true,
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.fetch.mockResolvedValue({ ok: true });
  vi.stubGlobal('fetch', mocks.fetch);
  localStorage.clear();
  sessionStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('guest workspace logout', () => {
  it('clears auth state and this guest workspace before returning to the landing page', async () => {
    localStorage.setItem('rhea-workflow-v1', 'temporary guest data');
    localStorage.setItem('rhea-design-v1', 'temporary design data');
    localStorage.setItem('unrelated-local-data', 'keep');
    sessionStorage.setItem('unrelated-session-data', 'keep');
    render(<WorkspaceClient user={guestClient} />);

    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));

    await waitFor(() => {
      expect(mocks.setAuthUser).toHaveBeenCalledWith(null);
      expect(mocks.setStoreUser).toHaveBeenCalledWith(null);
      expect(mocks.setAuthChecked).toHaveBeenCalledWith(true);
      expect(mocks.replace).toHaveBeenCalledWith('/');
      expect(mocks.closeClientProject).toHaveBeenCalledOnce();
      expect(mocks.clearClientProjectCache).toHaveBeenCalledWith(guestClient.id);
      expect(mocks.clearDesign).toHaveBeenCalledOnce();
    });
    expect(mocks.fetch).toHaveBeenCalledWith(
      '/api/auth/logout',
      expect.objectContaining({ method: 'POST' }),
    );
    expect(localStorage.getItem('rhea-workflow-v1')).toBeNull();
    expect(localStorage.getItem('rhea-design-v1')).toBeNull();
    expect(localStorage.getItem('unrelated-local-data')).toBe('keep');
    expect(sessionStorage.getItem('unrelated-session-data')).toBe('keep');
    expect(mocks.fetch).not.toHaveBeenCalled();
    expect(mocks.replace).not.toHaveBeenCalled();
  });
});
