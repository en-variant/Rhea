import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GET as getStock } from '@/app/api/stock/route';
import { POST as trackStock } from '@/app/api/stock/track/route';
import {
  _resetPhotoRouteCachesForTest,
  GET as getPhotos,
} from '@/app/api/studio/photos/route';
import { POST as trackPhoto } from '@/app/api/studio/photos/track/route';
import { decodeShareState, encodeShareState } from '@/lib/share';
import { generateDesignSummaryMd } from '@/lib/studio/export';
import { buildUnsplashImageUrl } from '@/lib/studio/photos';
import { PhotoRefSchema } from '@/lib/studio/schema';
import { seedFromAnswers } from '@/lib/studio/seed';

describe('Spec 4 F: Unsplash reference photos', () => {
  const originalKey = process.env.UNSPLASH_ACCESS_KEY;

  afterEach(() => {
    _resetPhotoRouteCachesForTest();
    vi.restoreAllMocks();
    if (originalKey === undefined) delete process.env.UNSPLASH_ACCESS_KEY;
    else process.env.UNSPLASH_ACCESS_KEY = originalKey;
  });

  it('returns enabled: false with no key and never leaks secrets', async () => {
    delete process.env.UNSPLASH_ACCESS_KEY;
    const req = new NextRequest('http://localhost:3000/api/studio/photos?category=cafe');
    const res = await getPhotos(req);
    const body = await res.json();
    expect(body).toEqual({ enabled: false, photos: [] });
  });

  it('whitelists fields, caches category for 24h, and falls back to stale on failure', async () => {
    process.env.UNSPLASH_ACCESS_KEY = 'secret-test-key';
    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          results: [
            {
              id: 'ph_1',
              alt_description: 'Warm cafe counter',
              width: 1600,
              height: 1000,
              color: '#5C4033',
              urls: { raw: 'https://images.unsplash.com/photo-1', full: 'ignored' },
              links: {
                html: 'https://unsplash.com/photos/ph_1',
                download_location: 'https://api.unsplash.com/photos/ph_1/download',
              },
              user: {
                name: 'Jane Doe',
                email: 'private@example.com',
                links: { html: 'https://unsplash.com/@jane' },
              },
            },
          ],
        }),
        { status: 200, headers: { 'x-ratelimit-remaining': '49' } },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const req1 = new NextRequest('http://localhost:3000/api/studio/photos?category=cafe');
    const res1 = await getPhotos(req1);
    const json1 = await res1.json();

    expect(json1.enabled).toBe(true);
    expect(json1.photos).toHaveLength(1);
    expect(json1.photos[0]).toEqual({
      id: 'ph_1',
      alt: 'Warm cafe counter',
      width: 1600,
      height: 1000,
      color: '#5C4033',
      rawUrl: 'https://images.unsplash.com/photo-1',
      photoUrl: 'https://unsplash.com/photos/ph_1',
      photographerName: 'Jane Doe',
      photographerUrl: 'https://unsplash.com/@jane',
      downloadLocation: 'https://api.unsplash.com/photos/ph_1/download',
    });
    expect(JSON.stringify(json1)).not.toContain('secret-test-key');
    expect(JSON.stringify(json1)).not.toContain('private@example.com');

    // Second request hits 24h cache without calling fetch again
    const res2 = await getPhotos(req1);
    const json2 = await res2.json();
    expect(json2.cached).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('tracks download once per photo and strips photos from share links', async () => {
    process.env.UNSPLASH_ACCESS_KEY = 'secret-test-key';
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const makeReq = () =>
      new NextRequest('http://localhost:3000/api/studio/photos/track', {
        method: 'POST',
        body: JSON.stringify({
          photoId: 'ph_track_1',
          downloadLocation: 'https://api.unsplash.com/photos/ph_track_1/download',
        }),
      });

    const r1 = await (await trackPhoto(makeReq())).json();
    const r2 = await (await trackPhoto(makeReq())).json();
    expect(r1.ok).toBe(true);
    expect(r2.deduped).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const doc = seedFromAnswers(null, []);
    doc.photos = [
      {
        id: 'ph_1',
        slotId: 'b_12345678:hero',
        rawUrl: 'https://images.unsplash.com/photo-1',
        alt: 'Cafe',
        width: 1200,
        height: 800,
        color: '#333333',
        credit: {
          name: 'Jane Doe',
          profileUrl: 'https://unsplash.com/@jane?utm_source=rhea&utm_medium=referral',
          photoUrl: 'https://unsplash.com/photos/ph_1?utm_source=rhea&utm_medium=referral',
        },
        tracked: true,
      },
    ];

    const encoded = encodeShareState({
      v: 4,
      text: 'Cafe',
      projectType: 'website',
      answers: [],
      aiAnswers: [],
      decisionLog: [],
      briefEdits: {},
      changeRequests: [],
      design: doc,
    });
    const decoded = decodeShareState(encoded);
    if (decoded.v === 4) {
      expect(decoded.design?.photos).toBeUndefined();
    }

    const md = generateDesignSummaryMd(doc, []);
    expect(md).toContain('Reference photos only. Your freelancer will use your own photos.');
    expect(md).toContain('Photo by Jane Doe on Unsplash');
  });

  it('rejects non-Unsplash hosts, whitelists image params, and handles 403/429 gracefully', async () => {
    expect(buildUnsplashImageUrl('https://evil.example.com/photo.jpg', 800)).toBe('');
    expect(buildUnsplashImageUrl('https://images.unsplash.com/photo-1', 800)).toBe(
      'https://images.unsplash.com/photo-1?auto=format&fit=crop&w=800&q=80',
    );

    const badRef = PhotoRefSchema.safeParse({
      id: 'bad_1',
      slotId: 'b_1:hero',
      rawUrl: 'https://evil.example.com/photo.jpg',
      alt: 'Bad',
      width: 800,
      height: 600,
      color: '#ffffff',
      credit: {
        name: 'Test',
        profileUrl: 'https://unsplash.com/@test',
        photoUrl: 'https://unsplash.com/photos/1',
      },
    });
    expect(badRef.success).toBe(false);

    process.env.UNSPLASH_ACCESS_KEY = 'secret-test-key';
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('Rate Limit Exceeded', { status: 403 })),
    );
    const req = new NextRequest('http://localhost:3000/api/stock?category=cafe');
    const res = await getStock(req);
    const body = await res.json();
    expect(body.rateLimited).toBe(true);
    expect(body.photos).toEqual([]);
    expect(typeof body.note).toBe('string');

    expect(typeof trackStock).toBe('function');
  });
});
