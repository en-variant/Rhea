import { randomUUID } from 'node:crypto';
import type { Collection, Db } from 'mongodb';
import { isMemorySnapshotParticipant } from '@/lib/chat/repo';
import type { ConversationRecord } from '@/lib/chat/schema';
import { getMongoClient } from '@/lib/auth/repo.mongo';
import { ensureMongoIndex } from '@/lib/mongo-indexes';
import {
  canonicalSnapshotHash,
  MAX_SNAPSHOTS_PER_USER,
  MAX_SNAPSHOT_STATE_BYTES,
  summarizeSnapshotState,
  type BriefSnapshotRecord,
  type CreateSnapshotInput,
} from './schema';

const globalForSnapshots = globalThis as typeof globalThis & {
  __rheaSnapshotsMemory?: Map<string, BriefSnapshotRecord>;
  __rheaSnapshotIndexesReady?: boolean;
};

function getMemoryStore(): Map<string, BriefSnapshotRecord> {
  if (!globalForSnapshots.__rheaSnapshotsMemory) {
    globalForSnapshots.__rheaSnapshotsMemory = new Map();
  }
  return globalForSnapshots.__rheaSnapshotsMemory;
}

export function _resetSnapshotMemoryForTest(): void {
  globalForSnapshots.__rheaSnapshotsMemory?.clear();
}

async function getSnapshotDb(): Promise<Db | null> {
  if (!process.env.MONGODB_URI?.trim()) return null;
  const client = getMongoClient();
  await client.connect();
  const db = client.db(process.env.MONGODB_DB?.trim() || 'rhea');
  if (!globalForSnapshots.__rheaSnapshotIndexesReady) {
    const col = db.collection<BriefSnapshotRecord>('briefSnapshots');
    await Promise.all([
      ensureMongoIndex(col, 'briefSnapshots', { id: 1 }, { unique: true }),
      ensureMongoIndex(col, 'briefSnapshots', { ownerUserId: 1, briefKey: 1, version: -1 }),
    ]);
    globalForSnapshots.__rheaSnapshotIndexesReady = true;
  }
  return db;
}

async function isConversationParticipant(
  db: Db,
  snapshotId: string,
  userId: string,
): Promise<boolean> {
  const convCol = db.collection('conversations');
  const found = await convCol.findOne(
    {
      snapshotId,
      $or: [{ clientUserId: userId }, { freelancerUserId: userId }],
    },
    { projection: { _id: 1 } },
  );
  return Boolean(found);
}

export async function createBriefSnapshot(
  ownerUserId: string,
  input: CreateSnapshotInput,
): Promise<
  | { ok: true; snapshot: BriefSnapshotRecord }
  | { ok: false; status: number; error: string }
> {
  const stateBytes = Buffer.byteLength(JSON.stringify(input.state), 'utf8');
  if (stateBytes > MAX_SNAPSHOT_STATE_BYTES) {
    return {
      ok: false,
      status: 413,
      error: 'Snapshot state exceeds the 200 KB limit.',
    };
  }

  const hash = canonicalSnapshotHash(input.state);
  const summary = summarizeSnapshotState(input.state);
  const db = await getSnapshotDb();

  if (!db) {
    const mem = getMemoryStore();
    const userDocs = Array.from(mem.values()).filter(
      (s) => s.ownerUserId === ownerUserId,
    );
    if (userDocs.length >= MAX_SNAPSHOTS_PER_USER) {
      return {
        ok: false,
        status: 400,
        error: 'Maximum of 50 snapshots per account reached.',
      };
    }
    const maxVer = userDocs
      .filter((s) => s.briefKey === input.briefKey)
      .reduce((m, s) => Math.max(m, s.version), 0);
    const record: BriefSnapshotRecord = {
      id: `snap_${randomUUID().slice(0, 12)}`,
      ownerUserId,
      briefKey: input.briefKey,
      version: maxVer + 1,
      hash,
      title: input.title,
      isPublic: Boolean(input.isPublic),
      summary,
      state: input.state,
      createdAt: new Date().toISOString(),
    };
    mem.set(record.id, record);
    return { ok: true, snapshot: record };
  }

  const col: Collection<BriefSnapshotRecord> =
    db.collection<BriefSnapshotRecord>('briefSnapshots');
  const totalCount = await col.countDocuments({ ownerUserId });
  if (totalCount >= MAX_SNAPSHOTS_PER_USER) {
    return {
      ok: false,
      status: 400,
      error: 'Maximum of 50 snapshots per account reached.',
    };
  }

  const latest = await col
    .find({ ownerUserId, briefKey: input.briefKey })
    .sort({ version: -1 })
    .limit(1)
    .toArray();
  const nextVersion = (latest[0]?.version ?? 0) + 1;

  const record: BriefSnapshotRecord = {
    id: `snap_${randomUUID().slice(0, 12)}`,
    ownerUserId,
    briefKey: input.briefKey,
    version: nextVersion,
    hash,
    title: input.title,
    isPublic: Boolean(input.isPublic),
    summary,
    state: input.state,
    createdAt: new Date().toISOString(),
  };

  await col.insertOne(record);
  return { ok: true, snapshot: record };
}

