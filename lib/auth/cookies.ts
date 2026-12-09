import type { NextResponse } from 'next/server';
import { getAccessTtlSeconds, getRefreshTtlDays } from './tokens';

export function isProductionCookieEnv(): boolean {
  return process.env.NODE_ENV === 'production';
}

export function getAccessCookieName(): string {
  return isProductionCookieEnv() ? '__Host-rhea_at' : 'rhea_at';
}

export function getRefreshCookieName(): string {
  return isProductionCookieEnv() ? '__Host-rhea_rt' : 'rhea_rt';
}

function baseCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    path: '/',
    secure: isProductionCookieEnv(),
  };
}

export function setAuthCookies(
  response: NextResponse,
  params: {
    accessToken: string;
    accessMaxAgeSeconds?: number;
    refreshToken?: string;
    remember?: boolean;
  },
): void {
  const base = baseCookieOptions();
  response.cookies.set(getAccessCookieName(), params.accessToken, {
    ...base,
    maxAge: params.accessMaxAgeSeconds ?? getAccessTtlSeconds(),
  });

  if (params.refreshToken) {
    response.cookies.set(getRefreshCookieName(), params.refreshToken, {
      ...base,
      ...(params.remember
        ? { maxAge: getRefreshTtlDays(true) * 86400 }
        : {}),
    });
  }
}

export function clearAuthCookies(response: NextResponse): void {
  const base = baseCookieOptions();
  response.cookies.set(getAccessCookieName(), '', {
    ...base,
    maxAge: 0,
  });
  response.cookies.set(getRefreshCookieName(), '', {
    ...base,
    maxAge: 0,
  });
}
