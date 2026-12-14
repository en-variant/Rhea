import { createHash, randomUUID } from 'node:crypto';
import type { Db } from 'mongodb';
import { getMongoClient } from '@/lib/auth/repo.mongo';
import { ensureMongoIndex } from '@/lib/mongo-indexes';
import type { JobRecord, NotificationRecord, ProjectRecord, ProposalRecord } from './schema';

const globalForMarketplace = globalThis as typeof globalThis & {
  __rheaJobsMemory?: Map<string, JobRecord>;
  __rheaProposalsMemory?: Map<string, ProposalRecord>;
  __rheaProjectsMemory?: Map<string, ProjectRecord>;
  __rheaNotificationsMemory?: Map<string, NotificationRecord>;
  __rheaMarketplaceIndexes?: Promise<void>;
};

function memory() {
  if (!globalForMarketplace.__rheaJobsMemory) globalForMarketplace.__rheaJobsMemory = new Map();
  if (!globalForMarketplace.__rheaProposalsMemory) globalForMarketplace.__rheaProposalsMemory = new Map();
  if (!globalForMarketplace.__rheaProjectsMemory) globalForMarketplace.__rheaProjectsMemory = new Map();
  if (!globalForMarketplace.__rheaNotificationsMemory) globalForMarketplace.__rheaNotificationsMemory = new Map();
  return {
    jobs: globalForMarketplace.__rheaJobsMemory,
    proposals: globalForMarketplace.__rheaProposalsMemory,
    projects: globalForMarketplace.__rheaProjectsMemory,
    notifications: globalForMarketplace.__rheaNotificationsMemory,
  };
}

async function getDb(): Promise<Db | null> {
  if (!process.env.MONGODB_URI?.trim()) return null;
  const client = getMongoClient();
  await client.connect();
  const db = client.db(process.env.MONGODB_DB?.trim() || 'rhea');
  if (!globalForMarketplace.__rheaMarketplaceIndexes) {
    globalForMarketplace.__rheaMarketplaceIndexes = Promise.all([
      ensureMongoIndex(db.collection('jobs'), 'jobs', { id: 1 }, { unique: true }),
      ensureMongoIndex(db.collection('jobs'), 'jobs', { status: 1, updatedAt: -1 }),
      ensureMongoIndex(db.collection('proposals'), 'proposals', { jobId: 1, freelancerUserId: 1 }, { unique: true }),
      ensureMongoIndex(db.collection('projects'), 'projects', { id: 1 }, { unique: true }),
      ensureMongoIndex(db.collection('projects'), 'projects', { jobId: 1, proposalId: 1 }),
      ensureMongoIndex(db.collection('projects'), 'projects', { conversationId: 1 }),
      ensureMongoIndex(db.collection('notifications'), 'notifications', { userId: 1, read: 1, createdAt: -1 }),
    ]).then(() => undefined).catch((error) => {
      globalForMarketplace.__rheaMarketplaceIndexes = undefined;
      throw error;
    });
  }
  await globalForMarketplace.__rheaMarketplaceIndexes;
  return db;
}

function now() { return new Date().toISOString(); }

