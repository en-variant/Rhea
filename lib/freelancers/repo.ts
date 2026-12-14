import type { Collection, Db } from 'mongodb';
import { getMongoClient } from '@/lib/auth/repo.mongo';
import { ensureMongoIndex } from '@/lib/mongo-indexes';
import {
  toPublicFreelancerProfile,
  type FreelancerProfileInput,
  type FreelancerProfileRecord,
  type PublicFreelancerProfile,
} from './schema';

const globalForFreelancers = globalThis as typeof globalThis & {
  __rheaFreelancersMemory?: Map<string, FreelancerProfileRecord>;
  __rheaFreelancersIndexReady?: boolean;
};

function getMemoryStore(): Map<string, FreelancerProfileRecord> {
  if (!globalForFreelancers.__rheaFreelancersMemory) {
    globalForFreelancers.__rheaFreelancersMemory = new Map();
  }
  return globalForFreelancers.__rheaFreelancersMemory;
}

export function _resetFreelancersMemoryForTest(): void {
  globalForFreelancers.__rheaFreelancersMemory?.clear();
}

async function getFreelancersDb(): Promise<Db | null> {
  if (!process.env.MONGODB_URI?.trim()) return null;
  const client = getMongoClient();
  await client.connect();
  const db = client.db(process.env.MONGODB_DB?.trim() || 'rhea');
  if (!globalForFreelancers.__rheaFreelancersIndexReady) {
    const col = db.collection<FreelancerProfileRecord>('freelancerProfiles');
    await Promise.all([
      ensureMongoIndex(col, 'freelancerProfiles', { userId: 1 }, { unique: true }),
      ensureMongoIndex(col, 'freelancerProfiles', { showInDirectory: 1, availability: 1 }),
    ]);
    globalForFreelancers.__rheaFreelancersIndexReady = true;
  }
  return db;
}

export async function getMyFreelancerProfile(
  userId: string,
): Promise<FreelancerProfileRecord | null> {
  const db = await getFreelancersDb();
  if (!db) {
    return getMemoryStore().get(userId) ?? null;
  }
  return db
    .collection<FreelancerProfileRecord>('freelancerProfiles')
    .findOne({ userId }, { projection: { _id: 0 } });
}

export async function upsertFreelancerProfile(
  userId: string,
  input: FreelancerProfileInput,
  options: { isDemo?: boolean } = {},
): Promise<FreelancerProfileRecord> {
  const record: FreelancerProfileRecord = {
    ...input,
    userId,
    isDemo: Boolean(options.isDemo),
    updatedAt: new Date().toISOString(),
  };

  const db = await getFreelancersDb();
  if (!db) {
    getMemoryStore().set(userId, record);
    return record;
  }

  const col: Collection<FreelancerProfileRecord> =
    db.collection<FreelancerProfileRecord>('freelancerProfiles');
  await col.updateOne({ userId }, { $set: record }, { upsert: true });
  return record;
}

export async function listPublicFreelancerProfiles(): Promise<
  PublicFreelancerProfile[]
> {
  const db = await getFreelancersDb();
  if (!db) {
    return Array.from(getMemoryStore().values())
      .filter((p) => p.showInDirectory)
      .map(toPublicFreelancerProfile);
  }
  const rows = await db
    .collection<FreelancerProfileRecord>('freelancerProfiles')
    .find({ showInDirectory: true }, { projection: { _id: 0 } })
    .limit(100)
    .toArray();
  return rows.map(toPublicFreelancerProfile);
}
