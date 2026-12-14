import { createHash, randomUUID } from 'node:crypto';
import type { Db } from 'mongodb';
import type { AttachmentMeta, AttachmentData } from './attachments';
import { getMongoClient } from '@/lib/auth/repo.mongo';
import { ensureMongoIndex } from '@/lib/mongo-indexes';
import { createNotification } from '@/lib/marketplace/repo';
import type {
  ConversationRecord,
  MessageRecord,
  ReportRecord,
} from './schema';
import { normalizeIdentityId, sameIdentityId } from './identity';

const MAX_OPEN_REQUESTS_PER_BRIEF = 3;
const RATE_PER_MIN = 20;
const RATE_PER_DAY = 300;

export interface ScheduledReplyRecord {
  id: string;
  conversationId: string;
  senderUserId: string;
  body: string;
  dueAt: string;
  delivered: boolean;
  expiresAt: Date;
}

const globalForChat = globalThis as typeof globalThis & {
  __rheaConversationsMem?: Map<string, ConversationRecord>;
  __rheaMessagesMem?: MessageRecord[];
  __rheaReportsMem?: ReportRecord[];
  __rheaScheduledRepliesMem?: ScheduledReplyRecord[];
  __rheaChatRateMem?: Map<string, { minStart: number; minCount: number; dayStart: number; dayCount: number }>;
  __rheaChatIndexesReady?: boolean;
  __rheaChatSequencesMem?: Map<string, number>;
};

function getMem() {
  if (!globalForChat.__rheaConversationsMem) {
    globalForChat.__rheaConversationsMem = new Map();
  }
  if (!globalForChat.__rheaMessagesMem) {
    globalForChat.__rheaMessagesMem = [];
  }
  if (!globalForChat.__rheaReportsMem) {
    globalForChat.__rheaReportsMem = [];
  }
  if (!globalForChat.__rheaScheduledRepliesMem) {
    globalForChat.__rheaScheduledRepliesMem = [];
  }
  if (!globalForChat.__rheaChatRateMem) {
    globalForChat.__rheaChatRateMem = new Map();
  }
  if (!globalForChat.__rheaChatSequencesMem) {
    globalForChat.__rheaChatSequencesMem = new Map();
  }
  return {
    conversations: globalForChat.__rheaConversationsMem,
    messages: globalForChat.__rheaMessagesMem,
    reports: globalForChat.__rheaReportsMem,
    scheduled: globalForChat.__rheaScheduledRepliesMem,
    rates: globalForChat.__rheaChatRateMem,
    sequences: globalForChat.__rheaChatSequencesMem,
  };
}

export function _resetChatMemoryForTest(): void {
  globalForChat.__rheaConversationsMem?.clear();
  if (globalForChat.__rheaMessagesMem) globalForChat.__rheaMessagesMem.length = 0;
  if (globalForChat.__rheaReportsMem) globalForChat.__rheaReportsMem.length = 0;
  if (globalForChat.__rheaScheduledRepliesMem) {
    globalForChat.__rheaScheduledRepliesMem.length = 0;
  }
  globalForChat.__rheaChatRateMem?.clear();
  globalForChat.__rheaChatSequencesMem?.clear();
}

async function getChatDb(): Promise<Db | null> {
  if (!process.env.MONGODB_URI?.trim()) return null;
  const client = getMongoClient();
  await client.connect();
  const db = client.db(process.env.MONGODB_DB?.trim() || 'rhea');
  if (!globalForChat.__rheaChatIndexesReady) {
    await Promise.all([
      ensureMongoIndex(db.collection('conversations'), 'conversations', { id: 1 }, { unique: true }),
      ensureMongoIndex(db.collection('conversations'), 'conversations', { clientUserId: 1, updatedAt: -1 }),
      ensureMongoIndex(db.collection('conversations'), 'conversations', { freelancerUserId: 1, updatedAt: -1 }),
      ensureMongoIndex(db.collection('messages'), 'messages', { conversationId: 1, createdAt: 1 }),
      ensureMongoIndex(db.collection('messages'), 'messages', { id: 1 }, { unique: true }),
      ensureMongoIndex(db.collection('reports'), 'reports', { conversationId: 1 }),
      ensureMongoIndex(db.collection('scheduledReplies'), 'scheduledReplies', { expiresAt: 1 }, { expireAfterSeconds: 0 }),
    ]);
    globalForChat.__rheaChatIndexesReady = true;
  }
  return db;
}

