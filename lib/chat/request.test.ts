import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  _resetChatMemoryForTest,
  conversationForViewer,
  createConversationRequest,
  getConversationForParticipant,
  updateConversationAction,
} from './repo';

const mongoUri = process.env.MONGODB_URI;

async function createRequest() {
  const result = await createConversationRequest({
    clientUserId: 'client-request',
    clientName: 'Alex Lee',
    freelancerUserId: 'freelancer-request',
    freelancerName: 'Alex Lee',
    snapshotId: 'snap_request',
    note: 'Please review.',
    isDemo: false,
  });
  if (!result.ok) throw new Error(result.error);
  return result.conversation;
}

beforeEach(() => {
  delete process.env.MONGODB_URI;
  _resetChatMemoryForTest();
});

afterEach(() => {
  if (mongoUri !== undefined) process.env.MONGODB_URI = mongoUri;
});

describe('conversation request permissions', () => {
  it('stores server-side request participants and exposes viewer-specific actions', async () => {
    const conversation = await createRequest();
    expect(conversation.senderId).toBe('client-request');
    expect(conversation.recipientId).toBe('freelancer-request');
    expect(conversationForViewer(conversation, 'client-request')).toMatchObject({
      viewerCanWithdraw: true,
      viewerCanAccept: false,
      viewerCanDecline: false,
    });
    expect(conversationForViewer(conversation, 'freelancer-request')).toMatchObject({
      viewerCanWithdraw: false,
      viewerCanAccept: true,
      viewerCanDecline: true,
    });
  });

  it('denies sender/outsider acceptance, recipient withdrawal, and outsider reads', async () => {
    const conversation = await createRequest();
    expect(await updateConversationAction(conversation.id, 'client-request', 'accept')).toMatchObject({
      ok: false,
      status: 403,
    });
    expect(await updateConversationAction(conversation.id, 'freelancer-request', 'withdraw')).toMatchObject({
      ok: false,
      status: 403,
    });
    expect(await updateConversationAction(conversation.id, 'outsider', 'accept')).toMatchObject({
      ok: false,
      status: 404,
    });
    expect(await getConversationForParticipant(conversation.id, 'outsider')).toMatchObject({
      ok: false,
      status: 404,
    });
  });

  it('allows only the recipient to accept once and treats concurrent retries idempotently', async () => {
    const conversation = await createRequest();
    const results = await Promise.all([
      updateConversationAction(conversation.id, 'freelancer-request', 'accept'),
      updateConversationAction(conversation.id, 'freelancer-request', 'accept'),
    ]);

    expect(results.every((result) => result.ok)).toBe(true);
    const stored = await getConversationForParticipant(conversation.id, 'client-request');
    expect(stored.ok && stored.conversation.status).toBe('accepted');
    expect(await updateConversationAction(conversation.id, 'freelancer-request', 'decline')).toMatchObject({
      ok: false,
      status: 409,
    });
  });

  it('allows only the sender to withdraw a pending request', async () => {
    const conversation = await createRequest();
    const withdrawn = await updateConversationAction(conversation.id, 'client-request', 'withdraw');
    expect(withdrawn.ok && withdrawn.conversation.status).toBe('withdrawn');
    expect(await updateConversationAction(conversation.id, 'client-request', 'withdraw')).toMatchObject({
      ok: false,
      status: 409,
    });
  });
});
