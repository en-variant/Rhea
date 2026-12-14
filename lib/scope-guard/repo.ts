import { randomUUID } from 'node:crypto';
import type { Db } from 'mongodb';
import { getMongoClient } from '@/lib/auth/repo.mongo';
import { getAuthRepo } from '@/lib/auth/repo';
import { ensureMongoIndex } from '@/lib/mongo-indexes';
import { getBriefSnapshotById } from '@/lib/snapshots/repo';
import { getProjectForParticipant } from '@/lib/marketplace/repo';
import type { ProjectRecord } from '@/lib/marketplace/schema';
import type {
  ScopeApproval,
  ScopeBaseline,
  ScopeChangeRequest,
  ScopeDecisionEvent,
  ScopeRequestType,
  ScopeCurrency,
  ScopeTotals,
} from '@/lib/scope-guard';
import { computeScopeTotals, typedNameMatches } from '@/lib/scope-guard';
import { getTopicsForProject } from '@/lib/engine/analyze';

const globalForScope = globalThis as typeof globalThis & {
  __rheaScopeBaselinesMem?: Map<string, ScopeBaseline>;
  __rheaScopeRequestsMem?: Map<string, ScopeChangeRequest>;
  __rheaScopeSequencesMem?: Map<string, number>;
  __rheaScopeIndexes?: Promise<void>;
};

function memory() {
  if (!globalForScope.__rheaScopeBaselinesMem) globalForScope.__rheaScopeBaselinesMem = new Map();
  if (!globalForScope.__rheaScopeRequestsMem) globalForScope.__rheaScopeRequestsMem = new Map();
  if (!globalForScope.__rheaScopeSequencesMem) globalForScope.__rheaScopeSequencesMem = new Map();
  return {
    baselines: globalForScope.__rheaScopeBaselinesMem,
    requests: globalForScope.__rheaScopeRequestsMem,
    sequences: globalForScope.__rheaScopeSequencesMem,
  };
}

export function _resetScopeGuardMemoryForTest(): void {
  memory().baselines.clear();
  memory().requests.clear();
  memory().sequences.clear();
}

async function getDb(): Promise<Db | null> {
  if (!process.env.MONGODB_URI?.trim()) return null;
  const client = getMongoClient();
  await client.connect();
  const db = client.db(process.env.MONGODB_DB?.trim() || 'rhea');
  if (!globalForScope.__rheaScopeIndexes) {
    globalForScope.__rheaScopeIndexes = Promise.all([
      ensureMongoIndex(db.collection('scopeBaselines'), 'scopeBaselines', { id: 1 }, { unique: true }),
      ensureMongoIndex(db.collection('scopeBaselines'), 'scopeBaselines', { projectId: 1 }, { unique: true }),
      ensureMongoIndex(db.collection('scopeChangeRequests'), 'scopeChangeRequests', { id: 1 }, { unique: true }),
      ensureMongoIndex(db.collection('scopeChangeRequests'), 'scopeChangeRequests', { projectId: 1, sequence: 1 }, { unique: true }),
      ensureMongoIndex(db.collection('scopeChangeRequests'), 'scopeChangeRequests', { projectId: 1, idempotencyKey: 1 }, { unique: true }),
    ]).then(() => undefined).catch((error) => {
      globalForScope.__rheaScopeIndexes = undefined;
      throw error;
    });
  }
  await globalForScope.__rheaScopeIndexes;
  return db;
}

function now() { return new Date().toISOString(); }

async function accountName(userId: string): Promise<string | null> {
  const repo = await getAuthRepo();
  if (!repo) return null;
  const user = await repo.findUserById(userId);
  return user?.name ?? null;
}

function event(
  type: ScopeDecisionEvent['type'],
  actorUserId: string,
  actorRole: 'client' | 'freelancer',
  version: number,
  note?: string,
  details?: Record<string, unknown>,
): ScopeDecisionEvent {
  return {
    id: `sge_${randomUUID().slice(0, 12)}`,
    type,
    actorUserId,
    actorRole,
    at: now(),
    version,
    ...(note ? { note } : {}),
    ...(details ? { details } : {}),
  };
}

async function linkProjectBaseline(project: ProjectRecord, baseline: ScopeBaseline): Promise<void> {
  const db = await getDb();
  if (!db) {
    memory().baselines.set(baseline.id, baseline);
  } else {
    await db.collection<ProjectRecord>('projects').updateOne(
      { id: project.id },
      { $set: { baselineId: baseline.id, currency: baseline.currency, updatedAt: now() } },
    );
  }
}

export async function getBaseline(
  projectId: string,
  userId: string,
): Promise<
  | { ok: true; project: ProjectRecord; baseline: ScopeBaseline | null; requests: ScopeChangeRequest[]; totals: ScopeTotals | null }
  | { ok: false; status: number; error: string }
