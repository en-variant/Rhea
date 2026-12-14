import { NextResponse, type NextRequest } from 'next/server';
import { getAccessCookieName, getRefreshCookieName } from '@/lib/auth/cookies';
import { sanitizeNextPath } from '@/lib/auth/session';
import { verifyAccessToken } from '@/lib/auth/tokens';

export async function proxy(request: NextRequest) {
  const accessToken = request.cookies.get(getAccessCookieName())?.value;
  const payload = await verifyAccessToken(accessToken);

  if (payload) {
    const pathname = request.nextUrl.pathname;

    if (pathname === '/client' || pathname.startsWith('/client/')) {
      if (payload.guest || payload.role !== 'client') {
        return NextResponse.redirect(new URL('/403', request.url));
      }
    }

    if (pathname === '/workspace') {
      if (payload.role === 'freelancer') {
        return NextResponse.redirect(new URL('/freelancer', request.url));
      }
      if (payload.role !== 'client') {
        return NextResponse.redirect(new URL('/403', request.url));
      }
    }

    const isFreelancerPublicProfile = pathname.startsWith('/freelancer/profile/');
    if (
      !isFreelancerPublicProfile &&
      (pathname === '/freelancer' || pathname.startsWith('/freelancer/'))
    ) {
      if (payload.guest || payload.role !== 'freelancer') {
        return NextResponse.redirect(new URL('/403', request.url));
      }
    }

    return NextResponse.next();
  }

  const safeNext = sanitizeNextPath(
    `${request.nextUrl.pathname}${request.nextUrl.search}`,
  );
  const refreshToken = request.cookies.get(getRefreshCookieName())?.value;
  if (refreshToken) {
    return NextResponse.redirect(
      new URL(`/auth/refresh?next=${encodeURIComponent(safeNext)}`, request.url),
    );
  }

  return NextResponse.redirect(
    new URL(`/login?next=${encodeURIComponent(safeNext)}`, request.url),
  );
}

export const config = {
  matcher: ['/account/:path*', '/workspace', '/client/:path*', '/freelancer/:path*', '/inbox/:path*'],
};