async function allocateMessageSequence(db: Db | null, conversationId: string): Promise<number> {
  if (db) {
    const counters = db.collection<{ _id: string; value: number }>('messageSequences');
    const allocated = await counters.findOneAndUpdate(
      { _id: conversationId },
      { $inc: { value: 1 } },
      { upsert: true, returnDocument: 'after' },
    );
    return allocated?.value ?? 1;
  }
  const { sequences } = getMem();
  const sequence = (sequences.get(conversationId) ?? 0) + 1;
  sequences.set(conversationId, sequence);
  return sequence;
}

export function checkChatRateLimit(userId: string): {
  allowed: boolean;
  retryAfterSeconds: number;
} {
  const { rates } = getMem();
  const now = Date.now();
  const cur = rates.get(userId) ?? {
    minStart: now,
    minCount: 0,
    dayStart: now,
    dayCount: 0,
  };
  if (now - cur.minStart >= 60_000) {
    cur.minStart = now;
    cur.minCount = 0;
  }
  if (now - cur.dayStart >= 86_400_000) {
    cur.dayStart = now;
    cur.dayCount = 0;
  }
  if (cur.minCount >= RATE_PER_MIN) {
    rates.set(userId, cur);
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((cur.minStart + 60_000 - now) / 1000)),
    };
  }
  if (cur.dayCount >= RATE_PER_DAY) {
    rates.set(userId, cur);
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((cur.dayStart + 86_400_000 - now) / 1000)),
    };
  }
  cur.minCount += 1;
  cur.dayCount += 1;
  rates.set(userId, cur);
  return { allowed: true, retryAfterSeconds: 0 };
}

export async function createConversationRequest(input: {
  clientUserId: string;
  clientName: string;
  freelancerUserId: string;
  freelancerName: string;
  snapshotId: string;
  note: string;
  isDemo: boolean;
}): Promise<
  | { ok: true; conversation: ConversationRecord }
  | { ok: false; status: number; error: string }
> {
  if (input.clientUserId === input.freelancerUserId) {
    return { ok: false, status: 400, error: 'You cannot send a brief to yourself.' };
  }

  const db = await getChatDb();
  const now = new Date().toISOString();

  if (!db) {
    const { conversations, messages } = getMem();
    const list = Array.from(conversations.values());
    const openForBrief = list.filter(
      (c) =>
        c.clientUserId === input.clientUserId &&
        c.snapshotId === input.snapshotId &&
        (c.status === 'requested' || c.status === 'accepted'),
    );
    if (openForBrief.some((c) => c.freelancerUserId === input.freelancerUserId)) {
      return {
        ok: false,
        status: 409,
        error: 'You already sent this brief to this freelancer.',
      };
    }
    if (openForBrief.length >= MAX_OPEN_REQUESTS_PER_BRIEF) {
      return {
        ok: false,
        status: 400,
        error: 'You can send a brief to up to 3 freelancers at once.',
      };
    }

    const conv: ConversationRecord = {
      id: `conv_${randomUUID().slice(0, 12)}`,
      clientUserId: input.clientUserId,
      clientName: input.clientName,
      freelancerUserId: input.freelancerUserId,
      freelancerName: input.freelancerName,
      senderId: input.clientUserId,
      recipientId: input.freelancerUserId,
      snapshotId: input.snapshotId,
      status: input.isDemo ? 'accepted' : 'requested',
      clientUnread: 0,
      freelancerUnread: 1,
      blockedBy: null,
      hiddenFor: [],
      isDemo: input.isDemo,
      createdAt: now,
      updatedAt: now,
    };
    conversations.set(conv.id, conv);
    const sequence = await allocateMessageSequence(null, conv.id);
    messages.push({
      id: `msg_${randomUUID().slice(0, 12)}`,
      conversationId: conv.id,
      senderUserId: input.clientUserId,
      kind: 'brief',
      body: input.note || 'Sent project brief snapshot for review.',
      sequence,
      createdAt: now,
    });
    return { ok: true, conversation: conv };
  }

  const col = db.collection<ConversationRecord>('conversations');
  const openForBrief = await col
    .find({
      clientUserId: input.clientUserId,
      snapshotId: input.snapshotId,
      status: { $in: ['requested', 'accepted'] },
    })
    .toArray();
  if (openForBrief.some((c) => c.freelancerUserId === input.freelancerUserId)) {
    return {
      ok: false,
      status: 409,
      error: 'You already sent this brief to this freelancer.',
    };
  }
  if (openForBrief.length >= MAX_OPEN_REQUESTS_PER_BRIEF) {
    return {
      ok: false,
      status: 400,
      error: 'You can send a brief to up to 3 freelancers at once.',
    };
  }

  const conv: ConversationRecord = {
    id: `conv_${randomUUID().slice(0, 12)}`,
    clientUserId: input.clientUserId,
    clientName: input.clientName,
    freelancerUserId: input.freelancerUserId,
    freelancerName: input.freelancerName,
    senderId: input.clientUserId,
    recipientId: input.freelancerUserId,
    snapshotId: input.snapshotId,
    status: input.isDemo ? 'accepted' : 'requested',
    clientUnread: 0,
    freelancerUnread: 1,
    blockedBy: null,
    hiddenFor: [],
    isDemo: input.isDemo,
    createdAt: now,
    updatedAt: now,
  };
  await col.insertOne(conv);
  const sequence = await allocateMessageSequence(db, conv.id);
  await db.collection<MessageRecord>('messages').insertOne({
    id: `msg_${randomUUID().slice(0, 12)}`,
    conversationId: conv.id,
    senderUserId: input.clientUserId,
    kind: 'brief',
    body: input.note || 'Sent project brief snapshot for review.',
    sequence,
    createdAt: now,
  });
  return { ok: true, conversation: conv };
}

