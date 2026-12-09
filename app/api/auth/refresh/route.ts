import type { NextRequest } from 'next/server';
import {
  clearAuthCookies,
  getRefreshCookieName,
  setAuthCookies,
} from '@/lib/auth/cookies';
import {
  authError,
  authJson,
  getUserAgent,
  validateOriginAndContentType,
} from '@/lib/auth/http';
import { getAuthRepo } from '@/lib/auth/repo';
import {
  hashRefreshToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '@/lib/auth/tokens';
import { toPublicUser } from '@/lib/auth/types';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  const originError = validateOriginAndContentType(request);
  if (originError) return originError;

  const repo = await getAuthRepo();
  if (!repo) {
    return authError(
      503,
      'disabled',
      'Accounts are unavailable right now. You can continue as a guest.',
    );
  }

  const unauthorizedWithClear = () => {
    const response = authError(401, 'unauthorized', 'Session could not be refreshed.');
    clearAuthCookies(response);
    return response;
  };

  const refreshToken = request.cookies.get(getRefreshCookieName())?.value;
  if (!refreshToken) {
    return unauthorizedWithClear();
  }

  const payload = await verifyRefreshToken(refreshToken);
  if (!payload) {
    return unauthorizedWithClear();
  }

  const refreshHash = hashRefreshToken(refreshToken);
  const existingSession = await repo.findSessionByRefreshHash(refreshHash);

  if (!existingSession) {
    // Reuse of an already-rotated token: revoke the entire session family
    await repo.deleteSessionsByFamily(payload.family);
    return unauthorizedWithClear();
  }

  await repo.deleteSessionById(existingSession._id);

  const user = await repo.findUserById(payload.sub);
  if (!user) {
    await repo.deleteSessionsByFamily(payload.family);
    return unauthorizedWithClear();
  }

  const remainingMs = existingSession.expiresAt.getTime() - Date.now();
  const remember = remainingMs > 8 * 86400 * 1000;

  const accessToken = await signAccessToken({ sub: user._id, role: user.role });
  const nextRefresh = await signRefreshToken(
    { sub: user._id, family: payload.family },
    { remember },
  );

  await repo.createSession({
    userId: user._id,
    refreshHash: hashRefreshToken(nextRefresh.token),
    family: payload.family,
    expiresAt: nextRefresh.expiresAt,
    userAgent: getUserAgent(request),
  });

  const response = authJson({ ok: true, user: toPublicUser(user) });
  setAuthCookies(response, {
    accessToken,
    refreshToken: nextRefresh.token,
    remember,
  });
  return response;
}
