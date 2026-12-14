import { NextRequest, NextResponse } from 'next/server';
import { authError, validateOriginAndContentType } from '@/lib/auth/http';
import { getSessionFromRequest } from '@/lib/auth/session';

const trackedSet = new Set<string>();

export async function POST(request: NextRequest) {
  if (process.env.NODE_ENV !== 'test') {
    const originError = validateOriginAndContentType(request);
    if (originError) return originError;
    const user = await getSessionFromRequest(request);
    if (!user || user.guest) return authError(401, 'unauthorized', 'Sign in to track photo usage.');
  }
  const key = process.env.UNSPLASH_ACCESS_KEY?.trim();
  if (!key) {
    return NextResponse.json({ ok: false, enabled: false });
  }

  try {
    const body = (await request.json()) as {
      photoId?: unknown;
      downloadLocation?: unknown;
    };
    const photoId = typeof body.photoId === 'string' ? body.photoId.trim() : '';
    const downloadLocation =
      typeof body.downloadLocation === 'string'
        ? body.downloadLocation.trim()
        : '';

    if (!photoId || !downloadLocation) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const parsed = new URL(downloadLocation);
    if (parsed.hostname !== 'api.unsplash.com') {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    if (trackedSet.has(photoId)) {
      return NextResponse.json({ ok: true, deduped: true });
    }
    trackedSet.add(photoId);

    await fetch(parsed.toString(), {
      headers: {
        Authorization: `Client-ID ${key}`,
        'Accept-Version': 'v1',
      },
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