> {
  const participant = await getProjectForParticipant(projectId, userId);
  if (!participant.ok) return participant;
  const db = await getDb();
  const baseline = db
    ? await db.collection<ScopeBaseline>('scopeBaselines').findOne({ projectId }, { projection: { _id: 0 } })
    : memory().baselines.values().find((item) => item.projectId === projectId) ?? null;
  const requests = db
    ? await db.collection<ScopeChangeRequest>('scopeChangeRequests').find({ projectId }, { projection: { _id: 0 } }).sort({ sequence: 1 }).toArray()
    : [...memory().requests.values()].filter((item) => item.projectId === projectId).sort((a, b) => a.sequence - b.sequence);
  return {
    ok: true,
    project: participant.project,
    baseline,
    requests,
    totals: baseline ? computeScopeTotals(baseline, requests) : null,
  };
}

export async function createScopeBaseline(
  projectId: string,
  userId: string,
  input: {
    typedName: string;
    estimateVersion: number;
    originalEstimate: { min: number; max: number };
    originalHours: { min: number; max: number };
    currency: 'USD' | 'EUR' | 'GBP' | 'INR' | 'CAD' | 'AUD';
  },
): Promise<
  | { ok: true; baseline: ScopeBaseline }
  | { ok: false; status: number; error: string }
> {
  const participant = await getProjectForParticipant(projectId, userId);
  if (!participant.ok) return participant;
  const project = participant.project;
  if (project.status === 'completed' || project.status === 'cancelled') {
    return { ok: false, status: 409, error: 'Completed or cancelled projects cannot set a baseline.' };
  }
  const existing = await getBaseline(projectId, userId);
  if (!existing.ok) return existing;
  if (existing.baseline) return { ok: true, baseline: existing.baseline };

  const name = await accountName(userId);
  if (!name) return { ok: false, status: 401, error: 'Account not found.' };
  if (!typedNameMatches(name, input.typedName)) {
    return { ok: false, status: 400, error: 'Typed name must match your account display name.' };
  }

  const snapshot = await getBriefSnapshotById(project.snapshotId, userId);
  if (!snapshot.ok) return { ok: false, status: 404, error: 'The original brief snapshot is unavailable.' };

  const repo = await getAuthRepo();
  const briefs = repo ? await repo.listBriefsByUserId(project.freelancerUserId) : [];
  const linkedBrief = briefs.find((brief) =>
    brief._id === projectId ||
    (brief.state && typeof brief.state === 'object' && 'sourceSnapshotId' in brief.state && brief.state.sourceSnapshotId === project.snapshotId),
  );
  let savedEstimate: {
    rate?: { currency: 'USD' | 'EUR' | 'GBP' | 'INR' | 'CAD' | 'AUD'; amount: number } | null;
    currency?: 'USD' | 'EUR' | 'GBP' | 'INR' | 'CAD' | 'AUD';
  } | null = null;
  if (linkedBrief?.state && typeof linkedBrief.state === 'object' && 'estimate' in linkedBrief.state) {
    const estimateValue = (linkedBrief.state as Record<string, unknown>).estimate;
    if (estimateValue && typeof estimateValue === 'object') {
      savedEstimate = estimateValue as {
        rate?: { currency: 'USD' | 'EUR' | 'GBP' | 'INR' | 'CAD' | 'AUD'; amount: number } | null;
        currency?: 'USD' | 'EUR' | 'GBP' | 'INR' | 'CAD' | 'AUD';
      };
    }
  }
  const currency = input.currency ?? savedEstimate?.rate?.currency ?? savedEstimate?.currency ?? project.currency ?? 'USD';
  if (project.currency && project.currency !== currency) {
    return { ok: false, status: 400, error: `This project uses ${project.currency}. Currency mismatch is not converted.` };
  }
  const originalEstimate = input.originalEstimate ?? { min: 0, max: 0 };
  const originalHours = input.originalHours ?? { min: 0, max: 0 };
  if (originalEstimate.min > originalEstimate.max || originalHours.min > originalHours.max) {
    return { ok: false, status: 400, error: 'Minimum estimate values must not exceed maximum values.' };
  }

  const state = snapshot.snapshot.state;
  const topics = new Map(getTopicsForProject(state.projectType).map(topic => [topic.id, topic.topic]));
  const requirements = [
    ...state.analysisItems.map((item) => ({ id: item.topicId, label: topics.get(item.topicId) ?? (typeof item.topic === "string" ? item.topic : item.topicId) })),
    ...(state.editedBriefValues ? Object.keys(state.editedBriefValues).map((topicId) => ({ id: topicId, label: topics.get(topicId) ?? topicId })) : []),
  ].filter((item, index, all) => all.findIndex((other) => other.id === item.id) === index);

  const timestamp = now();
  const role: 'client' | 'freelancer' = userId === project.clientUserId ? 'client' : 'freelancer';
  const approval: ScopeApproval = {
    userId,
    role,
    typedName: input.typedName.trim().replace(/\s+/g, ' '),
    approvedAt: timestamp,
    requestVersion: 1,
  };
  const baseline: ScopeBaseline = {
    id: `scope_${randomUUID().slice(0, 12)}`,
    projectId,
    snapshotId: snapshot.snapshot.id,
    snapshotHash: snapshot.snapshot.hash,
    snapshotVersion: snapshot.snapshot.version,
    snapshotState: state,
    requirements,
    currency,
    estimateVersion: input.estimateVersion,
    originalEstimate,
    originalHours,
    status: 'pending',
    approvals: [approval],
    createdAt: timestamp,
    decisionLog: [event('created', userId, role, 1, 'Baseline agreement started.', { estimateVersion: input.estimateVersion })],
  };

  const db = await getDb();
  if (!db) {
    memory().baselines.set(baseline.id, baseline);
  } else {
    await db.collection<ScopeBaseline>('scopeBaselines').updateOne(
      { projectId },
      { $setOnInsert: baseline },
      { upsert: true },
    );
    const stored = await db.collection<ScopeBaseline>('scopeBaselines').findOne({ projectId }, { projection: { _id: 0 } });
    if (!stored) return { ok: false, status: 500, error: 'Could not persist scope baseline.' };
    await linkProjectBaseline(project, stored);
    if (stored.id === baseline.id) {
      const recipient = userId === project.clientUserId ? project.freelancerUserId : project.clientUserId;
      await createNotification(recipient, 'status', 'Scope agreement ready', 'Review and approve the original scope.', `/projects/${projectId}/scope`).catch(() => {});
    }
    return { ok: true, baseline: stored };
  }
  await linkProjectBaseline(project, baseline);
  const recipient = userId === project.clientUserId ? project.freelancerUserId : project.clientUserId;
  await createNotification(recipient, 'status', 'Scope agreement ready', 'Review and approve the original scope.', `/projects/${projectId}/scope`).catch(() => {});
  return { ok: true, baseline };
}

