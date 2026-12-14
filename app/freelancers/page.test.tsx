// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  authFetch: vi.fn(),
  snapshotQuery: '',
  snapshotReadFails: false,
  isSignedIn: true,
  freelancerName: 'Freelancer One',
  snapshot: { id: 'snap_test', ownerUserId: 'client-1', title: 'Saved cafe brief', version: 1, createdAt: '2026-12-14T00:00:00.000Z', summary: { confirmedCount: 1, pagesCount: 2, sectionsCount: 3 }, state: { projectType: 'website' } },
}));

vi.mock('@/components/auth/AuthProvider', () => ({
  useAuth: () => ({
    loading: false,
    user: mocks.isSignedIn ? {
      id: 'client-1',
      email: 'client@example.com',
      name: 'Client',
      role: 'client',
    } : null,
    authFetch: mocks.authFetch,
  }),
}));

vi.mock('next/link', () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(mocks.snapshotQuery),
}));

vi.mock('@/components/chat/SendBriefModal', () => ({
  SendBriefModal: ({ snapshotId }: { snapshotId: string | null }) => <div role="dialog">Sharing {snapshotId}</div>,
}));

import FreelancersPage from './page';

beforeEach(() => {
  mocks.freelancerName = 'Freelancer One';
  mocks.snapshotQuery = '';
  mocks.snapshotReadFails = false;
  mocks.isSignedIn = true;
  window.history.replaceState(null, '', '/freelancers');
  mocks.authFetch.mockReset();
  mocks.authFetch.mockImplementation(async (url: string) => {
    if (url === '/api/snapshots') return { ok: true, json: async () => ({ snapshots: [mocks.snapshot] }) };
    if (url === '/api/snapshots/snap_test') return mocks.snapshotReadFails
      ? { ok: false, status: 404, json: async () => ({ message: 'Snapshot not found.' }) }
      : { ok: true, json: async () => ({ snapshot: mocks.snapshot }) };
    return {
      ok: true,
      json: async () => ({
        profiles: [
          {
            userId: 'freelancer-1',
            displayName: mocks.freelancerName,
            headline: 'Designer',
            bio: '',
            industries: ['Hospitality & Food'],
            services: ['Design'],
            hourlyRate: null,
            currency: 'INR',
            availability: 'available',
            hoursPerPageOverride: null,
            location: '',
            languages: [],
            portfolio: [],
            servicePrices: [],
            isDemo: false,
          },
          {
            userId: 'freelancer-2',
            displayName: 'Engineer Two',
            headline: 'Frontend developer',
            bio: 'Builds responsive web experiences.',
            industries: ['Tech & SaaS'],
            services: ['Frontend Build'],
            hourlyRate: 45,
            currency: 'USD',
            availability: 'limited',
            hoursPerPageOverride: null,
            location: 'Remote',
            languages: ['English'],
            portfolio: [],
            servicePrices: [],
            isDemo: false,
          },
        ],
      }),
    };
  });
});

afterEach(cleanup);

describe('freelancer directory refresh', () => {
  it('keeps the comparison action available after choosing a freelancer', async () => {
    render(<FreelancersPage />);

    await screen.findByRole('heading', { name: 'Freelancer One' });
    fireEvent.click(screen.getAllByRole('button', { name: 'Compare' })[0]);

    expect(screen.getByText('Compare freelancers')).toBeInTheDocument();
    expect(screen.getByText('1/3')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Review comparison/ })).toHaveAttribute('href', '#compare');
  });

  it('searches published profiles and offers a clear-filter flow', async () => {
    render(<FreelancersPage />);

    expect(await screen.findByRole('heading', { name: 'Freelancer One' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Engineer Two' })).toBeInTheDocument();
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search freelancers' }), {
      target: { value: 'Hospitality' },
    });

    expect(screen.getByRole('heading', { name: 'Freelancer One' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Engineer Two' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(screen.getByRole('heading', { name: 'Engineer Two' })).toBeInTheDocument();
  });

  it('shares a saved brief directly without comparing freelancers', async () => {
    render(<FreelancersPage />);
    const picker = await screen.findByLabelText('Select saved brief');
    fireEvent.change(picker, { target: { value: 'snap_test' } });
    expect(await screen.findByText('Brief ready to share')).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: 'Send brief' })[0]);
    expect(screen.getByRole('dialog')).toHaveTextContent('Sharing snap_test');
    expect(screen.queryByText('Compare freelancers')).not.toBeInTheDocument();
  });

  it('opens the exact saved brief from the address bar even when the route search params are missing', async () => {
    window.history.replaceState(null, '', '/freelancers?snapshot=snap_test');
    render(<FreelancersPage />);
    expect(await screen.findByText('Brief ready to share')).toBeInTheDocument();
    fireEvent.click((await screen.findAllByRole('button', { name: 'Send brief' }))[0]);
    expect(screen.getByRole('dialog')).toHaveTextContent('Sharing snap_test');
  });

  it('uses the same owned snapshot returned by the saved briefs API if the individual route fails', async () => {
    mocks.snapshotQuery = 'snapshot=snap_test';
    mocks.snapshotReadFails = true;
    render(<FreelancersPage />);
    expect(await screen.findByText('Brief ready to share')).toBeInTheDocument();
    fireEvent.click((await screen.findAllByRole('button', { name: 'Send brief' }))[0]);
    expect(screen.getByRole('dialog')).toHaveTextContent('Sharing snap_test');
  });

  it('preserves the attached snapshot during sign-in instead of silently asking for a new brief', async () => {
    mocks.snapshotQuery = 'snapshot=snap_test';
    mocks.isSignedIn = false;
    render(<FreelancersPage />);
    expect(await screen.findByRole('link', { name: 'Sign in as client' })).toHaveAttribute(
      'href', '/login?next=%2Ffreelancers%3Fsnapshot%3Dsnap_test',
    );
    expect(screen.queryByRole('button', { name: 'Send brief' })).not.toBeInTheDocument();
  });

  it('reloads freelancer profiles when the client returns to the tab', async () => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
    render(<FreelancersPage />);

    expect(await screen.findByRole('heading', { name: 'Freelancer One' })).toBeInTheDocument();

    mocks.freelancerName = 'Updated Freelancer';
    document.dispatchEvent(new Event('visibilitychange'));

    expect(await screen.findByRole('heading', { name: 'Updated Freelancer' })).toBeInTheDocument();
    expect(mocks.authFetch.mock.calls.filter(([url]) => url === '/api/freelancers')).toHaveLength(2);
    expect(mocks.authFetch.mock.calls.filter(([url]) => url === '/api/snapshots')).toHaveLength(1);
  });
});
