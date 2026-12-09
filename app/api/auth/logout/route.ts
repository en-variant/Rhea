import type { NextRequest } from 'next/server';
import { clearAuthCookies, getRefreshCookieName } from '@/lib/auth/cookies';
import { authJson, validateOriginAndContentType } from '@/lib/auth/http';
import { getAuthRepo } from '@/lib/auth/repo';
import { hashRefreshToken } from '@/lib/auth/tokens';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  const originError = validateOriginAndContentType(request);
  if (originError) return originError;

  const refreshToken = request.cookies.get(getRefreshCookieName())?.value;
  if (refreshToken) {
    const repo = await getAuthRepo();
    if (repo) {
      await repo.deleteSessionByRefreshHash(hashRefreshToken(refreshToken));
    }
  }

  const response = authJson({ ok: true });
  clearAuthCookies(response);
  return response;
}