export function isMemorySnapshotParticipant(snapshotId: string, userId: string): boolean {
  return Array.from(getMem().conversations.values()).some(c =>
    c.snapshotId === snapshotId && (c.clientUserId === userId || c.freelancerUserId === userId));
}

export async function listConversationsForUser(
  userId: string,
): Promise<{ conversations: ConversationRecord[]; unreadTotal: number }> {
  const db = await getChatDb();
  let list: ConversationRecord[];

  if (!db) {
    list = Array.from(getMem().conversations.values())
      .filter(
        (c) =>
          (c.clientUserId === userId || c.freelancerUserId === userId) &&
          !c.hiddenFor.includes(userId) &&
          !(c.status === 'withdrawn' && c.freelancerUserId === userId),
      )
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  } else {
    list = await db
      .collection<ConversationRecord>('conversations')
      .find(
        {
          $or: [{ clientUserId: userId }, { freelancerUserId: userId }],
          hiddenFor: { $ne: userId },
        },
        { projection: { _id: 0 } },
      )
      .sort({ updatedAt: -1 })
      .limit(100)
      .toArray();
    list = list.filter(
      (c) => !(c.status === 'withdrawn' && c.freelancerUserId === userId),
    );
  }

  list = list.map((conversation) => conversationForViewer(conversation, userId));
  const unreadTotal = list.reduce(
    (sum, c) =>
      sum +
      (c.clientUserId === userId ? c.clientUnread : c.freelancerUnread),
    0,
  );
  return { conversations: list, unreadTotal };
}

export function conversationForViewer(
  conversation: ConversationRecord,
  viewerId: string,
): ConversationRecord {
  const senderId =
    normalizeIdentityId(conversation.senderId) ??
    normalizeIdentityId(conversation.clientUserId) ??
    '';
  const recipientId =
    normalizeIdentityId(conversation.recipientId) ??
    normalizeIdentityId(conversation.freelancerUserId) ??
    '';
  return {
    ...conversation,
    senderId,
    recipientId,
    viewerCanAccept:
      conversation.status === 'requested' && sameIdentityId(viewerId, recipientId),
    viewerCanDecline:
      conversation.status === 'requested' && sameIdentityId(viewerId, recipientId),
    viewerCanWithdraw:
      conversation.status === 'requested' && sameIdentityId(viewerId, senderId),
  };
}

function withoutViewerPermissions(
  conversation: ConversationRecord,
): ConversationRecord {
  const stored = { ...conversation };
  delete stored.viewerCanAccept;
  delete stored.viewerCanDecline;
  delete stored.viewerCanWithdraw;
  return stored;
}