export async function getBriefSnapshotById(
  id: string,
  viewerUserId: string | null,
): Promise<
  | { ok: true; snapshot: BriefSnapshotRecord }
  | { ok: false; status: 403 | 404; error: string }
> {
  const db = await getSnapshotDb();
  let snapshot: BriefSnapshotRecord | null = null;

  if (!db) {
    snapshot = getMemoryStore().get(id) ?? null;
  } else {
    snapshot = await db
      .collection<BriefSnapshotRecord>('briefSnapshots')
      .findOne({ id }, { projection: { _id: 0 } });
  }

  if (!snapshot) {
    return { ok: false, status: 404, error: 'Snapshot not found.' };
  }

  if (snapshot.isPublic) {
    return { ok: true, snapshot };
  }

  if (viewerUserId && snapshot.ownerUserId === viewerUserId) {
    return { ok: true, snapshot };
  }

  if (viewerUserId) {
    const allowed = db ? await isConversationParticipant(db, id, viewerUserId) : isMemorySnapshotParticipant(id, viewerUserId);
    if (allowed) {
      return { ok: true, snapshot };
    }
  }

  return {
    ok: false,
    status: 403,
    error: 'You do not have access to this private brief snapshot.',
  };
}

export async function listBriefSnapshotsForUser(
  ownerUserId: string,
  briefKey?: string,
): Promise<BriefSnapshotRecord[]> {
  const db = await getSnapshotDb();
  if (!db) {
    return Array.from(getMemoryStore().values())
      .filter(
        (s) =>
          s.ownerUserId === ownerUserId &&
          (!briefKey || s.briefKey === briefKey),
      )
      .sort((a, b) => b.version - a.version);
  }
  const filter = briefKey ? { ownerUserId, briefKey } : { ownerUserId };
  return db
    .collection<BriefSnapshotRecord>('briefSnapshots')
    .find(filter, { projection: { _id: 0 } })
    .sort({ version: -1 })
    .limit(50)
    .toArray();
}

export async function getSnapshotTitlesForConversations(
  conversations: ConversationRecord[],
  userId: string,
): Promise<Record<string, string>> {
  const snapshotIds = [
    ...new Set(
      conversations
        .filter((conversation) =>
          conversation.clientUserId === userId ||
          conversation.freelancerUserId === userId,
        )
        .map((conversation) => conversation.snapshotId),
    ),
  ];
  if (snapshotIds.length === 0) return {};

  const db = await getSnapshotDb();
  if (!db) {
    return Object.fromEntries(
      [...getMemoryStore().values()]
        .filter((snapshot) =>
          snapshotIds.includes(snapshot.id) &&
          (snapshot.ownerUserId === userId ||
            isMemorySnapshotParticipant(snapshot.id, userId)),
        )
        .map((snapshot) => [snapshot.id, snapshot.title]),
    );
  }

  const participantSnapshotIds = await db
    .collection('conversations')
    .distinct('snapshotId', {
      snapshotId: { $in: snapshotIds },
      $or: [{ clientUserId: userId }, { freelancerUserId: userId }],
    });
  const snapshots = await db
    .collection<BriefSnapshotRecord>('briefSnapshots')
    .find(
      { id: { $in: participantSnapshotIds } },
      { projection: { _id: 0, id: 1, title: 1 } },
    )
    .toArray();
  return Object.fromEntries(snapshots.map((snapshot) => [snapshot.id, snapshot.title]));
}
