import { randomUUID } from 'node:crypto';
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

export class MemoryAuthRepo implements AuthRepo {
  readonly users = new Map<string, UserRecord>();
  readonly sessions = new Map<string, SessionRecord>();
  readonly rateLimits = new Map<string, RateLimitRecord>();
  readonly briefs = new Map<string, BriefRecord>();

  clear(): void {
    this.users.clear();
    this.sessions.clear();
    this.rateLimits.clear();
    this.briefs.clear();
  }

  async findUserByEmail(email: string): Promise<UserRecord | null> {
    const normalized = email.trim().toLowerCase();
    for (const user of this.users.values()) {
      if (user.email === normalized) return { ...user };
    }
    return null;
  }

  async findUserById(userId: string): Promise<UserRecord | null> {
    const user = this.users.get(userId);
    return user ? { ...user } : null;
  }

  async createUser(input: CreateUserInput): Promise<UserRecord> {
    const normalized = input.email.trim().toLowerCase();
    for (const existing of this.users.values()) {
      if (existing.email === normalized) {
        throw new DuplicateEmailError();
      }
    }
    const now = new Date();
    const record: UserRecord = {
      _id: input._id ?? randomUUID(),
      name: input.name.trim(),
      email: normalized,
      passwordHash: input.passwordHash,
      role: input.role,
      ...(input.business ? { business: input.business } : {}),
      ...(input.focus ? { focus: input.focus } : {}),
      ...(input.hourlyRate ? { hourlyRate: { ...input.hourlyRate } } : {}),
      ...(input.freelancerProfile
        ? { freelancerProfile: structuredClone(input.freelancerProfile) }
        : {}),
      createdAt: now,
      updatedAt: now,
    };
    this.users.set(record._id, record);
    return { ...record };
  }

  async updateUserProfile(
    userId: string,
    patch: UpdateUserProfileInput,
  ): Promise<UserRecord | null> {
    const existing = this.users.get(userId);
    if (!existing) return null;
    const updated: UserRecord = {
      ...existing,
      updatedAt: new Date(),
    };
    if (patch.name !== undefined) updated.name = patch.name.trim();
    if (patch.business === null) delete updated.business;
    else if (patch.business !== undefined) updated.business = patch.business;

    if (patch.focus === null) delete updated.focus;
    else if (patch.focus !== undefined) updated.focus = patch.focus;

    if (patch.hourlyRate !== undefined && existing.role === 'freelancer') {
      if (patch.hourlyRate === null) delete updated.hourlyRate;
      else updated.hourlyRate = { ...patch.hourlyRate };
    }

    if (patch.freelancerProfile !== undefined && existing.role === 'freelancer') updated.freelancerProfile = structuredClone(patch.freelancerProfile);
    this.users.set(userId, updated);
    return { ...updated };
  }

  async listPublishedFreelancerUsers(): Promise<FreelancerDirectoryUser[]> {
    return Array.from(this.users.values())
      .filter((user) => user.role === 'freelancer' && user.freelancerProfile?.published)
      .map(({ _id, name, role, hourlyRate, freelancerProfile }) => ({
        _id,
        name,
        role,
        ...(hourlyRate ? { hourlyRate: { ...hourlyRate } } : {}),
        ...(freelancerProfile ? { freelancerProfile: structuredClone(freelancerProfile) } : {}),
      }));
  }

  async updateUserPassword(userId: string, passwordHash: string): Promise<void> {
    const existing = this.users.get(userId);
    if (!existing) return;
    existing.passwordHash = passwordHash;
    existing.updatedAt = new Date();
  }

  async deleteUserCascade(userId: string): Promise<void> {
    this.users.delete(userId);
    for (const [id, session] of this.sessions) {
      if (session.userId === userId) this.sessions.delete(id);
    }
    for (const [id, brief] of this.briefs) {
      if (brief.userId === userId) this.briefs.delete(id);
    }
  }