export async function approveScopeBaseline(
  projectId: string,
  userId: string,
  typedName: string,
): Promise<
  | { ok: true; baseline: ScopeBaseline }
  | { ok: false; status: number; error: string }
> {
  const current = await getBaseline(projectId, userId);
  if (!current.ok) return current;
  if (!current.baseline) return { ok: false, status: 409, error: 'Agree scope to create an original baseline first.' };
  if (current.project.status === 'completed' || current.project.status === 'cancelled') {
    return { ok: false, status: 409, error: 'This project is read-only.' };
  }
  const baseline = current.baseline;
  const name = await accountName(userId);
  if (!name) return { ok: false, status: 401, error: 'Account not found.' };
  if (!typedNameMatches(name, typedName)) {
    return { ok: false, status: 400, error: 'Typed name must match your account display name.' };
  }
  const role: 'client' | 'freelancer' = userId === current.project.clientUserId ? 'client' : 'freelancer';
  const existing = baseline.approvals.find((approval) => approval.userId === userId);
  if (existing) return { ok: true, baseline };

  const timestamp = now();
  const approval: ScopeApproval = {
    userId,
    role,
    typedName: typedName.trim().replace(/\s+/g, ' '),
    approvedAt: timestamp,
    requestVersion: 1,
  };
  const approvals = [...baseline.approvals, approval];
  const approved = approvals.some((item) => item.role === 'client') &&
    approvals.some((item) => item.role === 'freelancer');
  const updated: ScopeBaseline = {
    ...baseline,
    status: approved ? 'approved' : 'pending',
    approvals,
    ...(approved ? { approvedAt: timestamp } : {}),
    decisionLog: [...baseline.decisionLog, event('approved', userId, role, 1, approved ? 'Baseline fully agreed.' : 'Baseline approval recorded.')],
  };

  const db = await getDb();
  if (!db) {
    const actual = memory().baselines.get(baseline.id);
    if (actual) {
      const mergedApprovals = [...actual.approvals];
      if (!mergedApprovals.some((item) => item.userId === userId)) mergedApprovals.push(approval);
      const both = mergedApprovals.some((item) => item.role === 'client') &&
        mergedApprovals.some((item) => item.role === 'freelancer');
      const merged: ScopeBaseline = {
        ...actual,
        approvals: mergedApprovals,
        status: both ? 'approved' : actual.status,
        decisionLog: [...actual.decisionLog, ...updated.decisionLog],
        ...(both ? { approvedAt: timestamp } : {}),
      };
      memory().baselines.set(baseline.id, merged);
      updated.status = merged.status;
      updated.approvals = merged.approvals;
      updated.decisionLog = merged.decisionLog;
    } else {
      memory().baselines.set(baseline.id, updated);
    }
  } else {
    const collection = db.collection<ScopeBaseline>('scopeBaselines');
    await collection.updateOne(
      { id: baseline.id, status: 'pending', 'approvals.userId': { $ne: userId } },
      { $push: { approvals: approval, decisionLog: event('approved', userId, role, 1, 'Baseline approval recorded.') } },
    );
    const stored = await collection.findOne({ id: baseline.id }, { projection: { _id: 0 } });
    if (!stored) return { ok: false, status: 404, error: 'Scope baseline not found.' };
    if (stored.approvals.some(item => item.role === 'client') && stored.approvals.some(item => item.role === 'freelancer')) {
      await collection.updateOne({ id: baseline.id, status: 'pending' }, { $set: { status: 'approved', approvedAt: timestamp } });
    }
    const final = await collection.findOne({ id: baseline.id }, { projection: { _id: 0 } });
    if (final) {
      const recipient = userId === current.project.clientUserId ? current.project.freelancerUserId : current.project.clientUserId;
      await createNotification(recipient, 'status', 'Scope agreement updated', final.status === 'approved' ? 'Both parties agreed to the original scope.' : 'Approval recorded.', `/projects/${projectId}/scope`).catch(() => {});
      return { ok: true, baseline: final };
    }
  }
  return { ok: true, baseline: updated };
}

