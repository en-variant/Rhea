import { randomUUID } from 'node:crypto';
import { MongoClient, MongoServerError, type Collection, type Db } from 'mongodb';
import {
  DuplicateEmailError,
  type AuthRepo,
  type CreateSessionInput,
  type CreateUserInput,
  type FreelancerDirectoryUser,
  type SaveBriefInput,
  type UpdateUserProfileInput,
} from './repo';
import type {
  BriefRecord,
  RateLimitRecord,
  SessionRecord,
  UserRecord,
} from './types';
import { ensureMongoIndex } from '@/lib/mongo-indexes';

const globalForMongo = globalThis as typeof globalThis & {
  __rheaMongoClient?: MongoClient;
  __rheaMongoIndexesPromise?: Promise<void>;
};

function getMongoUri(): string {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    throw new Error('MONGODB_URI is not configured.');
  }
  return uri;
}

function getMongoDbName(): string {
  return process.env.MONGODB_DB?.trim() || 'rhea';
}

export function getMongoClient(): MongoClient {
  if (!globalForMongo.__rheaMongoClient) {
    globalForMongo.__rheaMongoClient = new MongoClient(getMongoUri(), {
      maxPoolSize: 5,
      serverSelectionTimeoutMS: 5000,
    });
  }
  return globalForMongo.__rheaMongoClient;
}

async function getDb(): Promise<Db> {
  const client = getMongoClient();
  await client.connect();
  return client.db(getMongoDbName());
}

export async function ensureAuthIndexes(db?: Db): Promise<void> {
  if (!globalForMongo.__rheaMongoIndexesPromise || db) {
    const run = async () => {
      const targetDb = db ?? (await getDb());
      await Promise.all([
        ensureMongoIndex(targetDb.collection<UserRecord>('users'), 'users', { email: 1 }, { unique: true }),
        ensureMongoIndex(targetDb.collection<SessionRecord>('sessions'), 'sessions', { expiresAt: 1 }, { expireAfterSeconds: 0 }),
        ensureMongoIndex(targetDb.collection<SessionRecord>('sessions'), 'sessions', { userId: 1 }),
        ensureMongoIndex(targetDb.collection<SessionRecord>('sessions'), 'sessions', { refreshHash: 1 }),
        ensureMongoIndex(targetDb.collection<RateLimitRecord>('rate_limits'), 'rate_limits', { expiresAt: 1 }, { expireAfterSeconds: 0 }),
        ensureMongoIndex(targetDb.collection<RateLimitRecord>('rate_limits'), 'rate_limits', { key: 1 }, { unique: true }),
        ensureMongoIndex(targetDb.collection<BriefRecord>('briefs'), 'briefs', { userId: 1 }),
      ]);
    };
    const promise = run().catch((error) => {
      globalForMongo.__rheaMongoIndexesPromise = undefined;
      throw error;
    });
    if (!db) {
      globalForMongo.__rheaMongoIndexesPromise = promise;
    }
    await promise;
    return;
  }
  await globalForMongo.__rheaMongoIndexesPromise;
}

class MongoAuthRepo implements AuthRepo {
  private async collections(): Promise<{
    users: Collection<UserRecord>;
    sessions: Collection<SessionRecord>;
    rateLimits: Collection<RateLimitRecord>;
    briefs: Collection<BriefRecord>;
  }> {
    const db = await getDb();
    await ensureAuthIndexes();
    return {
      users: db.collection<UserRecord>('users'),
      sessions: db.collection<SessionRecord>('sessions'),
      rateLimits: db.collection<RateLimitRecord>('rate_limits'),
      briefs: db.collection<BriefRecord>('briefs'),
    };
  }

  async findUserByEmail(email: string): Promise<UserRecord | null> {
    const { users } = await this.collections();
    return users.findOne({ email: email.trim().toLowerCase() });
  }

  async findUserById(userId: string): Promise<UserRecord | null> {
    const { users } = await this.collections();
    return users.findOne({ _id: userId });
  }

  async createUser(input: CreateUserInput): Promise<UserRecord> {
    const { users } = await this.collections();
    const now = new Date();
    const record: UserRecord = {
      _id: input._id ?? randomUUID(),
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      passwordHash: input.passwordHash,
      role: input.role,
      ...(input.business ? { business: input.business } : {}),
      ...(input.focus ? { focus: input.focus } : {}),
      ...(input.hourlyRate ? { hourlyRate: input.hourlyRate } : {}),
      ...(input.freelancerProfile
        ? { freelancerProfile: structuredClone(input.freelancerProfile) }
        : {}),
      createdAt: now,
      updatedAt: now,
    };
    try {
      await users.insertOne(record);
      return record;
    } catch (error) {
      if (error instanceof MongoServerError && error.code === 11000) {
        throw new DuplicateEmailError();
      }
      throw error;
    }
  }

