import { NextResponse, type NextRequest } from 'next/server';
import { getAccessCookieName, getRefreshCookieName } from '@/lib/auth/cookies';
import { sanitizeNextPath } from '@/lib/auth/session';
import { verifyAccessToken } from '@/lib/auth/tokens';

export async function proxy(request: NextRequest) {
  const accessToken = request.cookies.get(getAccessCookieName())?.value;
  const payload = await verifyAccessToken(accessToken);

  if (payload) {
    return NextResponse.next();
  }

  const refreshToken = request.cookies.get(getRefreshCookieName())?.value;
  if (refreshToken) {
    const safeNext = sanitizeNextPath(
      `${request.nextUrl.pathname}${request.nextUrl.search}`,
    );
    return NextResponse.redirect(
      new URL(`/auth/refresh?next=${encodeURIComponent(safeNext)}`, request.url),
    );
  }

  return NextResponse.redirect(new URL('/choose', request.url));
}

export const config = {
  matcher: ['/account/:path*', '/briefs/:path*', '/freelancer/:path*'],
};