export async function listScopeGuard(
  projectId: string,
  userId: string,
): Promise<
  | { ok: true; project: ProjectRecord; baseline: ScopeBaseline | null; requests: ScopeChangeRequest[]; totals: ScopeTotals | null }
  | { ok: false; status: number; error: string }
> {
  return getBaseline(projectId, userId);
}

export async function createScopeChangeRequest(
  projectId: string,
  userId: string,
  input: {
    simple?: boolean;
    idempotencyKey: string;
    title: string;
    description: string;
    type: ScopeRequestType;
    affectedTopic: string;
    affectedTopicLabel: string;
    proposal?: {
      extraHours: { min: number; max: number };
      extraCost: { min: number; max: number };
      currency: ScopeCurrency;
      typedName: string;
    };
    supersedesId?: string;
  },
): Promise<
  | { ok: true; request: ScopeChangeRequest }
  | { ok: false; status: number; error: string }
> {
  const current = await getBaseline(projectId, userId);
  if (!current.ok) return current;
  if (!input.simple && (!current.baseline || current.baseline.status !== 'approved')) {
    return { ok: false, status: 409, error: 'Agree scope to start tracking changes.' };
  }
  if (current.project.status === 'completed' || current.project.status === 'cancelled') {
    return { ok: false, status: 409, error: 'This project is read-only.' };
  }
  if (!input.simple && input.affectedTopic !== '__new_item__' &&
    !current.baseline?.requirements.some((requirement) => requirement.id === input.affectedTopic)) {
    return { ok: false, status: 400, error: 'Affected topic must exist in the agreed baseline or be marked as a new item.' };
  }

  const db = await getDb();
  if (db) {
    const duplicate = await db.collection<ScopeChangeRequest>('scopeChangeRequests').findOne(
      { projectId, idempotencyKey: input.idempotencyKey },
      { projection: { _id: 0 } },
    );
    if (duplicate) return { ok: true, request: duplicate };
  } else {
    const duplicate = [...memory().requests.values()].find((request) =>
      request.projectId === projectId && request.idempotencyKey === input.idempotencyKey,
    );
    if (duplicate) return { ok: true, request: duplicate };
  }

  if (input.simple && input.proposal) return { ok: false, status: 400, error: 'Simple changes cannot include pricing.' };
  const senderName = input.simple ? await accountName(userId) : null;
  if (input.simple && !senderName) return { ok: false, status: 401, error: 'Account not found.' };
  if (input.proposal) {
    if (input.proposal.currency !== current.baseline?.currency) {
      return { ok: false, status: 400, error: 'Use the agreed project currency.' };
    }
    const name = await accountName(userId);
    if (!name || !typedNameMatches(name, input.proposal.typedName)) {
      return { ok: false, status: 400, error: 'Typed name must match your account display name.' };
    }
  }
  const sequence = db
    ? (await db.collection<{ _id: string; value: number }>('scopeRequestSequences').findOneAndUpdate(
        { _id: projectId },
        { $inc: { value: 1 } },
        { upsert: true, returnDocument: 'after' },
      ))?.value ?? 1
    : (memory().sequences.get(projectId) ?? 0) + 1;
  if (!db) memory().sequences.set(projectId, sequence);

  const role: 'client' | 'freelancer' = userId === current.project.clientUserId ? 'client' : 'freelancer';
  const timestamp = now();
  const request: ScopeChangeRequest = {
    id: `cr_${randomUUID().slice(0, 12)}`,
    projectId,
    baselineId: current.baseline?.id ?? projectId,
    ...(input.simple ? { simple: true } : {}),
    sequence,
    reference: `CR-${String(sequence).padStart(3, '0')}`,
    title: input.title,
    description: input.description,
    type: input.type,
    affectedTopic: input.affectedTopic,
    affectedTopicLabel: input.affectedTopicLabel,
    requestedBy: userId,
    requesterRole: role,
    extraHours: input.proposal?.extraHours ?? null,
    extraCost: input.proposal?.extraCost ?? null,
    currency: current.baseline?.currency ?? current.project.currency ?? 'USD',
    status: 'pending',
    version: 1,
    approvals: input.proposal || input.simple ? [{
      userId, role, typedName: senderName ?? input.proposal!.typedName.trim().replace(/\s+/g, ' '),
      approvedAt: timestamp, requestVersion: 1,
    }] : [],
    createdAt: timestamp,
    updatedAt: timestamp,
    decisionLog: [event('created', userId, role, 1, 'Change request created.'),
      ...(input.simple ? [event('approved', userId, role, 1, 'Sender confirmed change.')] : []),
      ...(input.proposal ? [event('priced', userId, role, 1, 'Proposed effort and price.'), event('approved', userId, role, 1, 'Sender confirmed proposed change; awaiting recipient.')] : [])],
    idempotencyKey: input.idempotencyKey,
    ...(input.supersedesId ? { supersedesId: input.supersedesId } : {}),
  };

  if (!db) {
    memory().requests.set(request.id, request);
  } else {
    const result = await db.collection<ScopeChangeRequest>('scopeChangeRequests').updateOne(
      { projectId, idempotencyKey: input.idempotencyKey },
      { $setOnInsert: request },
      { upsert: true },
    );
    if (!result.upsertedCount) {
      const stored = await db.collection<ScopeChangeRequest>('scopeChangeRequests').findOne(
        { projectId, idempotencyKey: input.idempotencyKey },
        { projection: { _id: 0 } },
      );
      if (stored) return { ok: true, request: stored };
      return { ok: false, status: 500, error: 'Could not persist change request.' };
    }
  }
  const recipient = userId === current.project.clientUserId
    ? current.project.freelancerUserId : current.project.clientUserId;
  await createNotification(recipient, 'status', 'New Scope Guard change request', `${request.reference} ${request.title}`, `/projects/${projectId}/scope#${request.id}`).catch(() => {});
  await postScopeCard(current.project, userId, request);
  return { ok: true, request };
}

