// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { FindWorkView, FreelancerProposalsView, ProjectsView } from '@/components/MarketplaceViews';
import { createConversationRequest, sendMessageInConversation } from '@/lib/chat/repo';
import { listNotifications } from '@/lib/marketplace/repo';
import { createBriefSnapshot } from '@/lib/snapshots/repo';
import { upsertFreelancerProfile } from '@/lib/freelancers/repo';

const { authFetchMock } = vi.hoisted(() => ({
  authFetchMock: vi.fn(),
}));

vi.mock('@/components/auth/AuthProvider', () => ({
  useAuth: () => ({ authFetch: authFetchMock }),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('Phase 3 & 4: FindWork proposal sync & chat notifications', () => {
  it('refreshes freelancer projects when the projects page regains focus', async () => {
    let projectLoadCount = 0;
    const project = {
      id: 'project_1',
      jobId: 'job_1',
      snapshotId: 'snapshot_1',
      clientUserId: 'client_1',
      freelancerUserId: 'freelancer_1',
      proposalId: 'proposal_1',
      status: 'discussion',
      revisionRound: 0,
      createdAt: '2026-12-14T10:00:00.000Z',
      updatedAt: '2026-12-14T10:00:00.000Z',
    };
    authFetchMock.mockImplementation(async (url: string) => {
      if (url === '/api/projects') {
        projectLoadCount += 1;
        return {
          ok: true,
          json: async () => ({ projects: projectLoadCount === 1 ? [] : [project] }),
        };
      }
      if (url === '/api/conversations') {
        return { ok: true, json: async () => ({ conversations: [] }) };
      }
      return { ok: false, json: async () => ({}) };
    });

    render(<ProjectsView />);
    expect(await screen.findByText('No accepted projects yet')).toBeInTheDocument();

    fireEvent.focus(window);

    expect(await screen.findByText('discussion')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Open full brief/ })).toHaveAttribute('href', '/brief/snapshot_1/print');
  });

  it('shows an accepted inbox brief on the freelancer projects page', async () => {
    const conversation = {
      id: 'conversation_1',
      clientUserId: 'client_1',
      clientName: 'Chandan H',
      freelancerUserId: 'freelancer_1',
      freelancerName: 'Asha',
      snapshotId: 'snapshot_1',
      status: 'accepted',
      clientUnread: 0,
      freelancerUnread: 0,
      hiddenFor: [],
      isDemo: false,
      createdAt: '2026-12-14T10:00:00.000Z',
      updatedAt: '2026-12-14T10:00:00.000Z',
    };
    authFetchMock.mockImplementation(async (url: string) => {
      if (url === '/api/projects') {
        return { ok: true, json: async () => ({ projects: [] }) };
      }
      if (url === '/api/conversations') {
        return { ok: true, json: async () => ({ conversations: [conversation] }) };
      }
      return { ok: false, json: async () => ({}) };
    });

    render(<ProjectsView />);

    expect(await screen.findByRole('heading', { name: 'Brief from Chandan H' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Open full brief/ })).toHaveAttribute('href', '/brief/snapshot_1/print');
    expect(screen.getByRole('link', { name: /Open conversation/ })).toHaveAttribute('href', '/inbox/conversation_1');
  });

  it('updates Find work job card immediately after submitting a proposal', async () => {
    const job = {
      id: 'job_1',
      clientUserId: 'cl-1',
      snapshotId: 'snap_1',
      title: 'Bakery Website Build',
      summary: 'Need a 5-page website with menu, gallery, and contact form.',
      projectType: 'website',
      scope: '5 pages, Menu, Contact',
      timeline: '3 weeks',
      briefVersion: 1,
      status: 'open',
      createdAt: '2026-12-14T10:00:00.000Z',
      updatedAt: '2026-12-14T10:00:00.000Z',
    };

    const completeProfile = {
      userId: 'fl-1',
      displayName: 'Asha',
      headline: 'Web designer',
      bio: 'Clean websites for local shops.',
      location: 'Bengaluru',
      languages: ['English'],
      industries: ['Hospitality & Food'],
      services: ['Full Website'],
      hourlyRate: 1500,
      currency: 'INR',
      availability: 'available',
      showInDirectory: true,
      hoursPerPageOverride: null,
      portfolio: [],
      servicePrices: [],
      isDemo: false,
      updatedAt: '',
    };

    authFetchMock.mockImplementation(async (url: string, init?: RequestInit) => {
      if (url === '/api/jobs') return { ok: true, json: async () => ({ jobs: [job] }) };
      if (url === '/api/proposals' && (!init?.method || init.method === 'GET')) {
        return { ok: true, json: async () => ({ proposals: [] }) };
      }
      if (url === '/api/freelancers/me') {
        return { ok: true, json: async () => ({ profile: completeProfile }) };
      }
      if (url === '/api/proposals' && init?.method === 'POST') {
        const body = JSON.parse(init.body as string);
        return {
          ok: true,
          json: async () => ({
            ok: true,
            proposal: {
              id: 'prop_1',
              jobId: body.jobId,
              clientUserId: 'cl-1',
              freelancerUserId: 'fl-1',
              freelancerName: 'Asha',
              price: body.price,
              currency: body.currency,
              timeline: body.timeline,
              message: body.message,
              portfolioLinks: [],
              status: 'submitted',
              createdAt: '2026-12-14T10:05:00.000Z',
              updatedAt: '2026-12-14T10:05:00.000Z',
            },
          }),
        };
      }
      return { ok: false, json: async () => ({}) };
    });

    render(<FindWorkView />);

    expect(await screen.findByText('Bakery Website Build')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Submit proposal' }));

    fireEvent.change(screen.getByLabelText(/Quote price/i), { target: { value: '28000' } });
    fireEvent.change(screen.getByLabelText(/Message to client/i), {
      target: { value: 'I can build your bakery website in 3 weeks with a clear menu.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Send proposal' }));

    await waitFor(() => {
      expect(screen.getByText(/Proposal submitted \(INR 28,000\)/)).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: 'View in My proposals' })).toBeInTheDocument();
  });

  it('shows a visible error when withdrawing a freelancer proposal fails', async () => {
    authFetchMock.mockImplementation(async (url: string, init?: RequestInit) => {
      if (url === '/api/proposals' && !init?.method) {
        return {
          ok: true,
          json: async () => ({
            proposals: [
              {
                id: 'prop_1',
                jobId: 'job_1',
                clientUserId: 'client_1',
                freelancerUserId: 'freelancer_1',
                freelancerName: 'Asha',
                price: 28000,
                currency: 'INR',
                timeline: '3 weeks',
                message: 'I can build the requested site and deliver it in three weeks.',
                portfolioLinks: [],
                status: 'submitted',
                createdAt: '',
                updatedAt: '',
              },
            ],
          }),
        };
      }
      if (init?.method === 'PATCH') throw new Error('offline');
      return { ok: false, json: async () => ({}) };
    });

    render(<FreelancerProposalsView />);
    fireEvent.click(await screen.findByRole('button', { name: 'Withdraw proposal' }));

    expect(
      await screen.findByText('Network error withdrawing proposal. Please retry.'),
    ).toBeTruthy();
  });

  it('creates an in-app notification for the recipient when a chat message is sent', async () => {
    await upsertFreelancerProfile('fl-chat-1', {
      displayName: 'Raziq',
      headline: 'Developer',
      bio: 'Websites',
      industries: ['Tech & SaaS'],
      services: ['Full Website'],
      hourlyRate: 1200,
      currency: 'INR',
      availability: 'available',
      showInDirectory: true,
      hoursPerPageOverride: null,
      location: 'Pune',
      languages: ['English'],
      portfolio: [],
      servicePrices: [],
    });

    const snap = await createBriefSnapshot('cl-chat-1', {
      briefKey: 'bk-chat',
      title: 'Test Brief',
      isPublic: false,
      state: {
        projectType: 'website',
        text: 'Build a simple website with contact page.',
        analysisItems: [],
        answers: [],
        editedBriefValues: {},
        design: null,
      },
    });
    expect(snap.ok).toBe(true);
    if (!snap.ok) return;

    const conv = await createConversationRequest({
      clientUserId: 'cl-chat-1',
      clientName: 'Client Chat',
      freelancerUserId: 'fl-chat-1',
      freelancerName: 'Raziq',
      snapshotId: snap.snapshot.id,
      note: 'Interested in working together on this brief.',
      isDemo: false,
    });
    expect(conv.ok).toBe(true);
    if (!conv.ok) return;

    const sent = await sendMessageInConversation(
      conv.conversation.id,
      'cl-chat-1',
      'Hello Raziq, when can you start?',
    );
    expect(sent.ok).toBe(true);

    const flNotifs = await listNotifications('fl-chat-1');
    expect(flNotifs.some((n) => n.type === 'message' && n.body.includes('Hello Raziq'))).toBe(true);
  });
});
