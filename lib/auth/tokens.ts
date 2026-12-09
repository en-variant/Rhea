import { createHash, randomUUID } from 'node:crypto';
import { SignJWT, jwtVerify } from 'jose';
import type { UserRole } from './types';

export interface AccessTokenPayload {
  sub: string;
  role: UserRole;
  guest?: boolean;
  iat: number;
  exp: number;
}

export interface RefreshTokenPayload {
  sub: string;
  jti: string;
  family: string;
  exp: number;
}

const MIN_SECRET_BYTES = 32;
const DEV_ACCESS_SECRET = 'rhea-dev-access-secret-do-not-use-in-production-32b';
const DEV_REFRESH_SECRET = 'rhea-dev-refresh-secret-do-not-use-in-production-32b';

function getSecretBytes(
  envName: 'JWT_ACCESS_SECRET' | 'JWT_REFRESH_SECRET',
  devFallback: string,
  override?: string,
): Uint8Array {
  const raw = override ?? process.env[envName];
  if (raw && raw.trim().length > 0) {
    const bytes = new TextEncoder().encode(raw);
    if (process.env.NODE_ENV === 'production' && bytes.byteLength < MIN_SECRET_BYTES) {
      throw new Error(`${envName} must be at least ${MIN_SECRET_BYTES} bytes in production.`);
    }
    return bytes;
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error(`${envName} is required in production.`);
  }

  return new TextEncoder().encode(devFallback);
}

export function getAccessTtlSeconds(): number {
  const parsed = Number(process.env.JWT_ACCESS_TTL_SECONDS);
  if (Number.isFinite(parsed) && parsed > 0) {
    return Math.floor(parsed);
  }
  return 900;
}

export function getRefreshTtlDays(remember?: boolean): number {
  if (remember) return 30;
  const parsed = Number(process.env.JWT_REFRESH_TTL_DAYS);
  if (Number.isFinite(parsed) && parsed > 0) {
    return Math.floor(parsed);
  }
  return 7;
}

export async function signAccessToken(
  input: {
    sub: string;
    role: UserRole;
    guest?: boolean;
  },
  options?: {
    ttlSeconds?: number;
    secretOverride?: string;
    nowSeconds?: number;
  },
): Promise<string> {
  const secret = getSecretBytes(
    'JWT_ACCESS_SECRET',
    DEV_ACCESS_SECRET,
    options?.secretOverride,
  );
  const now = options?.nowSeconds ?? Math.floor(Date.now() / 1000);
  const ttl = options?.ttlSeconds ?? getAccessTtlSeconds();

  const claims: Record<string, unknown> = {
    role: input.role,
  };
  if (input.guest) {
    claims.guest = true;
  }

  return new SignJWT(claims)
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setSubject(input.sub)
    .setIssuedAt(now)
    .setExpirationTime(now + ttl)
    .sign(secret);
}

export async function verifyAccessToken(
  token: string | undefined | null,
  options?: {
    secretOverride?: string;
    currentDate?: Date;
  },
): Promise<AccessTokenPayload | null> {
  if (!token) return null;
  try {
    const secret = getSecretBytes(
      'JWT_ACCESS_SECRET',
      DEV_ACCESS_SECRET,
      options?.secretOverride,
    );
    const { payload } = await jwtVerify(token, secret, {
      algorithms: ['HS256'],
      clockTolerance: 5,
      ...(options?.currentDate ? { currentDate: options.currentDate } : {}),
    });

    if (
      typeof payload.sub !== 'string' ||
      !payload.sub ||
      (payload.role !== 'client' && payload.role !== 'freelancer') ||
      typeof payload.iat !== 'number' ||
      typeof payload.exp !== 'number'
    ) {
      return null;
    }
    if (payload.guest !== undefined && typeof payload.guest !== 'boolean') {
      return null;
    }

    return {
      sub: payload.sub,
      role: payload.role,
      ...(payload.guest ? { guest: true } : {}),
      iat: payload.iat,
      exp: payload.exp,
    };
  } catch {
    return null;
  }
}

export async function signRefreshToken(
  input: {
    sub: string;
    family: string;
    jti?: string;
  },
  options?: {
    ttlSeconds?: number;
    remember?: boolean;
    secretOverride?: string;
    nowSeconds?: number;
  },
): Promise<{ token: string; jti: string; expiresAt: Date }> {
  const secret = getSecretBytes(
    'JWT_REFRESH_SECRET',
    DEV_REFRESH_SECRET,
    options?.secretOverride,
  );
  const jti = input.jti ?? randomUUID();
  const now = options?.nowSeconds ?? Math.floor(Date.now() / 1000);
  const ttlSeconds =
    options?.ttlSeconds ?? getRefreshTtlDays(options?.remember) * 86400;

  const token = await new SignJWT({ family: input.family })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setSubject(input.sub)
    .setJti(jti)
    .setExpirationTime(now + ttlSeconds)
    .sign(secret);

  return {
    token,
    jti,
    expiresAt: new Date((now + ttlSeconds) * 1000),
  };
}

export async function verifyRefreshToken(
  token: string | undefined | null,
  options?: {
    secretOverride?: string;
    currentDate?: Date;
  },
): Promise<RefreshTokenPayload | null> {
  if (!token) return null;
  try {
    const secret = getSecretBytes(
      'JWT_REFRESH_SECRET',
      DEV_REFRESH_SECRET,
      options?.secretOverride,
    );
    const { payload } = await jwtVerify(token, secret, {
      algorithms: ['HS256'],
      clockTolerance: 5,
      ...(options?.currentDate ? { currentDate: options.currentDate } : {}),
    });

    if (
      typeof payload.sub !== 'string' ||
      !payload.sub ||
      typeof payload.jti !== 'string' ||
      !payload.jti ||
      typeof payload.family !== 'string' ||
      !payload.family ||
      typeof payload.exp !== 'number'
    ) {
      return null;
    }

    return {
      sub: payload.sub,
      jti: payload.jti,
      family: payload.family,
      exp: payload.exp,
    };
  } catch {
    return null;
  }
}

export function hashRefreshToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