async function getRequestForParticipant(
  projectId: string,
  requestId: string,
  userId: string,
): Promise<
  | { ok: true; project: ProjectRecord; baseline: ScopeBaseline | null; request: ScopeChangeRequest }
  | { ok: false; status: number; error: string }
> {
  const current = await getBaseline(projectId, userId);
  if (!current.ok) return current;
  const db = await getDb();
  const request = db
    ? await db.collection<ScopeChangeRequest>('scopeChangeRequests').findOne({ id: requestId, projectId }, { projection: { _id: 0 } })
    : memory().requests.get(requestId) ?? null;
  if (!request || request.projectId !== projectId) return { ok: false, status: 404, error: 'Change request not found.' };
  return { ok: true, project: current.project, baseline: current.baseline, request };
}

export async function priceScopeChangeRequest(
  projectId: string,
  requestId: string,
  userId: string,
  input: { extraHours: { min: number; max: number }; extraCost: { min: number; max: number }; currency: 'USD' | 'EUR' | 'GBP' | 'INR' | 'CAD' | 'AUD' },
): Promise<
  | { ok: true; request: ScopeChangeRequest }
  | { ok: false; status: number; error: string }
> {
  const found = await getRequestForParticipant(projectId, requestId, userId);
  if (!found.ok) return found;
  if (found.request.simple || !found.baseline) return { ok: false, status: 409, error: 'This change does not support pricing or editing.' };
  if (found.project.freelancerUserId !== userId) return { ok: false, status: 403, error: 'Only the project freelancer can set effort and price.' };
  if (input.currency !== found.baseline.currency) return { ok: false, status: 400, error: `This project uses ${found.baseline.currency}. Currency mismatch is not converted.` };
  if (found.request.status !== 'pending') return { ok: false, status: 409, error: 'Approved or declined requests are immutable.' };
  if (found.project.status === 'completed' || found.project.status === 'cancelled') return { ok: false, status: 409, error: 'This project is read-only.' };

  const timestamp = now();
  const invalidatedApprovals = found.request.approvals.length > 0;
  const updated: ScopeChangeRequest = {
    ...found.request,
    extraHours: input.extraHours,
    extraCost: input.extraCost,
    currency: input.currency,
    approvals: invalidatedApprovals ? [] : found.request.approvals,
    version: found.request.version + (invalidatedApprovals ? 1 : 0),
    updatedAt: timestamp,
    decisionLog: [
      ...found.request.decisionLog,
      event(
        'priced',
        userId,
        'freelancer',
        found.request.version + (invalidatedApprovals ? 1 : 0),
        invalidatedApprovals ? 'Effort and price edited; existing approvals invalidated.' : 'Effort and price set.',
        { invalidatedApprovals },
      ),
    ],
  };
  const db = await getDb();
  if (!db) memory().requests.set(updated.id, updated);
  else await db.collection<ScopeChangeRequest>('scopeChangeRequests').updateOne(
    { id: requestId, projectId, status: 'pending', version: found.request.version },
    { $set: {
      extraHours: updated.extraHours,
      extraCost: updated.extraCost,
      currency: updated.currency,
      approvals: updated.approvals,
      version: updated.version,
      updatedAt: timestamp,
      decisionLog: updated.decisionLog,
    } },
  );
  const recipient = userId === found.project.clientUserId
    ? found.project.freelancerUserId
    : found.project.clientUserId;
  await createNotification(recipient, 'status', 'Scope Guard estimate updated', `${found.request.reference} now has effort and price.`, found.project.conversationId ? `/inbox/${found.project.conversationId}` : `/freelancer/projects`).catch(() => {});
  await postScopeCard(found.project, userId, updated);
  return { ok: true, request: updated };
}

