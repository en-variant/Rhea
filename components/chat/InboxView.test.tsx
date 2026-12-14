// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { InboxView } from './InboxView';
import type { AuthUser } from '@/lib/auth';
import type { ConversationRecord, MessageRecord } from '@/lib/chat/schema';

const { authFetch, auth } = vi.hoisted(() => ({
  authFetch: vi.fn(),
  auth: { user: null as AuthUser | null },
}));

vi.mock('@/components/auth/AuthProvider', () => ({
  useAuth: () => ({ ...auth, authFetch }),
}));
vi.mock('@/components/studio/ReadOnlyStudio', () => ({
  ReadOnlyStudio: () => null,
}));

const now = new Date().toISOString();
const user: AuthUser = {
  id: 'client_1',
  role: 'client',
  email: 'client@example.com',
  name: 'Client',
};
const conversations: Array<ConversationRecord & {
  projectTitle: string;
  lastMessage: { id: string; senderUserId: string; kind: 'text'; body: string; createdAt: string };
}> = [
  {
    id: 'conv_cafe',
    clientUserId: 'client_1',
    clientName: 'Client',
    freelancerUserId: 'free_1',
    freelancerName: 'Avery Quinn',
    snapshotId: 'snap_cafe',
    status: 'accepted',
    clientUnread: 2,
    freelancerUnread: 0,
    hiddenFor: [],
    isDemo: false,
    createdAt: now,
    updatedAt: now,
    projectTitle: 'Cafe redesign',
    lastMessage: { id: 'last_cafe', senderUserId: 'free_1', kind: 'text', body: 'The menu is ready', createdAt: now },
  },
  {
    id: 'conv_mobile',
    clientUserId: 'client_1',
    clientName: 'Client',
    freelancerUserId: 'free_1',
    freelancerName: 'Avery Quinn',
    snapshotId: 'snap_mobile',
    status: 'requested',
    clientUnread: 0,
    freelancerUnread: 1,
    hiddenFor: [],
    isDemo: false,
    createdAt: now,
    updatedAt: now,
    projectTitle: 'Mobile launch',
    lastMessage: { id: 'last_mobile', senderUserId: 'client_1', kind: 'text', body: 'Brief shared', createdAt: now },
  },
];
const messages: MessageRecord[] = [{
  id: 'msg_cafe',
  conversationId: 'conv_cafe',
  senderUserId: 'free_1',
  kind: 'text',
  body: 'The menu is ready',
  createdAt: now,
}];

function response(data: unknown, ok = true) {
  return { ok, status: ok ? 200 : 500, json: async () => data };
}

beforeEach(() => {
  auth.user = user;
  authFetch.mockReset();
  authFetch.mockImplementation(async (url: string, init?: RequestInit) => {
    if (url === '/api/conversations') return response({ ok: true, conversations });
    if (url === '/api/conversations/conv_cafe/messages' || url.startsWith('/api/conversations/conv_cafe/messages?')) {
      if (init?.method === 'POST') {
        return response({ ok: true, message: { ...messages[0], id: 'msg_sent', senderUserId: user.id, body: JSON.parse(String(init.body)).body } });
      }
      return response({ ok: true, conversation: conversations[0], messages });
    }
    if (url === '/api/snapshots/snap_cafe') {
      return response({
        ok: true,
        snapshot: {
          id: 'snap_cafe',
          title: 'Cafe redesign',
          version: 2,
          summary: { confirmedCount: 3, unclearCount: 1, missingCount: 2 },
          state: { projectType: 'website', text: 'Build a cafe website and menu.', design: null },
        },
      });
    }
    return response({ ok: false, message: 'Not found' }, false);
  });
});

afterEach(cleanup);

