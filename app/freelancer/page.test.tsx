import { describe, expect, it, vi } from 'vitest';

const { connectionMock, requireSessionOrRefreshMock } = vi.hoisted(() => ({
  connectionMock: vi.fn<() => Promise<void>>(),
  requireSessionOrRefreshMock: vi.fn(),
}));

vi.mock('next/server', () => ({ connection: connectionMock }));
vi.mock('@/lib/auth/session', () => ({
  requireSessionOrRefresh: requireSessionOrRefreshMock,
}));
vi.mock('@/components/auth/RoleRefusal', () => ({
  RoleRefusal: ({ requiredRole }: { requiredRole: string }) => `Refused:${requiredRole}`,
}));
vi.mock('@/components/freelancer/FreelancerHome', () => ({
  FreelancerHome: ({ user }: { user: { id: string } }) => `Home:${user.id}`,
}));

import FreelancerHomePage from '@/app/(freelancer)/freelancer/page';

describe('FreelancerHomePage', () => {
  it('renders FreelancerHome for freelancer accounts and refuses clients', async () => {
    connectionMock.mockResolvedValue(undefined);

    requireSessionOrRefreshMock.mockResolvedValueOnce({
      id: 'fl-1',
      email: 'fl@example.test',
      name: 'Freelancer',
      role: 'freelancer',
    });
    const allowed = await FreelancerHomePage();
    expect(allowed.props.user.id).toBe('fl-1');

    requireSessionOrRefreshMock.mockResolvedValueOnce({
      id: 'cl-1',
      email: 'cl@example.test',
      name: 'Client',
      role: 'client',
    });
    const refused = await FreelancerHomePage();
    expect(refused.props.requiredRole).toBe('freelancer');
  });
});
