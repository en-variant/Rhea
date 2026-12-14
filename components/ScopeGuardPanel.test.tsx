// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ScopeGuardPanel } from './ScopeGuardPanel';

const { authFetch, auth } = vi.hoisted(() => ({
  authFetch: vi.fn(),
  auth: {
    user: { id: 'client-1', role: 'client' as const, name: 'Alex Lee', email: 'client@example.test' },
  },
}));

vi.mock('@/components/auth/AuthProvider', () => ({
  useAuth: () => ({ ...auth, authFetch }),
}));

beforeEach(() => {
  authFetch.mockReset();
});
afterEach(cleanup);

describe('ScopeGuardPanel', () => {
  it('shows change creation without a baseline', async () => {
    authFetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        ok: true,
        project: { id: 'project_1', status: 'discussion', currency: 'USD', clientUserId: 'client-1', freelancerUserId: 'freelancer-1' },
        baseline: null,
        requests: [],
        totals: null,
      }),
    });
    render(<ScopeGuardPanel projectId="project_1" />);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Send change request' })).toBeEnabled());
    expect(screen.getByText('Original feature or requirement')).toBeInTheDocument();
  });

  it('does not display financial baseline fields', async () => {
    authFetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        ok: true,
        project: { id: 'project_1', status: 'discussion', currency: 'USD', clientUserId: 'client-1', freelancerUserId: 'freelancer-1' },
        baseline: {
          id: 'scope_1',
          projectId: 'project_1',
          snapshotId: 'snap_1',
          snapshotHash: 'hash',
          snapshotVersion: 1,
          snapshotState: {},
          requirements: [{ id: 'pages', label: 'Pages' }],
          currency: 'USD',
          estimateVersion: 1,
          originalEstimate: { min: 5000, max: 7000 },
          originalHours: { min: 40, max: 56 },
          status: 'approved',
          approvals: [],
          createdAt: '2026-12-14T00:00:00.000Z',
          decisionLog: [],
        },
        requests: [],
        totals: {
          originalAgreed: { hours: [40, 56], cost: [5000, 7000] },
          approvedChanges: { hours: [0, 0], cost: [0, 0] },
          currentAgreed: { hours: [40, 56], cost: [5000, 7000] },
          pendingPreview: { hours: [48, 68], cost: [6000, 8500] },
          declinedExcluded: { hours: [0, 0], cost: [0, 0] },
        },
      }),
    });
    render(<ScopeGuardPanel projectId="project_1" />);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Send change request' })).toBeEnabled());
    expect(screen.queryByText('Original estimate')).not.toBeInTheDocument();
  });
});
