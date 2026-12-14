import { randomUUID } from 'node:crypto';
import type { NextRequest } from 'next/server';
import { setAuthCookies } from '@/lib/auth/cookies';
import {
  authError,
  authJson,
  getClientIp,
  getUserAgent,
  parseJsonBody,
  validateOriginAndContentType,
} from '@/lib/auth/http';
import { verifyPassword } from '@/lib/auth/password';
import {
  checkRateLimit,
  clearRateLimit,
  LOGIN_MAX_FAILURES,
  LOGIN_WINDOW_MS,
  makeRateLimitKey,
  recordRateLimitFailure,
} from '@/lib/auth/rate-limit';
import { getAuthRepo } from '@/lib/auth/repo';
import { LoginSchema } from '@/lib/auth/schemas';
import {
  hashRefreshToken,
  signAccessToken,
  signRefreshToken,
} from '@/lib/auth/tokens';
import { toPublicUser } from '@/lib/auth/types';

export async function POST(request: NextRequest) {
  const originError = validateOriginAndContentType(request);
  if (originError) return originError;

  try {
    const repo = await getAuthRepo();
    if (!repo) {
      return authError(
        503,
        'disabled',
        'Accounts are unavailable right now. You can continue as a guest.',
      );
    }

    const parsedBody = await parseJsonBody(request);
    if (!parsedBody.ok) return parsedBody.response;

    const parsed = LoginSchema.safeParse(parsedBody.data);
    if (!parsed.success) {
      return authError(400, 'invalid_input', 'Enter a valid email and password.');
    }

    const { email, password, remember, expectedRole } = parsed.data;
    const ip = getClientIp(request);
    const rateKey = makeRateLimitKey(ip, 'login', email);
    const limit = await checkRateLimit(repo, rateKey, LOGIN_MAX_FAILURES);
    if (!limit.allowed) {
      return authError(
        429,
        'rate_limited',
        'Too many failed sign-in attempts. Please try again later.',
        { 'Retry-After': String(limit.retryAfterSeconds) },
      );
    }

    const user = await repo.findUserByEmail(email);
    const valid = await verifyPassword(password, user?.passwordHash);

    if (!user || !valid) {
      await recordRateLimitFailure(repo, rateKey, LOGIN_WINDOW_MS);
      return authError(401, 'invalid_credentials', 'Incorrect email or password.');
    }

    await clearRateLimit(repo, rateKey);

    if (expectedRole && user.role !== expectedRole) {
      const accountSide = user.role === 'client' ? 'Client' : 'Freelancer';
      return authError(
        403,
        'forbidden',
        `This account is registered as a ${accountSide}. Please sign in through the ${accountSide} side.`,
      );
    }

    const family = randomUUID();
    const accessToken = await signAccessToken({ sub: user._id, role: user.role });
    const refresh = await signRefreshToken(
      { sub: user._id, family },
      { remember },
    );

    await repo.createSession({
      userId: user._id,
      refreshHash: hashRefreshToken(refresh.token),
      family,
      expiresAt: refresh.expiresAt,
      userAgent: getUserAgent(request),
    });

    const response = authJson({ ok: true, user: toPublicUser(user) });
    setAuthCookies(response, {
      accessToken,
      refreshToken: refresh.token,
      remember,
    });
    return response;
  } catch (error) {
    console.error(
      'Authentication login unavailable:',
      error instanceof Error ? error.name : 'unknown error',
    );
    return authError(
      503,
      'service_unavailable',
      'Sign-in is temporarily unavailable. Please try again shortly.',
    );
  }
}
