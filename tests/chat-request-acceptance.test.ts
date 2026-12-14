import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { GET as listConversations, POST as createConversation } from '@/app/api/conversations/route';
import { GET as getConversation, PATCH as updateConversation } from '@/app/api/conversations/[id]/route';
import { GET as getMessages } from '@/app/api/conversations/[id]/messages/route';
import { MemoryAuthRepo } from '@/lib/auth/repo.memory';
import { setAuthRepoForTests } from '@/lib/auth/repo';
import { getAccessCookieName } from '@/lib/auth/cookies';
import { signAccessToken } from '@/lib/auth/tokens';
import { createBriefSnapshot, _resetSnapshotMemoryForTest } from '@/lib/snapshots/repo';
import { _resetChatMemoryForTest } from '@/lib/chat/repo';
import { _resetFreelancersMemoryForTest, upsertFreelancerProfile } from '@/lib/freelancers/repo';
import { readImportedBrief } from '@/lib/freelancer';
import { createDefaultBlock } from '@/lib/studio/blocks';
import { CLEAN_MINIMAL_TOKENS, cloneTokens } from '@/lib/studio/styles';

const mongoUri = process.env.MONGODB_URI;
const repo = new MemoryAuthRepo();
const params = (id: string) => ({ params: Promise.resolve({ id }) });

const briefState = {
  projectType: 'website' as const,
  text: 'Build a site for my cafe with online ordering.',
  analysisItems: [
    { id: 'a', topicId: 'pages', label: 'confirmed' as const, quote: { start: 0, end: 15, text: 'Build a site for' }, evidence: 'Client specified site.' },
    { id: 'b', topicId: 'payments', label: 'unclear' as const, quote: { start: 0, end: 20, text: 'Build a site for my' }, blocksWork: true },
    { id: 'c', topicId: 'hosting', label: 'missing' as const },
  ],
  answers: [
    { itemId: 'b', topicId: 'payments', choice: 'A', value: 'Use Stripe', status: 'confirmed', at: '2026-01-01T00:00:00.000Z', preview: { image: 'stripe-option.png' } },
  ],
  editedBriefValues: { pages: 'Home, Menu, Checkout' },
  changeRequests: [{ id: 'scope-1', title: 'Seasonal menu', description: 'Add a seasonal menu.', impact: 'Needs confirmation', status: 'proposed', at: '2026-01-01T00:00:00.000Z' }],
  decisionLog: [{ topicId: 'payments', from: 'half', to: 'confirmed', source: 'client', at: '2026-01-01T00:00:00.000Z' }],
  design: {
    v: 2,
    seed: { hash: 'abc123', at: '2026-12-12T00:00:00.000Z', notes: ['Selected cafe visual reference.'] },
    tokens: cloneTokens(CLEAN_MINIMAL_TOKENS),
    touched: { colors: false, gradient: false, typography: false, shape: false, buttons: false, inputs: false, layout: false },
    pages: [{ id: 'p_cafe1234', name: 'Home', blocks: [createDefaultBlock('header', { starter: true }), createDefaultBlock('hero', { starter: true }), createDefaultBlock('footer', { starter: true })] }],
    activePageId: 'p_cafe1234',
    sockets: [],
    ignoredMismatches: [],
  },
};

