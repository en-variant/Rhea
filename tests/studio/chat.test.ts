import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  _resetChatMemoryForTest,
  createConversationRequest,
  getConversationForParticipant,
  listConversationsForUser,
  listMessagesForParticipant,
  sendMessageInConversation,
  updateConversationAction,
} from '@/lib/chat/repo';

describe('Spec 5 H-I, K: Brief requests, inbox, and chat security', () => {
  const originalMongo = process.env.MONGODB_URI;

  beforeEach(() => {
    delete process.env.MONGODB_URI;
    _resetChatMemoryForTest();
  });

  afterEach(() => {
    if (originalMongo !== undefined) process.env.MONGODB_URI = originalMongo;
  });

  it('creates request, blocks duplicates and >3 per brief, allows accept/chat, and blocks strangers (403)', async () => {
    const c1 = await createConversationRequest({
      clientUserId: 'client_1',
      clientName: 'Client One',
      freelancerUserId: 'free_1',
      freelancerName: 'Freelancer One',
      snapshotId: 'snap_1',
      note: 'Hello, can you help?',
      isDemo: false,
    });
    expect(c1.ok).toBe(true);
    if (!c1.ok) return;

    // Duplicate blocked
    const dup = await createConversationRequest({
      clientUserId: 'client_1',
      clientName: 'Client One',
      freelancerUserId: 'free_1',
      freelancerName: 'Freelancer One',
      snapshotId: 'snap_1',
      note: 'Again',
      isDemo: false,
    });
    expect(dup.ok).toBe(false);

    // 2nd and 3rd succeed; 4th blocked
    expect(
      (
        await createConversationRequest({
          clientUserId: 'client_1',
          clientName: 'Client One',
          freelancerUserId: 'free_2',
          freelancerName: 'Freelancer Two',
          snapshotId: 'snap_1',
          note: '',
          isDemo: false,
        })
      ).ok,
    ).toBe(true);
    expect(
      (
        await createConversationRequest({
          clientUserId: 'client_1',
          clientName: 'Client One',
          freelancerUserId: 'free_3',
          freelancerName: 'Freelancer Three',
          snapshotId: 'snap_1',
          note: '',
          isDemo: false,
        })
      ).ok,
    ).toBe(true);
    const over3 = await createConversationRequest({
      clientUserId: 'client_1',
      clientName: 'Client One',
      freelancerUserId: 'free_4',
      freelancerName: 'Freelancer Four',
      snapshotId: 'snap_1',
      note: '',
      isDemo: false,
    });
    expect(over3.ok).toBe(false);

    // Stranger cannot read
    const stranger = await getConversationForParticipant(c1.conversation.id, 'stranger_1');
    expect(stranger.ok).toBe(false);
    if (!stranger.ok) expect(stranger.status).toBe(403);

    // Freelancer accepts and sends message
    const accepted = await updateConversationAction(c1.conversation.id, 'free_1', 'accept');
    expect(accepted.ok).toBe(true);

    const sent = await sendMessageInConversation(
      c1.conversation.id,
      'free_1',
      'Happy to help! <script>alert(1)</script>',
    );
    expect(sent.ok).toBe(true);

    // Client reads messages -> unread clears
    const msgs = await listMessagesForParticipant(c1.conversation.id, 'client_1');
    expect(msgs.ok).toBe(true);
    if (msgs.ok) {
      expect(msgs.messages.length).toBe(2);
    }
    const inbox = await listConversationsForUser('client_1');
    const row = inbox.conversations.find((c) => c.id === c1.conversation.id);
    expect(row?.clientUnread).toBe(0);
  });

  it('enforces 20/min rate limit (429), block -> read-only (403), and withdraw hides from freelancer', async () => {
    const c1 = await createConversationRequest({
      clientUserId: 'client_a',
      clientName: 'Client A',
      freelancerUserId: 'free_a',
      freelancerName: 'Free A',
      snapshotId: 'snap_a',
      note: 'Hi',
      isDemo: false,
    });
    expect(c1.ok).toBe(true);
    if (!c1.ok) return;

    // Withdraw before accept -> disappears from freelancer inbox
    await updateConversationAction(c1.conversation.id, 'client_a', 'withdraw');
    const freeInbox = await listConversationsForUser('free_a');
    expect(freeInbox.conversations).toHaveLength(0);

    // New conversation for rate limit & block
    const c2 = await createConversationRequest({
      clientUserId: 'client_b',
      clientName: 'Client B',
      freelancerUserId: 'free_b',
      freelancerName: 'Free B',
      snapshotId: 'snap_b',
      note: 'Hi',
      isDemo: false,
    });
    expect(c2.ok).toBe(true);
    if (!c2.ok) return;

    for (let i = 0; i < 20; i++) {
      const r = await sendMessageInConversation(c2.conversation.id, 'client_b', `msg ${i}`);
      expect(r.ok).toBe(true);
    }
    const limited = await sendMessageInConversation(c2.conversation.id, 'client_b', 'over');
    expect(limited.ok).toBe(false);
    if (!limited.ok) {
      expect(limited.status).toBe(429);
      expect(limited.retryAfterSeconds).toBeGreaterThan(0);
    }

    // Block -> read-only
    await updateConversationAction(c2.conversation.id, 'free_b', 'block');
    const afterBlock = await sendMessageInConversation(c2.conversation.id, 'client_b', 'blocked');
    expect(afterBlock.ok).toBe(false);
    if (!afterBlock.ok) expect(afterBlock.status).toBe(403);
  });
});

it('shares a private snapshot with the actual recipient and not a stranger', async () => {
  const { createBriefSnapshot, getBriefSnapshotById } = await import('@/lib/snapshots/repo');
  const { receivedBriefArchive } = await import('@/lib/received-brief');
  const original = process.env.MONGODB_URI;
  delete process.env.MONGODB_URI;
  try {
    const snapshot = await createBriefSnapshot('handoff-client', {
      briefKey:'handoff', title:'Cafe request', isPublic:false,
      state:{projectType:'website',text:'Build a cafe website with a menu.',analysisItems:[],answers:[],editedBriefValues:{},design:null},
    });
    expect(snapshot.ok).toBe(true);
    if (!snapshot.ok) throw new Error('snapshot not created');
    const snapshotId = snapshot.snapshot.id;
    expect((await getBriefSnapshotById(snapshotId,'handoff-freelancer')).ok).toBe(false);
    const sent = await createConversationRequest({clientUserId:'handoff-client',clientName:'Client',freelancerUserId:'handoff-freelancer',freelancerName:'Freelancer',snapshotId,note:'Review please',isDemo:false});
    expect(sent.ok).toBe(true);
    const inbox = await listConversationsForUser('handoff-freelancer');
    expect(inbox.conversations[0]?.snapshotId).toBe(snapshotId);
    const received = await getBriefSnapshotById(snapshotId,'handoff-freelancer');
    expect(received.ok).toBe(true);
    if (received.ok) expect(receivedBriefArchive(received.snapshot.state).state.text).toBe(snapshot.snapshot.state.text);
    expect((await getBriefSnapshotById(snapshotId,'handoff-stranger')).ok).toBe(false);
  } finally { if (original !== undefined) process.env.MONGODB_URI = original; }
});