function withoutAttachmentData(
  message: MessageRecord,
): MessageRecord {
  const publicMessage = { ...message };
  // Scope requests carry only the participant-authorized reference, not file
  // bytes or full proposals. Keeping it lets either participant open the card.
  if (publicMessage.attachmentData?.kind !== 'change_request') delete publicMessage.attachmentData;
  return publicMessage;
}

export type ConversationMessagePreview = Pick<
  MessageRecord,
  'id' | 'senderUserId' | 'kind' | 'body' | 'label' | 'attachment' | 'createdAt'
>;

export async function getLatestMessagePreviews(
  conversations: ConversationRecord[],
): Promise<Record<string, ConversationMessagePreview>> {
  const conversationIds = conversations.map((conversation) => conversation.id);
  if (conversationIds.length === 0) return {};

  const db = await getChatDb();
  let latest: MessageRecord[];
  if (!db) {
    const latestByConversation = new Map<string, MessageRecord>();
    for (const message of getMem().messages) {
      if (!conversationIds.includes(message.conversationId)) continue;
      const current = latestByConversation.get(message.conversationId);
      if (
        !current ||
        (message.sequence ?? 0) > (current.sequence ?? 0) ||
        ((message.sequence ?? 0) === (current.sequence ?? 0) &&
          message.createdAt > current.createdAt)
      ) {
        latestByConversation.set(message.conversationId, message);
      }
    }
    latest = [...latestByConversation.values()];
  } else {
    const grouped = await db
      .collection<MessageRecord>('messages')
      .aggregate<{ _id: string; latest: MessageRecord }>([
        { $match: { conversationId: { $in: conversationIds } } },
        { $sort: { conversationId: 1, sequence: 1, createdAt: 1, id: 1 } },
        {
          $project: {
            conversationId: 1,
            id: 1,
            senderUserId: 1,
            kind: 1,
            body: 1,
            label: 1,
            attachment: 1,
            createdAt: 1,
            sequence: 1,
          },
        },
        { $group: { _id: '$conversationId', latest: { $last: '$$ROOT' } } },
      ])
      .toArray();
    latest = grouped.map(({ latest: message }) => message);
  }

  return Object.fromEntries(
    latest.map(({ conversationId, id, senderUserId, kind, body, label, attachment, createdAt }) => [
      conversationId,
      { id, senderUserId, kind, body, label, attachment, createdAt },
    ]),
  );
}

export async function getConversationForParticipant(
  conversationId: string,
  userId: string,
): Promise<
  | { ok: true; conversation: ConversationRecord }
  | { ok: false; status: 403 | 404; error: string }
> {
  const db = await getChatDb();
  const conv = !db
    ? getMem().conversations.get(conversationId) ?? null
    : await db
        .collection<ConversationRecord>('conversations')
        .findOne({ id: conversationId }, { projection: { _id: 0 } });

  if (!conv) return { ok: false, status: 404, error: 'Conversation not found.' };
  if (!sameIdentityId(conv.clientUserId, userId) && !sameIdentityId(conv.freelancerUserId, userId)) {
    return { ok: false, status: 404, error: 'Conversation not found.' };
  }
  return { ok: true, conversation: conversationForViewer(conv, userId) };
}

export async function updateConversationAction(
  conversationId: string,
  userId: string,
  action: 'accept' | 'decline' | 'withdraw' | 'block' | 'report' | 'hide' | 'close',
  reason?: string,
): Promise<
  | { ok: true; conversation: ConversationRecord }
  | { ok: false; status: number; error: string }