  async updateUserProfile(
    userId: string,
    patch: UpdateUserProfileInput,
  ): Promise<UserRecord | null> {
    const { users } = await this.collections();
    const setFields: Partial<UserRecord> = { updatedAt: new Date() };
    const unsetFields: Record<string, ''> = {};

    if (patch.name !== undefined) setFields.name = patch.name.trim();
    if (patch.business === null) unsetFields.business = '';
    else if (patch.business !== undefined) setFields.business = patch.business;

    if (patch.focus === null) unsetFields.focus = '';
    else if (patch.focus !== undefined) setFields.focus = patch.focus;

    const existing = await users.findOne({ _id: userId }, { projection: { role: 1 } });
    if (!existing) return null;
    if (patch.hourlyRate !== undefined) {
      if (existing.role !== 'freelancer') return null;
      if (patch.hourlyRate === null) unsetFields.hourlyRate = '';
      else setFields.hourlyRate = patch.hourlyRate;
    }
    if (patch.freelancerProfile !== undefined) {
      if (existing.role !== 'freelancer') return null;
      setFields.freelancerProfile = patch.freelancerProfile;
    }
    const updateDoc: Record<string, unknown> = { $set: setFields };
    if (Object.keys(unsetFields).length > 0) {
      updateDoc.$unset = unsetFields;
    }

    return users.findOneAndUpdate({ _id: userId }, updateDoc, {
      returnDocument: 'after',
    });
  }

  async listPublishedFreelancerUsers(): Promise<FreelancerDirectoryUser[]> {
    const { users } = await this.collections();
    return users
      .find(
        { role: 'freelancer', 'freelancerProfile.published': true },
        {
          projection: {
            _id: 1,
            name: 1,
            role: 1,
            hourlyRate: 1,
            freelancerProfile: 1,
          },
        },
      )
      .limit(100)
      .toArray();
  }

  async updateUserPassword(userId: string, passwordHash: string): Promise<void> {
    const { users } = await this.collections();
    await users.updateOne(
      { _id: userId },
      { $set: { passwordHash, updatedAt: new Date() } },
    );
  }

  async deleteUserCascade(userId: string): Promise<void> {
    const db = await getDb();
    await ensureAuthIndexes();
    await Promise.all([
      db.collection('sessions').deleteMany({ userId }),
      db.collection('briefs').deleteMany({ userId }),
      db.collection('briefSnapshots').deleteMany({ ownerUserId: userId }),
      db.collection('freelancerProfiles').deleteMany({ userId }),
      db.collection('conversations').deleteMany({
        $or: [{ clientUserId: userId }, { freelancerUserId: userId }],
      }),
      db.collection('messages').deleteMany({ senderUserId: userId }),
      db.collection('reports').deleteMany({
        $or: [{ reporterUserId: userId }, { reportedUserId: userId }],
      }),
      db.collection('scheduledReplies').deleteMany({ senderUserId: userId }),
      db.collection('jobs').deleteMany({ clientUserId: userId }),
      db.collection('proposals').deleteMany({
        $or: [{ clientUserId: userId }, { freelancerUserId: userId }],
      }),
      db.collection('projects').deleteMany({
        $or: [{ clientUserId: userId }, { freelancerUserId: userId }],
      }),
      db.collection('notifications').deleteMany({
        $or: [{ userId }, { actorUserId: userId }],
      }),
      db.collection<UserRecord>('users').deleteOne({ _id: userId }),
    ]);
  }

  async createSession(input: CreateSessionInput): Promise<SessionRecord> {
    const { sessions } = await this.collections();
    const record: SessionRecord = {
      _id: input._id ?? randomUUID(),
      userId: input.userId,
      refreshHash: input.refreshHash,
      family: input.family,
      expiresAt: input.expiresAt,
      createdAt: new Date(),
      userAgent: input.userAgent.slice(0, 120),
    };
    await sessions.insertOne(record);
    return record;
  }

  async findSessionByRefreshHash(refreshHash: string): Promise<SessionRecord | null> {
    const { sessions } = await this.collections();
    return sessions.findOne({ refreshHash });
  }

