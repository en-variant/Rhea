// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FreelancerShell } from './FreelancerShell';
import type { AuthUser } from '@/lib/auth';

vi.mock('next/navigation', () => ({
  usePathname: () => '/freelancer',
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
}));

vi.mock('@/components/auth/AuthProvider', () => ({
  useAuth: () => ({ authFetch: vi.fn(), setUser: vi.fn() }),
}));

vi.mock('@/components/NotificationCenter', () => ({
  NotificationCenter: () => null,
}));

vi.mock('@/components/anim/ThreeBackdrop', () => ({
  ThreeBackdrop: () => null,
}));

const user: AuthUser = {
  id: 'freelancer-1',
  email: 'freelancer@example.test',
  name: 'Freelancer',
  role: 'freelancer',
};

afterEach(cleanup);

describe('FreelancerShell navigation', () => {
  it('links to My proposals from freelancer navigation', () => {
    render(
      <FreelancerShell user={user}>
        <div>Workspace</div>
      </FreelancerShell>,
    );

    expect(screen.getByRole('link', { name: 'My proposals' })).toHaveAttribute(
      'href',
      '/freelancer/proposals',
    );
    expect(screen.getByRole('navigation', { name: 'Freelancer navigation' })).toContainElement(
      screen.getByRole('link', { name: 'My proposals' }),
    );
  });
});