> {
  const found = await getConversationForParticipant(conversationId, userId);
  if (!found.ok) return found;
  const conv = { ...found.conversation };
  const now = new Date().toISOString();
  const senderId = conv.senderId ?? conv.clientUserId;
  const recipientId = conv.recipientId ?? conv.freelancerUserId;

  if (action === 'accept' || action === 'decline' || action === 'withdraw') {
    const requiredActor = action === 'withdraw' ? senderId : recipientId;
    if (!sameIdentityId(requiredActor, userId)) {
      return { ok: false, status: 403, error: 'You are not allowed to perform this request action.' };
    }
    if (action === 'accept' && conv.status === 'accepted') {
      return { ok: true, conversation: conv };
    }
    if (conv.status !== 'requested') {
      return { ok: false, status: 409, error: 'This request is no longer pending.' };
    }

    const db = await getChatDb();
    const nextStatus: ConversationRecord['status'] = action === 'accept'
      ? 'accepted'
      : action === 'decline'
        ? 'declined'
        : 'withdrawn';
    const set = {
      status: nextStatus,
      updatedAt: now,
      ...(action === 'decline' && reason ? { declineReason: reason } : {}),
    };
    const inc = action === 'accept' || action === 'decline'
      ? { clientUnread: 1 }
      : {};

    if (!db) {
      const current = getMem().conversations.get(conv.id);
      if (!current) return { ok: false, status: 404, error: 'Conversation not found.' };
      if (current.status !== 'requested') {
        if (action === 'accept' && current.status === 'accepted') {
          return { ok: true, conversation: conversationForViewer(current, userId) };
        }
        return { ok: false, status: 409, error: 'This request is no longer pending.' };
      }
      const updated = conversationForViewer({
        ...current,
        ...set,
        ...(action === 'accept' || action === 'decline'
          ? { clientUnread: current.clientUnread + 1 }
          : {}),
      }, userId);
      getMem().conversations.set(updated.id, withoutViewerPermissions(updated));
      return { ok: true, conversation: updated };
    }

    const result = await db.collection<ConversationRecord>('conversations').findOneAndUpdate(
      { id: conv.id, status: 'requested' },
      { $set: set, ...(Object.keys(inc).length ? { $inc: inc } : {}) },
      { returnDocument: 'after', projection: { _id: 0 } },
    );
    if (result) return { ok: true, conversation: conversationForViewer(result, userId) };

    const current = await db.collection<ConversationRecord>('conversations').findOne(
      { id: conv.id },
      { projection: { _id: 0 } },
    );
    if (!current) return { ok: false, status: 404, error: 'Conversation not found.' };
    if (
      action === 'accept' &&
      current.status === 'accepted' &&
      sameIdentityId(current.recipientId ?? current.freelancerUserId, userId)
    ) {
      return { ok: true, conversation: conversationForViewer(current, userId) };
    }
    return { ok: false, status: 409, error: 'This request is no longer pending.' };
  }

  if (action === 'block') {
    conv.blockedBy = userId;
    conv.status = 'closed';
  } else if (action === 'close') {
    conv.status = 'closed';
  } else if (action === 'hide') {
    if (!conv.hiddenFor.includes(userId)) {
      conv.hiddenFor = [...conv.hiddenFor, userId];
    }
  } else if (action === 'report') {
    const rep: ReportRecord = {
      id: `rep_${randomUUID().slice(0, 12)}`,
      conversationId,
      reporterUserId: userId,
      reason: reason || 'Reported by participant',
      createdAt: now,
    };
    const db = await getChatDb();
    if (!db) {
      getMem().reports.push(rep);
    } else {
      await db.collection<ReportRecord>('reports').insertOne(rep);
    }
  }

  conv.updatedAt = now;
  const db = await getChatDb();
  if (!db) {
    getMem().conversations.set(conv.id, withoutViewerPermissions(conv));
  } else {
    await db
      .collection<ConversationRecord>('conversations')
      .updateOne({ id: conv.id }, { $set: withoutViewerPermissions(conv) });
  }
  return { ok: true, conversation: conversationForViewer(conv, userId) };
}

export async function scheduleAutomatedDemoReply(input: {
  conversationId: string;
  senderUserId: string;
  body: string;
  delayMs?: number;
}): Promise<void> {
  const dueAt = new Date(Date.now() + (input.delayMs ?? 1500)).toISOString();
  const record: ScheduledReplyRecord = {
    id: `srep_${randomUUID().slice(0, 12)}`,
    conversationId: input.conversationId,
    senderUserId: input.senderUserId,
    body: input.body,
    dueAt,
    delivered: false,
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
  };
  const db = await getChatDb();
  if (!db) {
    getMem().scheduled.push(record);
    return;
  }
  await db.collection<ScheduledReplyRecord>('scheduledReplies').insertOne(record);
}