  async createSession(input: CreateSessionInput): Promise<SessionRecord> {
    const record: SessionRecord = {
      _id: input._id ?? randomUUID(),
      userId: input.userId,
      refreshHash: input.refreshHash,
      family: input.family,
      expiresAt: input.expiresAt,
      createdAt: new Date(),
      userAgent: input.userAgent.slice(0, 120),
    };
    this.sessions.set(record._id, record);
    return { ...record };
  }

  async findSessionByRefreshHash(refreshHash: string): Promise<SessionRecord | null> {
    const now = Date.now();
    for (const [id, session] of this.sessions) {
      if (session.expiresAt.getTime() <= now) {
        this.sessions.delete(id);
        continue;
      }
      if (session.refreshHash === refreshHash) return { ...session };
    }
    return null;
  }

  async deleteSessionById(sessionId: string): Promise<void> {
    this.sessions.delete(sessionId);
  }

  async deleteSessionByRefreshHash(refreshHash: string): Promise<void> {
    for (const [id, session] of this.sessions) {
      if (session.refreshHash === refreshHash) {
        this.sessions.delete(id);
      }
    }
  }

  async deleteSessionsByFamily(family: string): Promise<void> {
    for (const [id, session] of this.sessions) {
      if (session.family === family) this.sessions.delete(id);
    }
  }

  async deleteSessionsByUserId(userId: string, exceptSessionId?: string): Promise<void> {
    for (const [id, session] of this.sessions) {
      if (session.userId === userId && id !== exceptSessionId) {
        this.sessions.delete(id);
      }
    }
  }

  async getRateLimit(key: string): Promise<RateLimitRecord | null> {
    const record = this.rateLimits.get(key);
    if (!record) return null;
    if (record.expiresAt.getTime() <= Date.now()) {
      this.rateLimits.delete(key);
      return null;
    }
    return { ...record };
  }

  async incrementRateLimit(key: string, windowMs: number): Promise<RateLimitRecord> {
    const now = Date.now();
    const existing = this.rateLimits.get(key);
    if (!existing || existing.expiresAt.getTime() <= now) {
      const next: RateLimitRecord = {
        key,
        count: 1,
        expiresAt: new Date(now + windowMs),
      };
      this.rateLimits.set(key, next);
      return { ...next };
    }
    existing.count += 1;
    return { ...existing };
  }

  async resetRateLimit(key: string): Promise<void> {
    this.rateLimits.delete(key);
  }

  async listBriefsByUserId(userId: string): Promise<BriefRecord[]> {
    const items: BriefRecord[] = [];
    for (const brief of this.briefs.values()) {
      if (brief.userId === userId) items.push({ ...brief });
    }
    items.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
    return items;
  }

  async countBriefsByUserId(userId: string): Promise<number> {
    let count = 0;
    for (const brief of this.briefs.values()) {
      if (brief.userId === userId) count += 1;
    }
    return count;
  }

  async createBriefIfMissing(input: SaveBriefInput): Promise<BriefRecord> {
    const id = input._id ?? randomUUID();
    const existing = this.briefs.get(id);
    if (existing) {
      if (existing.userId !== input.userId) {
        throw new Error('Cannot create a project owned by another user.');
      }
      return { ...existing };
    }
    const record: BriefRecord = {
      _id: id,
      userId: input.userId,
      title: input.title,
      state: input.state,
      updatedAt: new Date(),
    };
    this.briefs.set(id, record);
    return { ...record };
  }

  async saveBrief(input: SaveBriefInput): Promise<BriefRecord> {
    const id = input._id ?? randomUUID();
    const existing = this.briefs.get(id);
    if (existing && existing.userId !== input.userId) {
      throw new Error('Cannot overwrite another user brief.');
    }
    const record: BriefRecord = {
      _id: id,
      userId: input.userId,
      title: input.title,
      state: input.state,
      updatedAt: new Date(),
    };
    this.briefs.set(id, record);
    return { ...record };
  }

  async deleteBrief(userId: string, briefId: string): Promise<boolean> {
    const existing = this.briefs.get(briefId);
    if (!existing || existing.userId !== userId) return false;
    return this.briefs.delete(briefId);
  }
}
