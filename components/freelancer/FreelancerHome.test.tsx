// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FreelancerHome } from './FreelancerHome';
import type { FreelancerProfileRecord } from '@/lib/freelancers/schema';
import type { AuthUser } from '@/lib/auth';

const { authFetch } = vi.hoisted(() => ({ authFetch: vi.fn() }));

vi.mock('@/components/auth/AuthProvider', () => ({
  useAuth: () => ({ authFetch }),
}));

const profile: FreelancerProfileRecord = {
  displayName: 'Alex Designer',
  headline: 'Website designer',
  bio: 'I build thoughtful websites.',
  industries: ['Tech & SaaS'],
  services: ['Full Website', 'Design'],
  hourlyRate: 50,
  currency: 'USD',
  availability: 'available',
  showInDirectory: true,
  hoursPerPageOverride: null,
  location: 'Remote',
  languages: ['English'],
  portfolio: [],
  servicePrices: [],
  userId: 'freelancer-1',
  isDemo: false,
  updatedAt: '2025-01-01T00:00:00.000Z',
};

const user: AuthUser = {
  id: 'freelancer-1',
  email: 'alex@example.test',
  name: 'Alex',
  role: 'freelancer',
};

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('FreelancerHome', () => {
  it('shows suggested work and an obvious inbox link without a profile setup card when complete', async () => {
    const responses: Record<string, unknown> = {
      '/api/freelancers/me': { profile },
      '/api/jobs': {
        jobs: [{
          id: 'job-1',
          clientUserId: 'client-1',
          snapshotId: 'snapshot-1',
          title: 'SaaS website redesign',
          summary: 'Refresh the marketing website with a modern visual system and clear product pages.',
          projectType: 'Website design',
          scope: 'Design and build responsive pages.',
          timeline: '4 weeks',
          briefVersion: 1,
          status: 'open',
          createdAt: '2025-01-01T00:00:00.000Z',
          updatedAt: '2025-01-01T00:00:00.000Z',
        }],
      },
      '/api/proposals': { proposals: [] },
      '/api/projects': { projects: [] },
      '/api/conversations': { conversations: [], unreadTotal: 2 },
    };
    authFetch.mockImplementation(async (url: string) => ({
      ok: true,
      json: async () => responses[url],
    }));

    render(<FreelancerHome user={user} />);

    expect(await screen.findByRole('heading', { name: 'Projects that fit your skills' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Welcome, Alex!' })).toBeInTheDocument();
    expect(screen.getByText('SaaS website redesign')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Set up your profile' })).not.toBeInTheDocument();
    expect(screen.queryByText(/Step [23]/)).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Your work at a glance' })).toBeInTheDocument();
    expect(
      screen.getByRole('region', { name: 'Your work at a glance' }).compareDocumentPosition(
        screen.getByRole('heading', { name: 'Projects that fit your skills' }),
      ) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Open messages' })).toHaveAttribute('href', '/inbox');
    expect(screen.getByText('You have 2 unread messages from clients.')).toBeInTheDocument();
  });

  it('refreshes project counts when the freelancer returns to the home tab', async () => {
    const responses: Record<string, unknown> = {
      '/api/freelancers/me': { profile },
      '/api/jobs': { jobs: [] },
      '/api/proposals': { proposals: [] },
      '/api/projects': { projects: [] },
      '/api/conversations': { conversations: [], unreadTotal: 0 },
    };
    authFetch.mockImplementation(async (url: string) => ({
      ok: true,
      json: async () => responses[url],
    }));

    render(<FreelancerHome user={user} />);
    const summary = await screen.findByRole('region', { name: 'Your work at a glance' });
    expect(within(summary).getAllByText('0')).toHaveLength(3);

    responses['/api/projects'] = {
      projects: [{
        id: 'project-1',
        jobId: 'job-1',
        snapshotId: 'snapshot-1',
        clientUserId: 'client-1',
        freelancerUserId: user.id,
        proposalId: 'proposal-1',
        status: 'discussion',
        revisionRound: 0,
        createdAt: '2025-01-01T00:00:00.000Z',
        updatedAt: '2025-01-01T00:00:00.000Z',
      }],
    };
    fireEvent.focus(window);

    await waitFor(() => {
      expect(within(summary).getAllByText('1')).toHaveLength(1);
    });
  });

  it('counts accepted inbox briefs as active work and refreshes them on focus', async () => {
    const responses: Record<string, unknown> = {
      '/api/freelancers/me': { profile },
      '/api/jobs': { jobs: [] },
      '/api/proposals': { proposals: [] },
      '/api/projects': { projects: [] },
      '/api/conversations': { conversations: [], unreadTotal: 0 },
    };
    authFetch.mockImplementation(async (url: string) => ({
      ok: true,
      json: async () => responses[url],
    }));

    render(<FreelancerHome user={user} />);
    const summary = await screen.findByRole('region', { name: 'Your work at a glance' });
    expect(within(summary).getAllByText('0')).toHaveLength(3);

    responses['/api/conversations'] = {
      conversations: [{
        id: 'conversation-1',
        clientUserId: 'client-1',
        clientName: 'Chandan H',
        freelancerUserId: user.id,
        freelancerName: 'Alex Designer',
        snapshotId: 'snapshot-1',
        status: 'accepted',
        clientUnread: 0,
        freelancerUnread: 0,
        hiddenFor: [],
        isDemo: false,
        createdAt: '2025-01-01T00:00:00.000Z',
        updatedAt: '2025-01-01T00:00:00.000Z',
      }],
      unreadTotal: 0,
    };
    fireEvent.focus(window);

    await waitFor(() => {
      expect(within(summary).getAllByText('1')).toHaveLength(1);
    });
  });
});
