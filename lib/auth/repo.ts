import type {
  BriefRecord,
  FocusArea,
  FreelancerProfile,
  HourlyRate,
  RateLimitRecord,
  SessionRecord,
  UserRecord,
  UserRole,
} from './types';

export interface CreateUserInput {
  _id?: string;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  business?: string;
  focus?: FocusArea;
  hourlyRate?: HourlyRate;
  freelancerProfile?: FreelancerProfile;
}

export interface UpdateUserProfileInput {
  name?: string;
  business?: string | null;
  focus?: FocusArea | null;
  hourlyRate?: HourlyRate | null;
  freelancerProfile?: FreelancerProfile;
}

export type FreelancerDirectoryUser = Pick<
  UserRecord,
  '_id' | 'name' | 'role' | 'hourlyRate' | 'freelancerProfile'
>;

export interface CreateSessionInput {
  _id?: string;
  userId: string;
  refreshHash: string;
  family: string;
  expiresAt: Date;
  userAgent: string;
}

export interface SaveBriefInput {
  _id?: string;
  userId: string;
  title: string;
  state: unknown;
}

export class DuplicateEmailError extends Error {
  constructor() {
    super('An account with that email already exists.');
    this.name = 'DuplicateEmailError';
  }
}

export interface AuthRepo {
  findUserByEmail(email: string): Promise<UserRecord | null>;
  findUserById(userId: string): Promise<UserRecord | null>;
  createUser(input: CreateUserInput): Promise<UserRecord>;
  updateUserProfile(userId: string, patch: UpdateUserProfileInput): Promise<UserRecord | null>;
  listPublishedFreelancerUsers(): Promise<FreelancerDirectoryUser[]>;
  updateUserPassword(userId: string, passwordHash: string): Promise<void>;
  deleteUserCascade(userId: string): Promise<void>;

  createSession(input: CreateSessionInput): Promise<SessionRecord>;
  findSessionByRefreshHash(refreshHash: string): Promise<SessionRecord | null>;
  deleteSessionById(sessionId: string): Promise<void>;
  deleteSessionByRefreshHash(refreshHash: string): Promise<void>;
  deleteSessionsByFamily(family: string): Promise<void>;
  deleteSessionsByUserId(userId: string, exceptSessionId?: string): Promise<void>;

  getRateLimit(key: string): Promise<RateLimitRecord | null>;
  incrementRateLimit(key: string, windowMs: number): Promise<RateLimitRecord>;
  resetRateLimit(key: string): Promise<void>;

  listBriefsByUserId(userId: string): Promise<BriefRecord[]>;
  countBriefsByUserId(userId: string): Promise<number>;
  createBriefIfMissing(input: SaveBriefInput): Promise<BriefRecord>;
  saveBrief(input: SaveBriefInput): Promise<BriefRecord>;
  deleteBrief(userId: string, briefId: string): Promise<boolean>;
}

const globalForAuthRepo = globalThis as typeof globalThis & {
  __rheaAuthRepoOverride?: AuthRepo | null;
};

export function isMongoConfigured(): boolean {
  const uri = process.env.MONGODB_URI?.trim();
  return Boolean(uri && uri.length > 0);
}

export function setAuthRepoForTests(repo: AuthRepo | null): void {
  globalForAuthRepo.__rheaAuthRepoOverride = repo;
}

export async function getAuthRepo(): Promise<AuthRepo | null> {
  if (globalForAuthRepo.__rheaAuthRepoOverride !== undefined) {
    return globalForAuthRepo.__rheaAuthRepoOverride;
  }
  if (!isMongoConfigured()) {
    return null;
  }
  const { getMongoAuthRepo } = await import('./repo.mongo');
  return getMongoAuthRepo();
}
