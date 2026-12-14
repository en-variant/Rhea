import type { NextRequest } from 'next/server';
import { clearAuthCookies, getRefreshCookieName } from '@/lib/auth/cookies';
import {
  authError,
  authJson,
  validateOriginAndContentType,
} from '@/lib/auth/http';
import { getAuthRepo } from '@/lib/auth/repo';
import { getSessionFromRequest } from '@/lib/auth/session';
import { hashRefreshToken, verifyRefreshToken } from '@/lib/auth/tokens';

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

  let userId: string | null = null;
  const sessionUser = await getSessionFromRequest(request);
  if (sessionUser && !sessionUser.guest) {
    userId = sessionUser.id;
  } else {
    const refreshToken = request.cookies.get(getRefreshCookieName())?.value;
    const refreshPayload = await verifyRefreshToken(refreshToken);
    if (refreshPayload && refreshToken) {
      const session = await repo.findSessionByRefreshHash(hashRefreshToken(refreshToken));
      if (session && session.userId === refreshPayload.sub) {
        userId = refreshPayload.sub;
      }
    }
  }

  if (!userId) {
    return authError(401, 'unauthorized', 'Sign in to manage your sessions.');
  }

  await repo.deleteSessionsByUserId(userId);
  const response = authJson({ ok: true });
  clearAuthCookies(response);
  return response;
}
