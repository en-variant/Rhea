import type { Collection, Db } from 'mongodb';
import { getAuthRepo } from '@/lib/auth/repo';
import { getMongoClient } from '@/lib/auth/repo.mongo';
import { ensureMongoIndex } from '@/lib/mongo-indexes';
import { publishedFreelancerProfile } from '@/lib/freelancer-profile';
import {
  toPublicFreelancerProfile,
  FREELANCER_INDUSTRIES,
  FREELANCER_SERVICES,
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
    location: input.location ?? '',
    languages: input.languages ?? [],
    portfolio: (input.portfolio ?? []).map((item) => ({
      title: item.title,
      description: item.description ?? '',
      images: item.images ?? [],
      link: item.link ?? '',
      role: item.role ?? '',
    })),
    servicePrices: input.servicePrices ?? [],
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
  let profiles: PublicFreelancerProfile[];
  if (!db) {
    profiles = Array.from(getMemoryStore().values())
      .filter((p) => p.showInDirectory)
      .map(toPublicFreelancerProfile);
  } else {
    const rows = await db
      .collection<FreelancerProfileRecord>('freelancerProfiles')
      .find({ showInDirectory: true }, { projection: { _id: 0 } })
      .limit(100)
      .toArray();
    profiles = rows.map(toPublicFreelancerProfile);
  }

  const authRepo = await getAuthRepo();
  if (!authRepo) return profiles;
  const existingUserIds = new Set(profiles.map((profile) => profile.userId));
  const legacyProfiles: PublicFreelancerProfile[] = (
    await authRepo.listPublishedFreelancerUsers()
  ).flatMap((user): PublicFreelancerProfile[] => {
    if (existingUserIds.has(user._id)) return [];
    const profile = publishedFreelancerProfile(user);
    if (!profile) return [];

    return [{
      userId: user._id,
      displayName: profile.name,
      headline: profile.headline,
      bio: profile.bio,
      industries: profile.skills.filter((skill): skill is (typeof FREELANCER_INDUSTRIES)[number] =>
        FREELANCER_INDUSTRIES.includes(skill as (typeof FREELANCER_INDUSTRIES)[number])),
      services: profile.skills.filter((skill): skill is (typeof FREELANCER_SERVICES)[number] =>
        FREELANCER_SERVICES.includes(skill as (typeof FREELANCER_SERVICES)[number])),
      skills: profile.skills,
      hourlyRate: profile.hourlyRate?.amount ?? null,
      currency: profile.hourlyRate?.currency ?? 'USD',
      availability: profile.availability === 'unavailable' ? 'booked' : profile.availability,
      hoursPerPageOverride: null,
      location: '',
      languages: [],
      portfolio: profile.portfolioProjects.map((item) => ({
        title: item.title,
        description: item.description,
        images: [],
        link: item.url ?? '',
        role: '',
      })),
      servicePrices: [],
      isDemo: false,
    }];
  });

  const combined = [...profiles, ...legacyProfiles];
  const realOnly = combined.filter((profile) => !profile.isDemo);
  if (realOnly.length > 0 && process.env.SEED_DEMO !== 'true') {
    return realOnly;
  }
  return combined;
}
