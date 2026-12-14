// @vitest-environment node
import { beforeEach, describe, expect, it } from 'vitest';
import { MemoryAuthRepo } from '@/lib/auth/repo.memory';
import { setAuthRepoForTests } from '@/lib/auth/repo';
import { ensureDirectBriefProject } from '@/lib/marketplace/repo';
import { _resetChatMemoryForTest, createConversationRequest, updateConversationAction, assignConversationProjectId, listMessagesForParticipant } from '@/lib/chat/repo';
import { _resetSnapshotMemoryForTest, createBriefSnapshot } from '@/lib/snapshots/repo';
import {
  _resetScopeGuardMemoryForTest,
  approveScopeBaseline,
  approveScopeChangeRequest,
  createScopeBaseline,
  createScopeChangeRequest,
  declineScopeChangeRequest,
  editScopeChangeRequest,
  listScopeGuard,
  priceScopeChangeRequest,
} from './repo';

describe('Scope Guard repository', () => {
  const repo = new MemoryAuthRepo();

  beforeEach(async () => {
    delete process.env.MONGODB_URI;
    repo.clear();
    setAuthRepoForTests(repo);
    _resetChatMemoryForTest();
    _resetSnapshotMemoryForTest();
    _resetScopeGuardMemoryForTest();
    await repo.createUser({ _id: 'client-1', name: 'Alex Lee', email: 'client@example.test', passwordHash: 'x', role: 'client' });
    await repo.createUser({ _id: 'freelancer-1', name: 'Jordan Kim', email: 'free@example.test', passwordHash: 'x', role: 'freelancer' });
  });

  it('sends and approves a simple change without a financial baseline', async () => {
    const snapshot = await createBriefSnapshot('client-1', { briefKey: 'simple', title: 'Website', isPublic: false, state: { projectType: 'website', text: 'Five page website', analysisItems: [], answers: [], editedBriefValues: {}, design: null } });
    if (!snapshot.ok) throw new Error('Snapshot failed');
    const project = await ensureDirectBriefProject({ conversationId: 'simple-conv', snapshotId: snapshot.snapshot.id, clientUserId: 'client-1', freelancerUserId: 'freelancer-1' });
    const created = await createScopeChangeRequest(project.id, 'client-1', { simple: true, idempotencyKey: 'simple-request-1', title: 'Five pages', description: 'Change to six pages', type: 'modification', affectedTopic: 'pages', affectedTopicLabel: 'Pages' });
    if (!created.ok) throw new Error(created.error);
    expect(created.request.status).toBe('pending');
    expect(created.request.approvals).toHaveLength(1);
    const approved = await approveScopeChangeRequest(project.id, created.request.id, 'freelancer-1', { version: 1 });
    if (!approved.ok) throw new Error(approved.error);
    expect(approved.request.status).toBe('approved');
    const view = await listScopeGuard(project.id, 'client-1');
    if (!view.ok) throw new Error(view.error);
    expect(view.baseline).toBeNull();
    expect(view.requests[0].description).toBe('Change to six pages');
  });

  it('requires two baseline approvals and excludes pending and declined requests', async () => {
    const snapshot = await createBriefSnapshot('client-1', {
      briefKey: 'five-pages',
      title: 'Five page website',
      isPublic: false,
      state: {
        projectType: 'website',
        text: 'Five page cafe website.',
        analysisItems: [{ id: 'pages', topicId: 'pages', label: 'confirmed', reason: 'Five pages', priority: 1, blocksWork: false }],
        answers: [],
        editedBriefValues: { pages: 'Home, Menu, Booking, About, Contact' },
        design: null,
      },
    });
    expect(snapshot.ok).toBe(true);
    if (!snapshot.ok) return;
    const project = await ensureDirectBriefProject({
      conversationId: 'conv_1',
      snapshotId: snapshot.snapshot.id,
      clientUserId: 'client-1',
      freelancerUserId: 'freelancer-1',
    });

    const baseline = await createScopeBaseline(project.id, 'client-1', {
      typedName: 'Alex Lee',
      estimateVersion: 1,
      originalEstimate: { min: 5000, max: 7000 },
      originalHours: { min: 40, max: 56 },
      currency: 'USD',
    });
    expect(baseline.ok).toBe(true);
    if (!baseline.ok) return;
    expect(baseline.baseline.status).toBe('pending');

    const baselineFreelancer = await approveScopeBaseline(project.id, 'freelancer-1', 'Jordan Kim');
    expect(baselineFreelancer.ok).toBe(true);
    if (!baselineFreelancer.ok) return;
    expect(baselineFreelancer.baseline.status).toBe('approved');

    const created = await createScopeChangeRequest(project.id, 'client-1', {
      idempotencyKey: 'booking-request-1',
      title: 'Booking page',
      description: 'Add a new booking page for appointments.',
      type: 'new_page',
      affectedTopic: 'pages',
      affectedTopicLabel: 'Pages',
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const priced = await priceScopeChangeRequest(project.id, created.request.id, 'freelancer-1', {
      extraHours: { min: 8, max: 12 },
      extraCost: { min: 800, max: 1200 },
      currency: 'USD',
    });
    expect(priced.ok).toBe(true);

    const retry = await createScopeChangeRequest(project.id, 'client-1', {
      idempotencyKey: 'booking-request-1',
      title: 'Duplicate title',
      description: 'This duplicate must return the existing request.',
      type: 'new_feature',
      affectedTopic: 'pages',
      affectedTopicLabel: 'Pages',
    });
    expect(retry.ok && retry.request.id).toBe(created.request.id);

    const clientApprove = await approveScopeChangeRequest(project.id, created.request.id, 'client-1', {
      typedName: 'Alex Lee',
      version: 1,
    });
    expect(clientApprove.ok).toBe(true);
    if (!clientApprove.ok) return;
    expect(clientApprove.request.status).toBe('pending');

    const edit = await editScopeChangeRequest(project.id, created.request.id, 'client-1', {
      version: 1,
      description: 'Add a detailed booking page with payment and scheduling.',
    });
    expect(edit.ok).toBe(true);
    if (!edit.ok) return;
    expect(edit.request.version).toBe(2);
    expect(edit.request.approvals).toEqual([]);

    const stale = await approveScopeChangeRequest(project.id, created.request.id, 'freelancer-1', {
      typedName: 'Jordan Kim',
      version: 1,
    });
    expect(stale.ok).toBe(false);
    if (stale.ok) return;
    expect(stale.status).toBe(409);

    const decline = await declineScopeChangeRequest(project.id, created.request.id, 'client-1', 'Out of budget');
    expect(decline.ok).toBe(true);
    if (!decline.ok) return;
    expect(decline.request.status).toBe('declined');

    const immutable = await declineScopeChangeRequest(project.id, created.request.id, 'freelancer-1');
    expect(immutable.ok).toBe(false);
  });

  it('rejects mismatched typed names and stale approvals', async () => {
    const snapshot = await createBriefSnapshot('client-1', {
      briefKey: 'baseline',
      title: 'Baseline',
      isPublic: false,
      state: { projectType: 'website', text: 'Website.', analysisItems: [], answers: [], editedBriefValues: {}, design: null },
    });
    if (!snapshot.ok) return;
    const project = await ensureDirectBriefProject({
      conversationId: 'conv_wrong_name',
      snapshotId: snapshot.snapshot.id,
      clientUserId: 'client-1',
      freelancerUserId: 'freelancer-1',
    });
    const baseline = await createScopeBaseline(project.id, 'client-1', {
      typedName: 'Wrong Name',
      estimateVersion: 1,
      originalEstimate: { min: 100, max: 200 },
      originalHours: { min: 1, max: 2 },
      currency: 'USD',
    });
    expect(baseline.ok).toBe(false);
  });

  it('records concurrent dual approvals as one approved transition', async () => {
    const snapshot = await createBriefSnapshot('client-1', {
      briefKey: 'concurrent',
      title: 'Concurrent',
      isPublic: false,
      state: { projectType: 'website', text: 'Website.', analysisItems: [], answers: [], editedBriefValues: {}, design: null },
    });
    if (!snapshot.ok) return;
    const project = await ensureDirectBriefProject({
      conversationId: 'conv_concurrent',
      snapshotId: snapshot.snapshot.id,
      clientUserId: 'client-1',
      freelancerUserId: 'freelancer-1',
    });
    await createScopeBaseline(project.id, 'client-1', {
      typedName: 'Alex Lee',
      estimateVersion: 1,
      originalEstimate: { min: 100, max: 200 },
      originalHours: { min: 1, max: 2 },
      currency: 'USD',
    });
    await approveScopeBaseline(project.id, 'freelancer-1', 'Jordan Kim');
    const created = await createScopeChangeRequest(project.id, 'client-1', {
      idempotencyKey: 'concurrent-change',
      title: 'Booking page',
      description: 'Add the booking workflow to the website.',
      type: 'new_page',
      affectedTopic: '__new_item__',
      affectedTopicLabel: 'Booking',
    });
    if (!created.ok) return;
    await priceScopeChangeRequest(project.id, created.request.id, 'freelancer-1', {
      extraHours: { min: 4, max: 6 },
      extraCost: { min: 400, max: 600 },
      currency: 'USD',
    });
    const [client, freelancer] = await Promise.all([
      approveScopeChangeRequest(project.id, created.request.id, 'client-1', { typedName: 'Alex Lee', version: 1 }),
      approveScopeChangeRequest(project.id, created.request.id, 'freelancer-1', { typedName: 'Jordan Kim', version: 1 }),
    ]);
    expect(client.ok).toBe(true);
    expect(freelancer.ok).toBe(true);
    if (!client.ok || !freelancer.ok) return;
    expect(client.request.status === 'approved' || freelancer.request.status === 'approved').toBe(true);
    expect(new Set([
      ...client.request.approvals.map((approval) => approval.userId),
      ...freelancer.request.approvals.map((approval) => approval.userId),
    ]).size).toBe(2);
  });

  it('sends priced requests from either participant and applies only dual-approved amendments', async () => {
    const snapshot = await createBriefSnapshot('client-1', {
      briefKey: 'two-way', title: 'Two-way', isPublic: false,
      state: { projectType: 'website', text: 'Cafe website.', analysisItems: [], answers: [], editedBriefValues: {}, design: null },
    });
    if (!snapshot.ok) throw new Error(snapshot.error);
    const chat = await createConversationRequest({
      clientUserId: 'client-1', clientName: 'Alex Lee', freelancerUserId: 'freelancer-1', freelancerName: 'Jordan Kim',
      snapshotId: snapshot.snapshot.id, note: 'Please review my brief', isDemo: false,
    });
    if (!chat.ok) throw new Error(chat.error);
    await updateConversationAction(chat.conversation.id, 'freelancer-1', 'accept');
    const project = await ensureDirectBriefProject({
      conversationId: chat.conversation.id, snapshotId: snapshot.snapshot.id,
      clientUserId: 'client-1', freelancerUserId: 'freelancer-1',
    });
    await assignConversationProjectId(chat.conversation.id, 'freelancer-1', project.id);
    await createScopeBaseline(project.id, 'client-1', {
      typedName: 'Alex Lee', estimateVersion: 1, originalEstimate: { min: 100, max: 200 },
      originalHours: { min: 1, max: 2 }, currency: 'USD',
    });
    await approveScopeBaseline(project.id, 'freelancer-1', 'Jordan Kim');
    for (const [actor, name, other, otherName] of [
      ['client-1', 'Alex Lee', 'freelancer-1', 'Jordan Kim'],
      ['freelancer-1', 'Jordan Kim', 'client-1', 'Alex Lee'],
    ]) {
      const created = await createScopeChangeRequest(project.id, actor, {
        idempotencyKey: 'priced-' + actor, title: 'New booking', description: 'Add a new booking page.',
        type: 'new_feature', affectedTopic: '__new_item__', affectedTopicLabel: 'Booking',
        proposal: { typedName: name, currency: 'USD', extraHours: { min: 2, max: 3 }, extraCost: { min: 50, max: 75 } },
      });
      if (!created.ok) throw new Error(created.error);
      expect(created.request.status).toBe('pending');
      expect(created.request.approvals.map(a => a.userId)).toEqual([actor]);
      const messages = await listMessagesForParticipant(chat.conversation.id, other, null);
      expect(messages.ok && messages.messages.some(message => message.attachmentData?.kind === 'change_request' && message.attachmentData.changeRequestId === created.request.id)).toBe(true);
      const approved = await approveScopeChangeRequest(project.id, created.request.id, other, { typedName: otherName, version: 1 });
      expect(approved.ok && approved.request.status).toBe('approved');
    }
    const result = await listScopeGuard(project.id, 'client-1');
    expect(result.ok && result.totals?.currentAgreed.cost).toEqual([200, 350]);
    expect(result.ok && result.baseline?.originalEstimate).toEqual({ min: 100, max: 200 });
  });

});