export async function ensureDirectBriefProject(input: {
  conversationId: string;
  snapshotId: string;
  clientUserId: string;
  freelancerUserId: string;
}): Promise<ProjectRecord> {
  const timestamp = now();
  const id = `project_${createHash('sha256').update(input.conversationId).digest('hex').slice(0, 12)}`;
  const existingCandidates = async (db: Db | null) => {
    if (!db) {
      return Array.from(memory().projects.values()).find((project) =>
        project.conversationId === input.conversationId ||
        (
          project.jobId === '' &&
          project.proposalId === '' &&
          project.snapshotId === input.snapshotId &&
          project.clientUserId === input.clientUserId &&
          project.freelancerUserId === input.freelancerUserId
        ),
      ) ?? null;
    }
    return db.collection<ProjectRecord>('projects').findOne({
      $or: [
        { conversationId: input.conversationId },
        {
          jobId: '',
          proposalId: '',
          snapshotId: input.snapshotId,
          clientUserId: input.clientUserId,
          freelancerUserId: input.freelancerUserId,
        },
      ],
    }, { projection: { _id: 0 } });
  };

  const existing = await existingCandidates(await getDb());
  if (existing) {
    if (existing.conversationId !== input.conversationId) {
      const db = await getDb();
      if (db) {
        await db.collection<ProjectRecord>('projects').updateOne(
          { id: existing.id },
          { $set: { conversationId: input.conversationId, updatedAt: timestamp } },
        );
      } else {
        memory().projects.set(existing.id, {
          ...existing,
          conversationId: input.conversationId,
          updatedAt: timestamp,
        });
      }
    }
    return existing.conversationId === input.conversationId
      ? existing
      : { ...existing, conversationId: input.conversationId, updatedAt: timestamp };
  }

  const project: ProjectRecord = {
    id,
    jobId: '',
    snapshotId: input.snapshotId,
    clientUserId: input.clientUserId,
    freelancerUserId: input.freelancerUserId,
    proposalId: '',
    conversationId: input.conversationId,
    status: 'discussion',
    revisionRound: 0,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  const db = await getDb();
  if (!db) {
    memory().projects.set(project.id, project);
  } else {
    await db.collection<ProjectRecord>('projects').updateOne(
      { id: project.id },
      { $setOnInsert: project },
      { upsert: true },
    );
    const stored = await db.collection<ProjectRecord>('projects').findOne(
      { id: project.id },
      { projection: { _id: 0 } },
    );
    if (stored) return stored;
  }
  return project;
}

export async function createJob(input: Omit<JobRecord, 'id' | 'status' | 'briefVersion' | 'createdAt' | 'updatedAt'>): Promise<JobRecord> {
  const record: JobRecord = { ...input, id: `job_${randomUUID().slice(0, 12)}`, status: 'open', briefVersion: 1, createdAt: now(), updatedAt: now() };
  const db = await getDb();
  if (!db) memory().jobs.set(record.id, record);
  else await db.collection<JobRecord>('jobs').insertOne(record);
  return record;
}

export async function listOpenJobs(): Promise<JobRecord[]> {
  const db = await getDb();
  if (!db) return Array.from(memory().jobs.values()).filter((job) => job.status === 'open').sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return db.collection<JobRecord>('jobs').find({ status: 'open' }, { projection: { _id: 0 } }).sort({ updatedAt: -1 }).toArray();
}

export async function getJob(jobId: string): Promise<JobRecord | null> {
  const db = await getDb();
  if (!db) return memory().jobs.get(jobId) ?? null;
  return db.collection<JobRecord>('jobs').findOne({ id: jobId }, { projection: { _id: 0 } });
}

export async function cancelJob(jobId: string, clientUserId: string): Promise<JobRecord | null> {
  const job = await getJob(jobId);
  if (!job || job.clientUserId !== clientUserId) return null;
  const updated = { ...job, status: 'cancelled' as const, updatedAt: now() };
  const db = await getDb();
  if (!db) memory().jobs.set(jobId, updated);
  else await db.collection<JobRecord>('jobs').updateOne({ id: jobId }, { $set: { status: updated.status, updatedAt: updated.updatedAt } });
  return updated;
}

export async function bumpJobBrief(jobId: string, clientUserId: string): Promise<JobRecord | null> {
  const job = await getJob(jobId);
  if (!job || job.clientUserId !== clientUserId) return null;
  const updated = { ...job, briefVersion: job.briefVersion + 1, updatedAt: now() };
  const db = await getDb();
  if (!db) memory().jobs.set(jobId, updated);
  else await db.collection<JobRecord>('jobs').updateOne({ id: jobId }, { $set: { briefVersion: updated.briefVersion, updatedAt: updated.updatedAt } });
  return updated;
}

export async function createProposal(input: Omit<ProposalRecord, 'id' | 'status' | 'createdAt' | 'updatedAt'>): Promise<{ ok: true; proposal: ProposalRecord } | { ok: false; status: number; error: string }> {
  const db = await getDb();
  if (!db) {
    const existing = Array.from(memory().proposals.values()).find((proposal) => proposal.jobId === input.jobId && proposal.freelancerUserId === input.freelancerUserId);
    if (existing) return { ok: false, status: 409, error: 'You already submitted a proposal for this job.' };
  } else {
    const existing = await db.collection<ProposalRecord>('proposals').findOne({ jobId: input.jobId, freelancerUserId: input.freelancerUserId });
    if (existing) return { ok: false, status: 409, error: 'You already submitted a proposal for this job.' };
  }
  const job = await getJob(input.jobId);
  if (!job || job.status !== 'open') return { ok: false, status: 409, error: 'This job is not open for proposals.' };
  const record: ProposalRecord = { ...input, clientUserId: job.clientUserId, id: `prop_${randomUUID().slice(0, 12)}`, status: 'submitted', createdAt: now(), updatedAt: now() };
  if (!db) memory().proposals.set(record.id, record);
  else await db.collection<ProposalRecord>('proposals').insertOne(record);
  await createNotification(job.clientUserId, 'proposal', 'New proposal received', `${input.freelancerName} submitted a proposal.`, `/client/proposals/${job.id}`);
  return { ok: true, proposal: record };
}

export async function listProposalsForJob(jobId: string): Promise<ProposalRecord[]> {
  const db = await getDb();
  if (!db) return Array.from(memory().proposals.values()).filter((proposal) => proposal.jobId === jobId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return db.collection<ProposalRecord>('proposals').find({ jobId }, { projection: { _id: 0 } }).sort({ createdAt: -1 }).toArray();
}

export async function listProposalsForFreelancer(freelancerUserId: string): Promise<ProposalRecord[]> {
  const db = await getDb();
  if (!db) return Array.from(memory().proposals.values()).filter((proposal) => proposal.freelancerUserId === freelancerUserId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return db.collection<ProposalRecord>('proposals').find({ freelancerUserId }, { projection: { _id: 0 } }).sort({ createdAt: -1 }).toArray();
}

export async function withdrawProposal(proposalId: string, freelancerUserId: string): Promise<ProposalRecord | null> {
  const db = await getDb();
  let proposal: ProposalRecord | null;
  if (!db) proposal = memory().proposals.get(proposalId) ?? null;
  else proposal = await db.collection<ProposalRecord>('proposals').findOne({ id: proposalId }, { projection: { _id: 0 } });
  if (!proposal || proposal.freelancerUserId !== freelancerUserId || proposal.status !== 'submitted') return null;
  const updated = { ...proposal, status: 'withdrawn' as const, updatedAt: now() };
  if (!db) memory().proposals.set(proposalId, updated);
  else await db.collection<ProposalRecord>('proposals').updateOne({ id: proposalId }, { $set: { status: updated.status, updatedAt: updated.updatedAt } });
  return updated;
}

export async function acceptProposal(jobId: string, proposalId: string, clientUserId: string): Promise<{ ok: true; project: ProjectRecord } | { ok: false; status: number; error: string }> {
  const job = await getJob(jobId);
  if (!job || job.clientUserId !== clientUserId) return { ok: false, status: 403, error: 'You do not own this job.' };
  const proposals = await listProposalsForJob(jobId);
  const accepted = proposals.find((proposal) => proposal.id === proposalId);
  if (!accepted) return { ok: false, status: 404, error: 'Proposal not found.' };
  const db = await getDb();
  if (db) {
    const existing = await db.collection<ProjectRecord>('projects').findOne(
      { jobId, proposalId },
      { projection: { _id: 0 } },
    );
    if (existing) return { ok: true, project: existing };
  } else {
    const existing = Array.from(memory().projects.values()).find(
      (project) => project.jobId === jobId && project.proposalId === proposalId,
    );
    if (existing) return { ok: true, project: existing };
  }
  const timestamp = now();
  if (!db) {
    for (const proposal of proposals) memory().proposals.set(proposal.id, { ...proposal, status: proposal.id === proposalId ? 'accepted' : 'declined', updatedAt: timestamp });
    memory().jobs.set(jobId, { ...job, status: 'closed', updatedAt: timestamp });
  } else {
    await db.collection<ProposalRecord>('proposals').updateMany({ jobId }, { $set: { status: 'declined', updatedAt: timestamp } });
    await db.collection<ProposalRecord>('proposals').updateOne({ id: proposalId }, { $set: { status: 'accepted', updatedAt: timestamp } });
    await db.collection<JobRecord>('jobs').updateOne({ id: jobId }, { $set: { status: 'closed', updatedAt: timestamp } });
  }
  const project: ProjectRecord = { id: `project_${randomUUID().slice(0, 12)}`, jobId, snapshotId: job.snapshotId, clientUserId, freelancerUserId: accepted.freelancerUserId, proposalId, status: 'discussion', revisionRound: 0, createdAt: timestamp, updatedAt: timestamp };
  if (!db) memory().projects.set(project.id, project);
  else {
    await db.collection<ProjectRecord>('projects').updateOne(
      { jobId, proposalId },
      { $setOnInsert: project },
      { upsert: true },
    );
    const stored = await db.collection<ProjectRecord>('projects').findOne(
      { jobId, proposalId },
      { projection: { _id: 0 } },
    );
    if (stored) return { ok: true, project: stored };
  }
  await createNotification(clientUserId, 'acceptance', 'Proposal accepted', `You accepted ${accepted.freelancerName}'s proposal.`, `/workspace`);
  await createNotification(accepted.freelancerUserId, 'acceptance', 'Your proposal was accepted', `The client accepted your proposal for ${job.title}.`, `/freelancer/projects`);
  return { ok: true, project };
}

export async function listProjectsForUser(userId: string): Promise<ProjectRecord[]> {
  const db = await getDb();
  if (!db) return Array.from(memory().projects.values()).filter((project) => project.clientUserId === userId || project.freelancerUserId === userId).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return db.collection<ProjectRecord>('projects').find({ $or: [{ clientUserId: userId }, { freelancerUserId: userId }] }, { projection: { _id: 0 } }).sort({ updatedAt: -1 }).toArray();
}

export async function getProjectForParticipant(
  projectId: string,
  userId: string,
): Promise<{ ok: true; project: ProjectRecord } | { ok: false; status: number; error: string }> {
  const db = await getDb();
  const project = !db
    ? Array.from(memory().projects.values()).find((item) => item.id === projectId) ?? null
    : await db.collection<ProjectRecord>('projects').findOne({ id: projectId }, { projection: { _id: 0 } });
  if (!project) return { ok: false, status: 404, error: 'Project not found.' };
  if (project.clientUserId !== userId && project.freelancerUserId !== userId) {
    return { ok: false, status: 404, error: 'Project not found.' };
  }
  return { ok: true, project };
}

export async function transitionProject(projectId: string, userId: string, status: ProjectRecord['status'], note?: string): Promise<{ ok: true; project: ProjectRecord } | { ok: false; status: number; error: string }> {
  const db = await getDb();
  let project: ProjectRecord | null;
  if (!db) project = Array.from(memory().projects.values()).find((item) => item.id === projectId) ?? null;
  else project = await db.collection<ProjectRecord>('projects').findOne({ id: projectId }, { projection: { _id: 0 } });
  if (!project) return { ok: false, status: 404, error: 'Project not found.' };
  const isClient = project.clientUserId === userId;
  const isFreelancer = project.freelancerUserId === userId;
  if (!isClient && !isFreelancer) return { ok: false, status: 403, error: 'You are not a project participant.' };
  const allowed: Record<ProjectRecord['status'], ProjectRecord['status'][]> = {
    discussion: ['accepted', 'cancelled'], accepted: ['in_progress', 'cancelled'], in_progress: ['in_review', 'cancelled'], in_review: ['completed', 'in_progress', 'cancelled'], completed: [], cancelled: [],
  };
  if (!allowed[project.status].includes(status)) return { ok: false, status: 409, error: 'That project status transition is not allowed.' };
  const clientOnly = (project.status === 'discussion' && status === 'accepted') || (project.status === 'in_review' && (status === 'completed' || status === 'in_progress'));
  const freelancerOnly = (project.status === 'accepted' && status === 'in_progress') || (project.status === 'in_progress' && status === 'in_review');
  if ((clientOnly && !isClient) || (freelancerOnly && !isFreelancer)) {
    return { ok: false, status: 403, error: 'Your role cannot perform this project status update.' };
  }
  const updated = { ...project, status, revisionRound: status === 'in_review' ? project.revisionRound + 1 : project.revisionRound, updatedAt: now() };
  if (!db) memory().projects.set(projectId, updated);
  else await db.collection<ProjectRecord>('projects').updateOne({ id: projectId }, { $set: { status, revisionRound: updated.revisionRound, updatedAt: updated.updatedAt } });
  const recipient = isClient ? project.freelancerUserId : project.clientUserId;
  const link = isClient ? '/freelancer/projects' : '/workspace';
  await createNotification(recipient, 'status', 'Project status changed', note || `Project moved to ${status.replace('_', ' ')}.`, link);
  return { ok: true, project: updated };
}

export async function createNotification(userId: string, type: NotificationRecord['type'], title: string, body: string, link?: string): Promise<NotificationRecord> {
  const record: NotificationRecord = { id: `notif_${randomUUID().slice(0, 12)}`, userId, type, title, body, link, read: false, createdAt: now() };
  const db = await getDb();
  if (!db) memory().notifications.set(record.id, record);
  else await db.collection<NotificationRecord>('notifications').insertOne(record);
  return record;
}

export async function listNotifications(userId: string): Promise<NotificationRecord[]> {
  const db = await getDb();
  if (!db) return Array.from(memory().notifications.values()).filter((item) => item.userId === userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return db.collection<NotificationRecord>('notifications').find({ userId }, { projection: { _id: 0 } }).sort({ createdAt: -1 }).limit(100).toArray();
}

export async function markNotificationsRead(userId: string): Promise<void> {
  const db = await getDb();
  if (!db) {
    for (const [id, item] of memory().notifications) if (item.userId === userId) memory().notifications.set(id, { ...item, read: true });
  } else await db.collection<NotificationRecord>('notifications').updateMany({ userId, read: false }, { $set: { read: true } });
}
