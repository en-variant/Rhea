import { createHmac, timingSafeEqual } from 'node:crypto';

export type UserRole = 'client' | 'freelancer';

export interface AuthUser {
  email: string;
  name: string;
  role: UserRole;
}

export interface SessionPayload extends AuthUser {
  iat: number;
  exp: number;
}

export const SESSION_COOKIE_NAME = 'rhea_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

function getAuthSecret(): string {
  return process.env.AUTH_SECRET || 'rhea-local-session-secret-v1';
}

function toBase64Url(input: string): string {
  return Buffer.from(input, 'utf8').toString('base64url');
}

function fromBase64Url(input: string): string {
  return Buffer.from(input, 'base64url').toString('utf8');
}

function signData(data: string): string {
  return createHmac('sha256', getAuthSecret()).update(data).digest('base64url');
}

export function createSessionToken(user: AuthUser, nowSeconds = Math.floor(Date.now() / 1000)): string {
  const payload: SessionPayload = {
    email: user.email,
    name: user.name,
    role: user.role,
    iat: nowSeconds,
    exp: nowSeconds + SESSION_TTL_SECONDS,
  };
  const encoded = toBase64Url(JSON.stringify(payload));
  const signature = signData(encoded);
  return `${encoded}.${signature}`;
}

export function verifySessionToken(
  token: string | undefined | null,
  nowSeconds = Math.floor(Date.now() / 1000)
): AuthUser | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = signData(encoded);
  const a = Buffer.from(providedSig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const parsed = JSON.parse(fromBase64Url(encoded)) as SessionPayload;
    if (
      typeof parsed.email !== 'string' ||
      typeof parsed.name !== 'string' ||
      (parsed.role !== 'client' && parsed.role !== 'freelancer') ||
      typeof parsed.exp !== 'number'
    ) {
      return null;
    }
    if (parsed.exp < nowSeconds) return null;
    return {
      email: parsed.email,
      name: parsed.name,
      role: parsed.role,
    };
  } catch {
    return null;
  }
}

export function deriveDisplayName(email: string, providedName?: string): string {
  if (providedName && providedName.trim().length > 0) {
    return providedName.trim();
  }
  const local = email.split('@')[0] || 'Friend';
  return local
    .replace(/[._-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}
