import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  _resetChatMemoryForTest,
  createConversationRequest,
  listMessagesForParticipant,
  scheduleAutomatedDemoReply,
} from '@/lib/chat/repo';
import {
  assertSeedAllowed,
  DEMO_FREELANCERS,
  seedDemoFreelancers,
} from '@/lib/freelancers/demoSeed';
import {
  _resetFreelancersMemoryForTest,
  listPublicFreelancerProfiles,
} from '@/lib/freelancers/repo';

describe('Spec 5 J: Demo freelancers & automated replies', () => {
  const originalMongo = process.env.MONGODB_URI;

  beforeEach(() => {
    delete process.env.MONGODB_URI;
    _resetFreelancersMemoryForTest();
    _resetChatMemoryForTest();
  });

  afterEach(() => {
    if (originalMongo !== undefined) process.env.MONGODB_URI = originalMongo;
  });

  it('seeds 8 demo freelancers idempotently and refuses production without SEED_DEMO=true', async () => {
    expect(() => assertSeedAllowed({ NODE_ENV: 'production' })).toThrow();
    expect(() =>
      assertSeedAllowed({ NODE_ENV: 'production', SEED_DEMO: 'true' }),
    ).not.toThrow();

    await seedDemoFreelancers();
    await seedDemoFreelancers();

    const list = await listPublicFreelancerProfiles();
    expect(list).toHaveLength(DEMO_FREELANCERS.length);
    expect(list.every((p) => p.isDemo)).toBe(true);
  });

  it('delivers an Automated demo reply labelled clearly when due', async () => {
    const c = await createConversationRequest({
      clientUserId: 'client_judge',
      clientName: 'Judge Client',
      freelancerUserId: 'demo_freelancer_a',
      freelancerName: 'Demo freelancer A',
      snapshotId: 'snap_judge',
      note: 'Cafe site brief',
      isDemo: true,
    });
    expect(c.ok).toBe(true);
    if (!c.ok) return;

    await scheduleAutomatedDemoReply({
      conversationId: c.conversation.id,
      senderUserId: 'demo_freelancer_a',
      body: 'Thanks! Open questions: pages, navigation',
      delayMs: -10,
    });

    const msgs = await listMessagesForParticipant(c.conversation.id, 'client_judge');
    expect(msgs.ok).toBe(true);
    if (msgs.ok) {
      const reply = msgs.messages.find((m) => m.label === 'Automated demo reply');
      expect(reply).toBeTruthy();
      expect(reply?.body).toContain('Open questions');
    }
  });
});
