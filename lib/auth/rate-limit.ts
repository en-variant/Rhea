import { createHash } from 'node:crypto';
import type { AuthRepo } from './repo';

export const LOGIN_MAX_FAILURES = 5;
export const LOGIN_WINDOW_MS = 15 * 60 * 1000;
export const REGISTER_MAX_ATTEMPTS = 10;
export const REGISTER_WINDOW_MS = 60 * 60 * 1000;

export function hashEmailForRateLimit(email?: string): string {
  if (!email) return 'none';
  return createHash('sha256')
    .update(email.trim().toLowerCase())
    .digest('hex')
    .slice(0, 24);
}

export function makeRateLimitKey(
  ip: string,
  route: 'login' | 'register',
  email?: string,
): string {
  return `${ip}:${route}:${hashEmailForRateLimit(email)}`;
}

export interface RateLimitCheckResult {
  allowed: boolean;
  retryAfterSeconds: number;
}

export async function checkRateLimit(
  repo: AuthRepo,
  key: string,
  maxAttempts: number,
): Promise<RateLimitCheckResult> {
  const record = await repo.getRateLimit(key);
  if (!record || record.count < maxAttempts) {
    return { allowed: true, retryAfterSeconds: 0 };
  }
  const remainingMs = Math.max(1000, record.expiresAt.getTime() - Date.now());
  return {
    allowed: false,
    retryAfterSeconds: Math.ceil(remainingMs / 1000),
  };
}

export async function recordRateLimitFailure(
  repo: AuthRepo,
  key: string,
  windowMs: number,
): Promise<void> {
  await repo.incrementRateLimit(key, windowMs);
}

export async function clearRateLimit(
  repo: AuthRepo,
  key: string,
): Promise<void> {
  await repo.resetRateLimit(key);
}