function request(
  path: string,
  userId: string,
  role: 'client' | 'freelancer',
  method = 'GET',
  body?: unknown,
) {
  return signAccessToken({ sub: userId, role }).then((token) =>
    new NextRequest(`http://localhost:3000${path}`, {
      method,
      headers: {
        cookie: `${getAccessCookieName()}=${token}`,
        ...(method !== 'GET'
          ? {
              origin: 'http://localhost:3000',
              'content-type': 'application/json',
            }
          : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    }),
  );
}

async function createRequest(snapshotId: string) {
  const response = await createConversation(
    await request('/api/conversations', 'client-identity', 'client', 'POST', {
      freelancerUserId: 'free-identity',
      snapshotId,
      note: 'Please review this project.',
      consentConfirmed: true,
    }),
  );
  expect(response.status).toBe(201);
  return (await response.json()).conversation as { id: string };
}

beforeEach(async () => {
  delete process.env.MONGODB_URI;
  repo.clear();
  setAuthRepoForTests(repo);
  _resetChatMemoryForTest();
  _resetSnapshotMemoryForTest();
  _resetFreelancersMemoryForTest();

  await repo.createUser({
    _id: 'client-identity',
    name: 'Alex Lee',
    email: 'client@example.test',
    passwordHash: 'test',
    role: 'client',
  });
  await repo.createUser({
    _id: 'free-identity',
    name: 'Alex Lee',
    email: 'freelancer@example.test',
    passwordHash: 'test',
    role: 'freelancer',
  });
  await repo.createUser({
    _id: 'outsider-identity',
    name: 'Alex Lee',
    email: 'outsider@example.test',
    passwordHash: 'test',
    role: 'client',
  });
  await upsertFreelancerProfile('free-identity', {
    displayName: 'Alex Lee',
    headline: 'Freelance web designer',
    bio: '',
    industries: ['Hospitality & Food'],
    services: ['Full Website'],
    hourlyRate: 80,
    currency: 'USD',
    availability: 'available',
    showInDirectory: true,
    hoursPerPageOverride: null,
  });
});

afterEach(() => {
  setAuthRepoForTests(null);
  if (mongoUri !== undefined) process.env.MONGODB_URI = mongoUri;
});

describe('authenticated brief acceptance workflow', () => {
  it('sends a brief to a published legacy freelancer and exposes the request in both inboxes', async () => {
    // A merged profile may exist only in the auth repository, not freelancerProfiles.
    _resetFreelancersMemoryForTest();
    await repo.updateUserProfile('free-identity', {
      freelancerProfile: {
        headline: 'Freelance website developer',
        bio: 'Design and development for small businesses.',
        skills: ['Full Website', 'Design'],
        experienceYears: 3,
        availability: 'available',
        portfolioUrl: '',
        published: true,
      },
    });
    const created = await createBriefSnapshot('client-identity', {
      briefKey: 'legacy-handoff', title: 'Cafe ordering site', isPublic: false, state: briefState,
    });
    if (!created.ok) throw new Error(created.error);
    const conversation = await createRequest(created.snapshot.id);
    const clientInbox = await listConversations(await request('/api/conversations', 'client-identity', 'client'));
    const freelancerInbox = await listConversations(await request('/api/conversations', 'free-identity', 'freelancer'));
    expect(clientInbox.status).toBe(200);
    expect(freelancerInbox.status).toBe(200);
    expect((await clientInbox.json()).conversations).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: conversation.id, status: 'requested', snapshotId: created.snapshot.id }),
    ]));
    expect((await freelancerInbox.json()).conversations).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: conversation.id, status: 'requested', viewerCanAccept: true }),
    ]));
    const accepted = await updateConversation(
      await request('/api/conversations/' + conversation.id, 'free-identity', 'freelancer', 'PATCH', { action: 'accept' }),
      params(conversation.id),
    );
    expect(accepted.status).toBe(200);
    expect((await accepted.json()).conversation.status).toBe('accepted');
  });

  it('rejects a freelancer whose legacy profile is not published', async () => {
    _resetFreelancersMemoryForTest();
    const created = await createBriefSnapshot('client-identity', {
      briefKey: 'private-handoff', title: 'Cafe ordering site', isPublic: false, state: briefState,
    });
    if (!created.ok) throw new Error(created.error);
    const response = await createConversation(await request('/api/conversations', 'client-identity', 'client', 'POST', {
      freelancerUserId: 'free-identity', snapshotId: created.snapshot.id, consentConfirmed: true,
    }));
    expect(response.status).toBe(404);
  });

  it('creates one project per request, preserves the sent snapshot and returns server ownership', async () => {
    const snapshot = await createBriefSnapshot('client-identity', {
      briefKey: 'cafe-v1',
      title: 'Cafe ordering site',
      isPublic: false,
      state: briefState,
    });
    if (!snapshot.ok) throw new Error(snapshot.error);
    const first = await createRequest(snapshot.snapshot.id);

    const clientMessages = await getMessages(
      await request(`/api/conversations/${first.id}/messages`, 'client-identity', 'client'),
      params(first.id),
    );
    const clientData = await clientMessages.json();
    expect(clientData.viewerId).toBe('client-identity');
    expect(clientData.messages[0]).toMatchObject({
      senderUserId: 'client-identity',
      isMine: true,
      kind: 'brief',
    });

    const freelancerMessages = await getMessages(
      await request(`/api/conversations/${first.id}/messages`, 'free-identity', 'freelancer'),
      params(first.id),
    );
    const freelancerData = await freelancerMessages.json();
    expect(freelancerData.viewerId).toBe('free-identity');
    expect(freelancerData.messages[0]).toMatchObject({
      senderUserId: 'client-identity',
      isMine: false,
    });

    const clientAccept = await updateConversation(
      await request(`/api/conversations/${first.id}`, 'client-identity', 'client', 'PATCH', { action: 'accept' }),
      params(first.id),
    );
    expect(clientAccept.status).toBe(403);
    expect((await clientAccept.json()).code).toBe('forbidden');

    const freelancerWithdraw = await updateConversation(
      await request(`/api/conversations/${first.id}`, 'free-identity', 'freelancer', 'PATCH', { action: 'withdraw' }),
      params(first.id),
    );
    expect(freelancerWithdraw.status).toBe(403);

    const accept = async () => updateConversation(
      await request(`/api/conversations/${first.id}`, 'free-identity', 'freelancer', 'PATCH', { action: 'accept' }),
      params(first.id),
    );
    const accepted = await accept();
    expect(accepted.status).toBe(200);
    const firstResult = await accepted.json();
    expect(firstResult.conversation).toMatchObject({
      status: 'accepted',
      projectId: expect.stringMatching(/^project_[a-f\d]{12}$/),
    });

    const replay = await accept();
    expect(replay.status).toBe(200);
    expect((await replay.json()).projectId).toBe(firstResult.projectId);

    const projectRows = [...repo.briefs.values()].filter((brief) => {
      const state = brief.state as { sourceConversationId?: string };
      return state.sourceConversationId === first.id;
    });
    expect(projectRows).toHaveLength(1);
    const imported = readImportedBrief({
      ...projectRows[0],
      updatedAt: projectRows[0].updatedAt.toISOString(),
    });
    expect(imported?.sourceSnapshotId).toBe(snapshot.snapshot.id);
    expect(imported?.sourceSnapshotHash).toBe(snapshot.snapshot.hash);
    expect(imported?.sourceConversationId).toBe(first.id);
    expect(imported?.sourceSnapshotState).toEqual(snapshot.snapshot.state);

    const messages = await getMessages(
      await request(`/api/conversations/${first.id}/messages`, 'client-identity', 'client'),
      params(first.id),
    );
    const eventMessages = (await messages.json()).messages.filter(
      (message: { kind: string; body: string }) =>
        message.kind === 'system' && message.body.includes('accepted'),
    );
    expect(eventMessages).toHaveLength(1);

    const outsider = await getConversation(
      await request(`/api/conversations/${first.id}`, 'outsider-identity', 'client'),
      params(first.id),
    );
    expect(outsider.status).toBe(404);

    const secondSnapshot = await createBriefSnapshot('client-identity', {
      briefKey: 'shop-v1',
      title: 'Online shop',
      isPublic: false,
      state: { ...briefState, text: 'Build a separate online shop.' },
    });
    if (!secondSnapshot.ok) throw new Error(secondSnapshot.error);
    const second = await createRequest(secondSnapshot.snapshot.id);
    const secondAccept = await updateConversation(
      await request(`/api/conversations/${second.id}`, 'free-identity', 'freelancer', 'PATCH', { action: 'accept' }),
      params(second.id),
    );
    expect((await secondAccept.json()).projectId).not.toBe(firstResult.projectId);
  });
});