describe('InboxView project-aware experience', () => {
  it('distinguishes projects and filters by unread or search query', async () => {
    render(<InboxView />);
    expect(await screen.findByText('Cafe redesign')).toBeInTheDocument();
    expect(screen.getByText('Mobile launch')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Unread/ }));
    expect(screen.getByText('Cafe redesign')).toBeInTheDocument();
    expect(screen.queryByText('Mobile launch')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'All' }));
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search conversations' }), {
      target: { value: 'mobile launch' },
    });
    expect(screen.getByText('Mobile launch')).toBeInTheDocument();
    expect(screen.queryByText('Cafe redesign')).not.toBeInTheDocument();
  });

  it('opens a project thread and loads authorized project details in the panel', async () => {
    render(<InboxView />);
    fireEvent.click(await screen.findByRole('button', { name: /Cafe redesign/ }));
    expect(await screen.findByText('The menu is ready')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Project information' }));
    expect(await screen.findByText('Build a cafe website and menu.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Open original brief/ })).toHaveAttribute('href', '/brief/snap_cafe/print');
  });

  it('requires a freelancer to review the full brief before accepting a request', async () => {
    const freelancer: AuthUser = { ...user, id: 'free_1', role: 'freelancer' };
    const request = {
      ...conversations[1],
      viewerCanAccept: true,
    };
    auth.user = freelancer;
    authFetch.mockImplementation(async (url: string, init?: RequestInit) => {
      if (url === '/api/conversations') return response({ ok: true, conversations: [request] });
      if (url === '/api/conversations/conv_mobile/messages' || url.startsWith('/api/conversations/conv_mobile/messages?')) {
        return response({ ok: true, conversation: request, messages: [] });
      }
      if (url === '/api/snapshots/snap_mobile') {
        return response({
          ok: true,
          snapshot: {
            id: 'snap_mobile',
            title: 'Mobile launch',
            version: 1,
            summary: { confirmedCount: 1, unclearCount: 0, missingCount: 0, pagesCount: 0, sectionsCount: 0, photosCount: 0 },
            state: {
              projectType: 'website',
              text: 'Build a mobile launch website with a product catalogue.',
              analysisItems: [{
                id: 'catalogue',
                topicId: 'Catalogue',
                label: 'confirmed',
                quote: { start: 0, end: 9, text: 'product catalogue' },
                evidence: 'Include product browsing.',
              }],
              answers: [{ itemId: 'catalogue', value: 'Home and product detail pages' }],
              editedBriefValues: { platform: 'Shopify' },
              design: null,
            },
          },
        });
      }
      if (url === '/api/conversations/conv_mobile' && init?.method === 'PATCH') {
        return response({ ok: true, conversation: { ...request, status: 'accepted', projectId: 'project_123456789abc' } });
      }
      return response({ ok: false }, false);
    });

    render(<InboxView initialConversationId="conv_mobile" />);
    expect(await screen.findByText('Build a mobile launch website with a product catalogue.')).toBeInTheDocument();
    expect(screen.getByText('Include product browsing.')).toBeInTheDocument();
    expect(screen.getByText('Home and product detail pages')).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: 'Close project information' }).at(-1)!);
    const accept = screen.getByRole('button', { name: 'Accept request' });
    expect(accept).toBeEnabled();
    fireEvent.click(accept);
    expect(screen.getByText('Please review and confirm the project requirements before accepting this request.')).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: /I reviewed the original request/ })).not.toBeChecked();
    expect(authFetch).not.toHaveBeenCalledWith(
      '/api/conversations/conv_mobile',
      expect.objectContaining({ method: 'PATCH' }),
    );

    fireEvent.click(screen.getByRole('checkbox', { name: /I reviewed the original request/ }));
    expect(accept).toBeEnabled();
    fireEvent.click(screen.getAllByRole('button', { name: 'Close project information' }).at(-1)!);
    fireEvent.click(accept);
    await waitFor(() => expect(authFetch).toHaveBeenCalledWith(
      '/api/conversations/conv_mobile',
      expect.objectContaining({ method: 'PATCH' }),
    ));
    const estimator = await screen.findByRole('link', { name: 'Open in estimator' });
    expect(estimator).toHaveAttribute('href', '/freelancer/projects/estimator#received=snap_mobile&conversation=conv_mobile&project=project_123456789abc');
    // A list response started before acceptance must not restore the requested state.
    document.dispatchEvent(new Event('visibilitychange'));
    await waitFor(() => expect(screen.getByRole('link', { name: 'Open in estimator' })).toBeInTheDocument());
  });

  it('sends from the composer with Enter and retains the returned message', async () => {
    render(<InboxView initialConversationId="conv_cafe" />);
    const composer = await screen.findByRole('textbox', { name: 'Message' });
    fireEvent.change(composer, { target: { value: 'Next update tomorrow' } });
    fireEvent.keyDown(composer, { key: 'Enter', shiftKey: false });
    expect(await screen.findByText('Next update tomorrow')).toBeInTheDocument();
    await waitFor(() => expect(authFetch).toHaveBeenCalledWith(
      '/api/conversations/conv_cafe/messages',
      expect.objectContaining({ method: 'POST' }),
    ));
  });
});
