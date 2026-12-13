import { NextRequest, NextResponse } from 'next/server';
import {
  isValidUnsplashImageUrl,
  PHOTO_CATEGORY_QUERIES,
  type UnsplashPhotoCandidate,
} from '@/lib/studio/photos';

const CATEGORY_TTL_MS = 24 * 60 * 60 * 1000;
const SEARCH_TTL_MS = 60 * 60 * 1000;
const RATE_WINDOW_MS = 60 * 1000;
const RATE_MAX = 30;

interface CacheEntry {
  at: number;
  photos: UnsplashPhotoCandidate[];
}

const photoCache = new Map<string, CacheEntry>();
const rateMap = new Map<string, { start: number; count: number }>();

export function _resetPhotoRouteCachesForTest() {
  photoCache.clear();
  rateMap.clear();
}

function allowVisitor(ip: string): boolean {
  const now = Date.now();
  if (rateMap.size > 1000) {
    for (const [k, v] of rateMap) {
      if (now - v.start >= RATE_WINDOW_MS) rateMap.delete(k);
    }
  }
  const row = rateMap.get(ip);
  if (!row || now - row.start >= RATE_WINDOW_MS) {
    rateMap.set(ip, { start: now, count: 1 });
    return true;
  }
  if (row.count >= RATE_MAX) return false;
  row.count += 1;
  return true;
}

interface RawUnsplashItem {
  id?: unknown;
  alt_description?: unknown;
  description?: unknown;
  width?: unknown;
  height?: unknown;
  color?: unknown;
  urls?: { raw?: unknown };
  links?: { html?: unknown; download_location?: unknown };
  user?: { name?: unknown; links?: { html?: unknown } };
}

function whitelistItem(item: RawUnsplashItem): UnsplashPhotoCandidate | null {
  if (
    typeof item.id !== 'string' ||
    typeof item.urls?.raw !== 'string' ||
    !isValidUnsplashImageUrl(item.urls.raw)
  ) {
    return null;
  }
  const alt =
    typeof item.alt_description === 'string' && item.alt_description.trim()
      ? item.alt_description.trim()
      : typeof item.description === 'string' && item.description.trim()
        ? item.description.trim()
        : 'Reference photo';
  return {
    id: item.id,
    alt,
    width: typeof item.width === 'number' ? item.width : 1200,
    height: typeof item.height === 'number' ? item.height : 800,
    color: typeof item.color === 'string' ? item.color : '#E5E7EB',
    rawUrl: item.urls.raw,
    photoUrl:
      typeof item.links?.html === 'string'
        ? item.links.html
        : 'https://unsplash.com',
    photographerName:
      typeof item.user?.name === 'string' ? item.user.name : 'Unsplash',
    photographerUrl:
      typeof item.user?.links?.html === 'string'
        ? item.user.links.html
        : 'https://unsplash.com',
    downloadLocation:
      typeof item.links?.download_location === 'string'
        ? item.links.download_location
        : '',
  };
}

export async function GET(request: NextRequest) {
  const key = process.env.UNSPLASH_ACCESS_KEY?.trim();
  if (!key) {
    return NextResponse.json(
      { enabled: false, photos: [] },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  if (!allowVisitor(ip)) {
    return NextResponse.json(
      { enabled: true, error: 'Too many photo requests', photos: [] },
      { status: 429 },
    );
  }

  const sp = request.nextUrl.searchParams;
  if (sp.get('check') === '1') {
    return NextResponse.json(
      { enabled: true, photos: [] },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  }
  const category = sp.get('category')?.trim() || '';
  const rawQuery = sp.get('q')?.trim() || '';
  const page = Math.max(1, Math.min(10, Number(sp.get('page') || 1) || 1));
  const orientation =
    sp.get('orientation') === 'squarish' ? 'squarish' : 'landscape';

  const isCategory = Boolean(category && category in PHOTO_CATEGORY_QUERIES);
  const searchQuery = isCategory
    ? PHOTO_CATEGORY_QUERIES[category]
    : rawQuery.slice(0, 80);

  if (!searchQuery) {
    return NextResponse.json({ enabled: true, photos: [] });
  }

  const cacheKey = `${isCategory ? `cat:${category}` : `q:${searchQuery.toLowerCase()}`}:p${page}:${orientation}`;
  const ttl = isCategory ? CATEGORY_TTL_MS : SEARCH_TTL_MS;
  const cached = photoCache.get(cacheKey);
  if (cached && Date.now() - cached.at < ttl) {
    return NextResponse.json({
      enabled: true,
      cached: true,
      photos: cached.photos,
    });
  }

  try {
    const url = new URL('https://api.unsplash.com/search/photos');
    url.searchParams.set('query', searchQuery);
    url.searchParams.set('page', String(page));
    url.searchParams.set('per_page', '12');
    url.searchParams.set('content_filter', 'high');
    url.searchParams.set('orientation', orientation);

    const res = await fetch(url.toString(), {
      headers: {
        Authorization: `Client-ID ${key}`,
        'Accept-Version': 'v1',
      },
    });

    const remaining = Number(res.headers.get('x-ratelimit-remaining') ?? '50');
    const isRateLimited =
      res.status === 403 ||
      res.status === 429 ||
      (Number.isFinite(remaining) && remaining <= 0);
    if (!res.ok || (Number.isFinite(remaining) && remaining <= 2 && cached)) {
      if (cached) {
        return NextResponse.json({
          enabled: true,
          stale: true,
          photos: cached.photos,
        });
      }
      if (isRateLimited) {
        return NextResponse.json({
          enabled: true,
          rateLimited: true,
          note: 'Reference photos are busy right now. Placeholder boxes will still work.',
          photos: [],
        });
      }
      return NextResponse.json({ enabled: true, photos: [] });
    }

    const data = (await res.json()) as { results?: RawUnsplashItem[] };
    const photos = (data.results ?? [])
      .map(whitelistItem)
      .filter((x): x is UnsplashPhotoCandidate => x !== null);

    photoCache.set(cacheKey, { at: Date.now(), photos });
    return NextResponse.json({ enabled: true, photos });
  } catch {
    if (cached) {
      return NextResponse.json({
        enabled: true,
        stale: true,
        photos: cached.photos,
      });
    }
    return NextResponse.json({ enabled: true, photos: [] });
  }
}
