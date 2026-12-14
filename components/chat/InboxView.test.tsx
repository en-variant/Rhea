// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { InboxView } from './InboxView';
import type { AuthUser } from '@/lib/auth';

const { auth, authFetch } = vi.hoisted(() => ({
  auth: {
    user: null as AuthUser | null,
    loading: true,
  },
  authFetch: vi.fn(),
}));

vi.mock('@/components/auth/AuthProvider', () => ({
  useAuth: () => ({ ...auth, authFetch }),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  auth.user = null;
  auth.loading = true;
});

describe('InboxView authentication readiness', () => {
  it('waits for the freelancer session before loading and labeling a new brief request', async () => {
    const freelancer: AuthUser = {
      id: 'freelancer-1',
      email: 'freelancer@example.test',
      name: 'Freelancer',
      role: 'freelancer',
    };
    const conversation = {
      id: 'conversation-1',
      clientUserId: 'client-1',
      clientName: 'Client',
      freelancerUserId: freelancer.id,
      freelancerName: freelancer.name,
      snapshotId: 'snapshot-1',
      status: 'requested',
      clientUnread: 0,
      freelancerUnread: 1,
      blockedBy: null,
      hiddenFor: [],
      isDemo: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const message = {
      id: 'message-1',
      conversationId: conversation.id,
      senderUserId: 'client-1',
      kind: 'brief',
      body: 'Please review this brief.',
      createdAt: new Date().toISOString(),
    };
    authFetch.mockImplementation(async (url: string) => {
      if (url === '/api/conversations') {
        return {
          ok: true,
          json: async () => ({ ok: true, conversations: [conversation] }),
        };
      }
      if (url === `/api/conversations/${conversation.id}/messages`) {
        return {
          ok: true,
          json: async () => ({
            ok: true,
            conversation,
            messages: [message],
          }),
        };
      }
      throw new Error(`Unexpected inbox request: ${url}`);
    });

    const view = render(<InboxView initialConversationId={conversation.id} />);
    expect(authFetch).not.toHaveBeenCalled();

    auth.user = freelancer;
    auth.loading = false;
    view.rerender(<InboxView initialConversationId={conversation.id} />);

    expect(await screen.findByText('New brief request awaiting your response')).toBeInTheDocument();
    expect(await screen.findByText('Please review this brief.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Accept and chat/ })).toBeInTheDocument();
    expect(screen.queryByText('Request sent — awaiting freelancer response')).toBeNull();
    expect(screen.getByRole('navigation', { name: 'Main navigation' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Find work' })).toHaveAttribute('href', '/freelancer/find-work');
    await waitFor(() => expect(authFetch).toHaveBeenCalledWith('/api/conversations'));
  });
});