export async function editScopeChangeRequest(
  projectId: string,
  requestId: string,
  userId: string,
  input: {
    version: number;
    title?: string;
    description?: string;
    type?: ScopeRequestType;
    affectedTopic?: string;
    affectedTopicLabel?: string;
    extraHours?: { min: number; max: number };
    extraCost?: { min: number; max: number };
    currency?: 'USD' | 'EUR' | 'GBP' | 'INR' | 'CAD' | 'AUD';
  },
): Promise<
  | { ok: true; request: ScopeChangeRequest }
  | { ok: false; status: number; error: string }
> {
  const found = await getRequestForParticipant(projectId, requestId, userId);
  if (!found.ok) return found;
  if (found.request.simple || !found.baseline) return { ok: false, status: 409, error: 'This change does not support pricing or editing.' };
  if (found.request.status !== 'pending') return { ok: false, status: 409, error: 'Approved or declined requests are immutable.' };
  if (found.request.version !== input.version) return { ok: false, status: 409, error: 'This change request has a newer version.' };
  if (found.project.status === 'completed' || found.project.status === 'cancelled') return { ok: false, status: 409, error: 'This project is read-only.' };
  if (input.currency && input.currency !== found.baseline.currency) return { ok: false, status: 400, error: `This project uses ${found.baseline.currency}. Currency mismatch is not converted.` };
  if (input.affectedTopic && input.affectedTopic !== '__new_item__' &&
    !found.baseline.requirements.some((requirement) => requirement.id === input.affectedTopic)) {
    return { ok: false, status: 400, error: 'Affected topic must exist in the baseline or be marked as a new item.' };
  }

  const substantive = [
    input.title !== undefined && input.title !== found.request.title,
    input.description !== undefined && input.description !== found.request.description,
    input.type !== undefined && input.type !== found.request.type,
    input.affectedTopic !== undefined && input.affectedTopic !== found.request.affectedTopic,
    input.affectedTopicLabel !== undefined && input.affectedTopicLabel !== found.request.affectedTopicLabel,
    input.extraHours !== undefined && JSON.stringify(input.extraHours) !== JSON.stringify(found.request.extraHours),
    input.extraCost !== undefined && JSON.stringify(input.extraCost) !== JSON.stringify(found.request.extraCost),
    input.currency !== undefined && input.currency !== found.request.currency,
  ].some(Boolean);
  if (!substantive) return { ok: true, request: found.request };

  const invalidatedApprovals = found.request.approvals.length > 0;
  const role: 'client' | 'freelancer' = userId === found.project.clientUserId ? 'client' : 'freelancer';
  const timestamp = now();
  const updated: ScopeChangeRequest = {
    ...found.request,
    ...(input.title !== undefined ? { title: input.title } : {}),
    ...(input.description !== undefined ? { description: input.description } : {}),
    ...(input.type !== undefined ? { type: input.type } : {}),
    ...(input.affectedTopic !== undefined ? { affectedTopic: input.affectedTopic } : {}),
    ...(input.affectedTopicLabel !== undefined ? { affectedTopicLabel: input.affectedTopicLabel } : {}),
    ...(input.extraHours !== undefined ? { extraHours: input.extraHours } : {}),
    ...(input.extraCost !== undefined ? { extraCost: input.extraCost } : {}),
    ...(input.currency !== undefined ? { currency: input.currency } : {}),
    approvals: invalidatedApprovals ? [] : found.request.approvals,
    version: found.request.version + 1,
    updatedAt: timestamp,
    decisionLog: [
      ...found.request.decisionLog,
      event('edited', userId, role, found.request.version + 1, invalidatedApprovals ? 'Request edited; existing approvals invalidated.' : 'Request edited.', {
        invalidatedApprovals,
      }),
    ],
  };
  const db = await getDb();
  if (!db) memory().requests.set(updated.id, updated);
  else await db.collection<ScopeChangeRequest>('scopeChangeRequests').updateOne(
    { id: requestId, projectId, status: 'pending', version: found.request.version },
    { $set: {
      title: updated.title,
      description: updated.description,
      type: updated.type,
      affectedTopic: updated.affectedTopic,
      affectedTopicLabel: updated.affectedTopicLabel,
      extraHours: updated.extraHours,
      extraCost: updated.extraCost,
      currency: updated.currency,
      approvals: updated.approvals,
      version: updated.version,
      updatedAt: timestamp,
      decisionLog: updated.decisionLog,
    } },
  );
  const recipient = userId === found.project.clientUserId
    ? found.project.freelancerUserId
    : found.project.clientUserId;
  await createNotification(recipient, 'status', 'Scope Guard change edited', `${found.request.reference} was edited and may require fresh approvals.`, found.project.conversationId ? `/inbox/${found.project.conversationId}` : `/freelancer/projects`).catch(() => {});
  await postScopeCard(found.project, userId, updated);
  return { ok: true, request: updated };
}

