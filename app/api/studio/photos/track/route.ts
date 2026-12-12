import { NextRequest, NextResponse } from 'next/server';

const trackedSet = new Set<string>();

export async function POST(request: NextRequest) {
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
