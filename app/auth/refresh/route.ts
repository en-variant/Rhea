import { NextResponse, type NextRequest } from 'next/server';
import {
  clearAuthCookies,
  getRefreshCookieName,
  setAuthCookies,
} from '@/lib/auth/cookies';
import { getAuthRepo } from '@/lib/auth/repo';
import { sanitizeNextPath } from '@/lib/auth/session';
import {
  hashRefreshToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '@/lib/auth/tokens';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  const nextPath = sanitizeNextPath(request.nextUrl.searchParams.get('next'));
  const redirectHome = () => {
    const response = NextResponse.redirect(new URL('/choose', request.url));
    response.headers.set('Cache-Control', 'no-store');
    clearAuthCookies(response);
    return response;
  };

  const refreshToken = request.cookies.get(getRefreshCookieName())?.value;
  if (!refreshToken) return redirectHome();

  const payload = await verifyRefreshToken(refreshToken);
  if (!payload) return redirectHome();

  const repo = await getAuthRepo();
  if (!repo) return redirectHome();

  const refreshHash = hashRefreshToken(refreshToken);
  const existingSession = await repo.findSessionByRefreshHash(refreshHash);

  if (!existingSession) {
    // Refresh token reuse detected: revoke the entire token family
    await repo.deleteSessionsByFamily(payload.family);
    return redirectHome();
  }

  await repo.deleteSessionById(existingSession._id);

  const user = await repo.findUserById(payload.sub);
  if (!user) {
    await repo.deleteSessionsByFamily(payload.family);
    return redirectHome();
  }

  const remainingMs = existingSession.expiresAt.getTime() - Date.now();
  const remember = remainingMs > 8 * 86400 * 1000;

  const accessToken = await signAccessToken({
    sub: user._id,
    role: user.role,
  });
  const nextRefresh = await signRefreshToken(
    { sub: user._id, family: payload.family },
    { remember },
  );

  await repo.createSession({
    userId: user._id,
    refreshHash: hashRefreshToken(nextRefresh.token),
    family: payload.family,
    expiresAt: nextRefresh.expiresAt,
    userAgent: existingSession.userAgent,
  });

  const response = NextResponse.redirect(new URL(nextPath, request.url));
  response.headers.set('Cache-Control', 'no-store');
  setAuthCookies(response, {
    accessToken,
    refreshToken: nextRefresh.token,
    remember,
  });
  return response;
}