export async function approveScopeChangeRequest(
  projectId: string,
  requestId: string,
  userId: string,
  input: { typedName?: string; version: number },
): Promise<
  | { ok: true; request: ScopeChangeRequest }
  | { ok: false; status: number; error: string }
> {
  const found = await getRequestForParticipant(projectId, requestId, userId);
  if (!found.ok) return found;
  if (found.request.status !== 'pending') return { ok: false, status: 409, error: 'Approved or declined requests are immutable.' };
  if (found.request.version !== input.version) return { ok: false, status: 409, error: 'Approval is stale because the change request has been edited.' };
  if (!found.request.simple && (!found.request.extraHours || !found.request.extraCost)) {
    return { ok: false, status: 409, error: 'Awaiting estimate from freelancer.' };
  }
  if (found.project.status === 'completed' || found.project.status === 'cancelled') {
    return { ok: false, status: 409, error: 'This project is read-only.' };
  }
  const name = await accountName(userId);
  if (!name) return { ok: false, status: 401, error: 'Account not found.' };
  if (!found.request.simple && (!input.typedName || !typedNameMatches(name, input.typedName))) {
    return { ok: false, status: 400, error: 'Typed name must match your account display name.' };
  }
  const role: 'client' | 'freelancer' = userId === found.project.clientUserId ? 'client' : 'freelancer';
  const existing = found.request.approvals.find((approval) => approval.userId === userId);
  if (existing) return { ok: true, request: found.request };

  const timestamp = now();
  const approval: ScopeApproval = {
    userId,
    role,
    typedName: name,
    approvedAt: timestamp,
    requestVersion: found.request.version,
  };
  let approvals = [...found.request.approvals, approval];
  const bothApproved = approvals.some((item) => item.role === 'client') &&
    approvals.some((item) => item.role === 'freelancer');
  let updated: ScopeChangeRequest = {
    ...found.request,
    approvals,
    status: bothApproved ? 'approved' : 'pending',
    updatedAt: timestamp,
    decisionLog: [
      ...found.request.decisionLog,
      event('approved', userId, role, found.request.version, bothApproved ? 'Both parties approved.' : 'Approval recorded; waiting for the other party.'),
    ],
  };

  const db = await getDb();
  if (!db) {
    const actual = memory().requests.get(updated.id);
    if (actual) {
      if (actual.status !== 'pending' || actual.version !== input.version) return { ok: false, status: 409, error: 'Request already decided or changed.' };
      const mergedApprovals = [...actual.approvals];
      if (!mergedApprovals.some((item) => item.userId === approval.userId)) mergedApprovals.push(approval);
      const both = mergedApprovals.some((item) => item.role === 'client') &&
        mergedApprovals.some((item) => item.role === 'freelancer');
      const merged: ScopeChangeRequest = {
        ...actual,
        approvals: mergedApprovals,
        status: both ? 'approved' : actual.status,
        updatedAt: timestamp,
        decisionLog: [...actual.decisionLog, event('approved', userId, role, input.version)],
      };
      memory().requests.set(merged.id, merged);
      updated = merged;
    } else {
      memory().requests.set(updated.id, updated);
    }
  } else {
    await db.collection<ScopeChangeRequest>('scopeChangeRequests').updateOne(
      { id: requestId, projectId, status: 'pending', version: found.request.version, 'approvals.userId': { $ne: userId } },
      { $push: { approvals: approval, decisionLog: event('approved', userId, role, found.request.version, 'Approval recorded.') }, $set: { updatedAt: timestamp } },
    );
    const stored = await db.collection<ScopeChangeRequest>('scopeChangeRequests').findOne(
      { id: requestId, projectId },
      { projection: { _id: 0 } },
    );
    if (!stored) return { ok: false, status: 404, error: 'Change request not found.' };
    if (stored.version !== input.version || !stored.approvals.some(item => item.userId === userId)) return { ok: false, status: 409, error: 'The change was updated. Review it again.' };
    approvals = stored.approvals;
    const storedBoth = approvals.some((item) => item.role === 'client') &&
      approvals.some((item) => item.role === 'freelancer');
    if (storedBoth && stored.status !== 'approved') {
      await db.collection<ScopeChangeRequest>('scopeChangeRequests').updateOne(
        { id: requestId, projectId, status: 'pending', version: found.request.version },
        { $set: { status: 'approved', updatedAt: timestamp } },
      );
    }
    const finalStored = await db.collection<ScopeChangeRequest>('scopeChangeRequests').findOne(
      { id: requestId, projectId },
      { projection: { _id: 0 } },
    );
    if (finalStored) updated = finalStored;
  }

  const recipient = userId === found.project.clientUserId
    ? found.project.freelancerUserId
    : found.project.clientUserId;
  await createNotification(
    recipient,
    'status',
    'Scope Guard approval',
    `${found.request.reference} ${updated.status === 'approved' ? 'was approved by both parties.' : 'has an approval recorded.'}`,
    found.project.conversationId ? `/inbox/${found.project.conversationId}` : `/freelancer/projects`,
  ).catch(() => {});

  if (found.project.conversationId) {
    const { sendMessageInConversation } = await import('@/lib/chat/repo');
    await sendMessageInConversation(
      found.project.conversationId,
      userId,
      `${found.request.reference}: ${updated.status}`,
      {
        meta: {
          kind: 'change_request',
          title: `${found.request.reference} ${updated.status}`,
          detail: found.request.title,
        },
        data: {
          kind: 'change_request',
          projectId,
          changeRequestId: requestId,
          version: found.request.version,
          status: updated.status,
        },
      },
    ).catch(() => {});
  }
  return { ok: true, request: updated };
}