async function deliverDueScheduledReplies(
  conversationId: string,
): Promise<void> {
  const nowIso = new Date().toISOString();
  const db = await getChatDb();
  if (!db) {
    const { scheduled, messages, conversations } = getMem();
    const due = scheduled.filter(
      (r) => r.conversationId === conversationId && !r.delivered && r.dueAt <= nowIso,
    );
    for (const r of due) {
      r.delivered = true;
      messages.push({
        id: `msg_${randomUUID().slice(0, 12)}`,
        conversationId,
        senderUserId: r.senderUserId,
        kind: 'text',
        body: r.body,
        label: 'Automated demo reply',
        createdAt: r.dueAt,
      });
      const conv = conversations.get(conversationId);
      if (conv) {
        conversations.set(conversationId, {
          ...conv,
          clientUnread: conv.clientUnread + 1,
          updatedAt: r.dueAt,
        });
      }
    }
    return;
  }

  const sCol = db.collection<ScheduledReplyRecord>('scheduledReplies');
  const due = await sCol
    .find({ conversationId, delivered: false, dueAt: { $lte: nowIso } })
    .toArray();
  for (const r of due) {
    const upd = await sCol.updateOne(
      { id: r.id, delivered: false },
      { $set: { delivered: true } },
    );
    if (upd.modifiedCount > 0) {
      const sequence = await allocateMessageSequence(db, conversationId);
      await db.collection<MessageRecord>('messages').insertOne({
        id: `msg_${randomUUID().slice(0, 12)}`,
        conversationId,
        senderUserId: r.senderUserId,
        kind: 'text',
        body: r.body,
        sequence,
        label: 'Automated demo reply',
        createdAt: r.dueAt,
      });
      await db.collection<ConversationRecord>('conversations').updateOne(
        { id: conversationId },
        { $inc: { clientUnread: 1 }, $set: { updatedAt: r.dueAt } },
      );
    }
  }
}

export async function listMessagesForParticipant(
  conversationId: string,
  userId: string,
  afterId?: string | null,
): Promise<
  | { ok: true; conversation: ConversationRecord; messages: MessageRecord[] }
  | { ok: false; status: 403 | 404; error: string }
> {
  const found = await getConversationForParticipant(conversationId, userId);
  if (!found.ok) return found;
  void afterId;

  await deliverDueScheduledReplies(conversationId);

  const db = await getChatDb();
  let all: MessageRecord[];
  const unreadField = sameIdentityId(found.conversation.clientUserId, userId)
    ? 'clientUnread'
    : 'freelancerUnread';
  const readConversation = { ...found.conversation, [unreadField]: 0 };
  if (!db) {
    all = getMem().messages
      .filter((m) => m.conversationId === conversationId)
      .sort((a, b) => (a.sequence ?? 0) - (b.sequence ?? 0) || a.createdAt.localeCompare(b.createdAt));
    const conv = getMem().conversations.get(conversationId);
    if (conv) {
      getMem().conversations.set(conversationId, {
        ...conv,
        [unreadField]: 0,
      });
    }
  } else {
    all = await db
      .collection<MessageRecord>('messages')
      .aggregate<MessageRecord>([
        { $match: { conversationId } },
        { $sort: { sequence: -1, createdAt: -1, id: -1 } },
        { $limit: 200 },
        { $set: { attachmentData: { $cond: [{ $eq: ['$attachmentData.kind', 'change_request'] }, '$attachmentData', '$$REMOVE'] } } },
        { $unset: '_id' },
      ]).toArray();
    all.reverse();
    await db
      .collection<ConversationRecord>('conversations')
      .updateOne({ id: conversationId }, { $set: { [unreadField]: 0 } });
  }

  // A sequence number is allocation order, not guaranteed insert order. Return a
  // bounded snapshot for cursor polling and let the client deduplicate by id;
  // this prevents a slower insert with a lower sequence from being missed.
  const result = all;
  return { ok: true, conversation: readConversation, messages: result.map(withoutAttachmentData) };
}

export async function sendMessageInConversation(
  conversationId: string,
  senderUserId: string,
  body: string,
  attachment?: { meta: AttachmentMeta; data: AttachmentData },
): Promise<
  | { ok: true; message: MessageRecord }
  | { ok: false; status: number; error: string; retryAfterSeconds?: number }