  async deleteSessionById(sessionId: string): Promise<void> {
    const { sessions } = await this.collections();
    await sessions.deleteOne({ _id: sessionId });
  }

  async deleteSessionByRefreshHash(refreshHash: string): Promise<void> {
    const { sessions } = await this.collections();
    await sessions.deleteOne({ refreshHash });
  }

  async deleteSessionsByFamily(family: string): Promise<void> {
    const { sessions } = await this.collections();
    await sessions.deleteMany({ family });
  }

  async deleteSessionsByUserId(userId: string, exceptSessionId?: string): Promise<void> {
    const { sessions } = await this.collections();
    if (exceptSessionId) {
      await sessions.deleteMany({ userId, _id: { $ne: exceptSessionId } });
    } else {
      await sessions.deleteMany({ userId });
    }
  }

  async getRateLimit(key: string): Promise<RateLimitRecord | null> {
    const { rateLimits } = await this.collections();
    const record = await rateLimits.findOne({ key });
    if (!record) return null;
    if (record.expiresAt.getTime() <= Date.now()) {
      await rateLimits.deleteOne({ key });
      return null;
    }
    return record;
  }

  async incrementRateLimit(key: string, windowMs: number): Promise<RateLimitRecord> {
    const { rateLimits } = await this.collections();
    const now = new Date();
    const existing = await rateLimits.findOne({ key });
    if (!existing || existing.expiresAt.getTime() <= now.getTime()) {
      const next: RateLimitRecord = {
        key,
        count: 1,
        expiresAt: new Date(now.getTime() + windowMs),
      };
      await rateLimits.replaceOne({ key }, next, { upsert: true });
      return next;
    }
    const updated = await rateLimits.findOneAndUpdate(
      { key },
      { $inc: { count: 1 } },
      { returnDocument: 'after' },
    );
    return updated ?? { ...existing, count: existing.count + 1 };
  }

  async resetRateLimit(key: string): Promise<void> {
    const { rateLimits } = await this.collections();
    await rateLimits.deleteOne({ key });
  }

  async listBriefsByUserId(userId: string): Promise<BriefRecord[]> {
    const { briefs } = await this.collections();
    return briefs.find({ userId }).sort({ updatedAt: -1 }).toArray();
  }

  async countBriefsByUserId(userId: string): Promise<number> {
    const { briefs } = await this.collections();
    return briefs.countDocuments({ userId });
  }

  async createBriefIfMissing(input: SaveBriefInput): Promise<BriefRecord> {
    const { briefs } = await this.collections();
    const id = input._id ?? randomUUID();
    const now = new Date();
    try {
      await briefs.updateOne(
        { _id: id, userId: input.userId },
        {
          $setOnInsert: {
            _id: id,
            userId: input.userId,
            title: input.title,
            state: input.state,
            updatedAt: now,
          },
        },
        { upsert: true },
      );
    } catch (error) {
      if (!(error instanceof MongoServerError) || error.code !== 11000) throw error;
    }
    const existing = await briefs.findOne({ _id: id });
    if (!existing || existing.userId !== input.userId) {
      throw new Error('Could not create the received project for this account.');
    }
    return existing;
  }

  async saveBrief(input: SaveBriefInput): Promise<BriefRecord> {
    const { briefs } = await this.collections();
    const id = input._id ?? randomUUID();
    const owned = await briefs.findOne({ _id: id }, { projection: { userId: 1 } });
    if (owned && owned.userId !== input.userId) {
      throw new Error('Cannot overwrite another user brief.');
    }
    const now = new Date();
    const updated = await briefs.findOneAndUpdate(
      { _id: id, userId: input.userId },
      {
        $set: {
          title: input.title,
          state: input.state,
          updatedAt: now,
        },
        $setOnInsert: {
          _id: id,
          userId: input.userId,
        },
      },
      { upsert: true, returnDocument: 'after' },
    );
    return (
      updated ?? {
        _id: id,
        userId: input.userId,
        title: input.title,
        state: input.state,
        updatedAt: now,
      }
    );
  }

  async deleteBrief(userId: string, briefId: string): Promise<boolean> {
    const { briefs } = await this.collections();
    const result = await briefs.deleteOne({ _id: briefId, userId });
    return result.deletedCount > 0;
  }
}

const mongoRepo = new MongoAuthRepo();

export function getMongoAuthRepo(): AuthRepo {
  return mongoRepo;
}