export async function declineScopeChangeRequest(
  projectId: string,
  requestId: string,
  userId: string,
  reason?: string,
): Promise<
  | { ok: true; request: ScopeChangeRequest }
  | { ok: false; status: number; error: string }
> {
  const found = await getRequestForParticipant(projectId, requestId, userId);
  if (!found.ok) return found;
  if (found.request.status !== 'pending') return { ok: false, status: 409, error: 'Approved or declined requests are immutable.' };
  if (found.project.status === 'completed' || found.project.status === 'cancelled') return { ok: false, status: 409, error: 'This project is read-only.' };
  const role: 'client' | 'freelancer' = userId === found.project.clientUserId ? 'client' : 'freelancer';
  const timestamp = now();
  const updated: ScopeChangeRequest = {
    ...found.request,
    status: 'declined',
    declinedBy: userId,
    declinedAt: timestamp,
    declineReason: reason,
    updatedAt: timestamp,
    decisionLog: [...found.request.decisionLog, event('declined', userId, role, found.request.version, reason ?? 'Declined.')],
  };
  const db = await getDb();
  if (!db) {
    const actual = memory().requests.get(updated.id);
    if (!actual || actual.status !== 'pending' || actual.version !== found.request.version) return { ok: false, status: 409, error: 'Request already decided or changed.' };
    memory().requests.set(updated.id, updated);
  } else {
    const write = await db.collection<ScopeChangeRequest>('scopeChangeRequests').updateOne(
    { id: requestId, projectId, status: 'pending', version: found.request.version },
    { $set: { status: 'declined', declinedBy: userId, declinedAt: timestamp, declineReason: reason, updatedAt: timestamp, decisionLog: updated.decisionLog } },
  );
    if (!write.matchedCount) return { ok: false, status: 409, error: 'Request already decided or changed.' };
  }
  const recipient = userId === found.project.clientUserId
    ? found.project.freelancerUserId
    : found.project.clientUserId;
  await createNotification(
    recipient,
    'status',
    'Scope Guard change declined',
    `${found.request.reference} was declined.`,
    found.project.conversationId ? `/inbox/${found.project.conversationId}` : `/freelancer/projects`,
  ).catch(() => {});
  await postScopeCard(found.project, userId, updated);
  return { ok: true, request: updated };
}

async function createNotification(
  userId: string,
  type: 'job' | 'proposal' | 'acceptance' | 'message' | 'brief_edit' | 'status',
  title: string,
  body: string,
  link?: string,
) {
  const { createNotification: notify } = await import('@/lib/marketplace/repo');
  return notify(userId, type, title, body, link);
}

async function postScopeCard(
  project: ProjectRecord,
  actorUserId: string,
  request: ScopeChangeRequest,
) {
  if (!project.conversationId) return;
  try {
    const { sendMessageInConversation } = await import('@/lib/chat/repo');
    await sendMessageInConversation(
      project.conversationId,
      actorUserId,
      `${request.reference}: ${request.status}`,
      {
        meta: {
          kind: 'change_request',
          title: `${request.reference} ${request.status}`,
          detail: request.title,
        },
        data: {
          kind: 'change_request',
          projectId: request.projectId,
          changeRequestId: request.id,
          version: request.version,
          status: request.status,
        },
      },
    );
  } catch {
    // Chat cards are supplementary; Scope Guard state remains authoritative.
  }
}
