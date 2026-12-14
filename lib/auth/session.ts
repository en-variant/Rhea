import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import type { NextRequest } from 'next/server';
import { getAccessCookieName, getRefreshCookieName } from './cookies';
import { getAuthRepo } from './repo';
import { verifyAccessToken, type AccessTokenPayload } from './tokens';
import { toPublicUser, type AuthUser, type UserRole } from './types';

function guestUserFromPayload(payload: AccessTokenPayload): AuthUser {
  return {
    id: payload.sub,
    email: 'guest@rhea.local',
    name: payload.role === 'freelancer' ? 'Guest (Freelancer)' : 'Guest (Client)',
    role: payload.role,
    guest: true,
  };
}

export async function resolveUserFromAccessToken(
  token: string | undefined | null,
): Promise<AuthUser | null> {
  const payload = await verifyAccessToken(token);
  if (!payload) return null;

  if (payload.guest) {
    return guestUserFromPayload(payload);
  }

  const repo = await getAuthRepo();
  if (!repo) return null;

  const user = await repo.findUserById(payload.sub);
  if (!user) return null;
  if (user.role !== payload.role) return null;
  return toPublicUser(user);
}

export function homePathForRole(role: UserRole): string {
  return role === 'freelancer' ? '/freelancer' : '/workspace';
}

export async function getSession(): Promise<AuthUser | null> {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(getAccessCookieName())?.value;
  return resolveUserFromAccessToken(accessToken);
}

export async function getSessionFromRequest(
  request: NextRequest,
): Promise<AuthUser | null> {
  const accessToken = request.cookies.get(getAccessCookieName())?.value;
  return resolveUserFromAccessToken(accessToken);
}

export function sanitizeNextPath(nextParam: string | null | undefined): string {
  if (!nextParam) return '/workspace';
  if (!nextParam.startsWith('/') || nextParam.startsWith('//') || nextParam.startsWith('/\\')) {
    return '/workspace';
  }
  return nextParam;
}

export async function requireSessionOrRefresh(nextPath: string): Promise<AuthUser> {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(getAccessCookieName())?.value;
  const user = await resolveUserFromAccessToken(accessToken);
  if (user) return user;

  const safeNext = sanitizeNextPath(nextPath);
  const refreshToken = cookieStore.get(getRefreshCookieName())?.value;
  if (refreshToken) {
    redirect(`/auth/refresh?next=${encodeURIComponent(safeNext)}`);
  }

  redirect(`/login?next=${encodeURIComponent(safeNext)}`);
}