> {
  const found = await getConversationForParticipant(conversationId, senderUserId);
  if (!found.ok) return found;
  const conv = found.conversation;

  if (conv.blockedBy || conv.status === 'closed' || conv.status === 'declined' || conv.status === 'withdrawn') {
    return {
      ok: false,
      status: 403,
      error: 'This conversation is closed and cannot receive new messages.',
    };
  }

  if (attachment && (
    conv.status !== 'accepted' ||
    (
      attachment.meta.kind !== 'file' &&
      attachment.meta.kind !== 'change_request' &&
      conv.freelancerUserId !== senderUserId
    )
  )) {
    return { ok:false,status:403,error:'Accept the request first. Only its freelancer can send a proposal.' };
  }
  const db = await getChatDb();
  const attachmentId = attachment ? 'msg_' + createHash('sha256').update(JSON.stringify([conversationId,senderUserId,attachment])).digest('hex').slice(0,32) : null;
  if (attachmentId) {
    const previous = db ? await db.collection<MessageRecord>('messages').findOne({id:attachmentId},{projection:{_id:0,attachmentData:0}}) : getMem().messages.find(m=>m.id===attachmentId);
    if (previous) return { ok: true, message: withoutAttachmentData(previous) };
  }
  const rate = checkChatRateLimit(senderUserId);
  if (!rate.allowed) {
    return {
      ok: false,
      status: 429,
      error: 'Too many messages sent. Please wait a moment.',
      retryAfterSeconds: rate.retryAfterSeconds,
    };
  }

  const now = new Date().toISOString();
  const sequence = await allocateMessageSequence(db, conversationId);
  const msg: MessageRecord = {
    id: attachmentId ?? `msg_${randomUUID().slice(0, 12)}`,
    conversationId,
    senderUserId,
    kind: attachment
      ? (attachment.meta.kind === 'file'
          ? 'attachment'
          : attachment.meta.kind === 'change_request'
            ? 'change_request'
            : 'proposal')
      : 'text',
    body,
    ...(sequence ? { sequence } : {}),
    ...(attachment ? {attachment:attachment.meta, attachmentData:attachment.data} : {}),
    createdAt: now,
  };

  const isClient = conv.clientUserId === senderUserId;
  if (!db) {
    getMem().messages.push(msg);
    getMem().conversations.set(conversationId, {
      ...conv,
      clientUnread: isClient ? conv.clientUnread : conv.clientUnread + 1,
      freelancerUnread: isClient ? conv.freelancerUnread + 1 : conv.freelancerUnread,
      updatedAt: now,
    });
  } else {
    if (attachmentId) {
      // Atomic deduplication on retries (the proposal remains immutable).
      const result = await db.collection<MessageRecord>('messages').updateOne({id:attachmentId},{$setOnInsert:msg},{upsert:true});
      if (!result.upsertedCount) return { ok: true, message: withoutAttachmentData(msg) };
    } else await db.collection<MessageRecord>('messages').insertOne(msg);
    await db.collection<ConversationRecord>('conversations').updateOne(
      { id: conversationId },
      {
        $inc: isClient ? { freelancerUnread: 1 } : { clientUnread: 1 },
        $set: { updatedAt: now },
      },
    );
  }

  const publicMessage = withoutAttachmentData(msg);
  const recipientUserId = isClient ? conv.freelancerUserId : conv.clientUserId;
  await createNotification(
    recipientUserId,
    'message',
    'New message',
    body.slice(0, 120),
    `/inbox/${conversationId}`,
  ).catch(() => {});
  return { ok: true, message: publicMessage };
}

export async function getMessageAttachment(conversationId: string, userId: string, messageId: string) {
  const found = await getConversationForParticipant(conversationId,userId);
  if (!found.ok) return found;
  const db = await getChatDb();
  const message = db ? await db.collection<MessageRecord>('messages').findOne({conversationId,id:messageId},{projection:{_id:0}})
    : getMem().messages.find(m=>m.conversationId===conversationId && m.id===messageId);
  if (!message?.attachment || !message.attachmentData) return {ok:false as const,status:404,error:'Attachment not found.'};
  return {ok:true as const,attachment:message.attachment,data:message.attachmentData,createdAt:message.createdAt,snapshotId:found.conversation.snapshotId};
}

export async function assignConversationProjectId(
  conversationId: string,
  freelancerUserId: string,
  projectId: string,
): Promise<
  | { ok: true; conversation: ConversationRecord }
  | { ok: false; status: number; error: string }
> {
  const found = await getConversationForParticipant(conversationId, freelancerUserId);
  if (!found.ok) return found;
  const conversation = found.conversation;
  if (
    !sameIdentityId(conversation.recipientId ?? conversation.freelancerUserId, freelancerUserId) ||
    conversation.status !== 'accepted'
  ) {
    return { ok: false, status: 403, error: 'Only the accepted freelancer can open this project.' };
  }
  if (conversation.projectId) {
    return conversation.projectId === projectId
      ? { ok: true, conversation }
      : { ok: false, status: 409, error: 'This request is already linked to another project.' };
  }

  const db = await getChatDb();
  if (!db) {
    const current = getMem().conversations.get(conversationId);
    if (!current) return { ok: false, status: 404, error: 'Conversation not found.' };
    if (current.projectId && current.projectId !== projectId) {
      return { ok: false, status: 409, error: 'This request is already linked to another project.' };
    }
    const updated = { ...current, projectId, updatedAt: new Date().toISOString() };
    getMem().conversations.set(conversationId, withoutViewerPermissions(updated));
    return { ok: true, conversation: conversationForViewer(updated, freelancerUserId) };
  }

  const result = await db.collection<ConversationRecord>('conversations').updateOne(
    {
      id: conversationId,
      status: 'accepted',
      freelancerUserId,
      $or: [
        { projectId: { $exists: false } },
        { projectId: { $type: 'null' } },
        { projectId },
      ],
    },
    { $set: { projectId, updatedAt: new Date().toISOString() } },
  );
  const current = await db.collection<ConversationRecord>('conversations').findOne(
    { id: conversationId },
    { projection: { _id: 0 } },
  );
  if (!current) return { ok: false, status: 404, error: 'Conversation not found.' };
  if (!result.matchedCount && current.projectId !== projectId) {
    return { ok: false, status: 409, error: 'This request is already linked to another project.' };
  }
  return { ok: true, conversation: conversationForViewer(current, freelancerUserId) };
}

export async function createAcceptanceSystemEvent(
  conversationId: string,
  freelancerUserId: string,
  projectId: string,
): Promise<
  | { ok: true; message: MessageRecord }
  | { ok: false; status: number; error: string }
> {
  const found = await getConversationForParticipant(conversationId, freelancerUserId);
  if (!found.ok) return found;
  const conversation = found.conversation;
  if (
    conversation.status !== 'accepted' ||
    !sameIdentityId(conversation.recipientId ?? conversation.freelancerUserId, freelancerUserId) ||
    conversation.projectId !== projectId
  ) {
    return { ok: false, status: 403, error: 'Only the accepted freelancer can record this event.' };
  }

  const id = `msg_${createHash('sha256').update(`accepted:${conversationId}`).digest('hex').slice(0, 32)}`;
  const db = await getChatDb();
  if (!db) {
    const messages = getMem().messages;
    const existing = messages.find((message) => message.id === id);
    if (existing) return { ok: true, message: existing };
    const message: MessageRecord = {
      id,
      conversationId,
      senderUserId: freelancerUserId,
      requestId: conversationId,
      projectId,
      snapshotId: conversation.snapshotId,
      kind: 'system',
      body: 'Freelancer accepted the request.',
      sequence: await allocateMessageSequence(null, conversationId),
      createdAt: new Date().toISOString(),
    };
    messages.push(message);
    return { ok: true, message };
  }

  const messages = db.collection<MessageRecord>('messages');
  const existing = await messages.findOne({ id }, { projection: { _id: 0, attachmentData: 0 } });
  if (existing) return { ok: true, message: existing };
  const message: MessageRecord = {
    id,
    conversationId,
    senderUserId: freelancerUserId,
    requestId: conversationId,
    projectId,
    snapshotId: conversation.snapshotId,
    kind: 'system',
    body: 'Freelancer accepted the request.',
    sequence: await allocateMessageSequence(db, conversationId),
    createdAt: new Date().toISOString(),
  };
  try {
    await messages.insertOne(message);
    return { ok: true, message };
  } catch (error) {
    if (!(error && typeof error === 'object' && 'code' in error && error.code === 11000)) {
      throw error;
    }
    const inserted = await messages.findOne({ id }, { projection: { _id: 0, attachmentData: 0 } });
    if (!inserted) throw error;
    return { ok: true, message: inserted };
  }
}
