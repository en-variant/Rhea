export const PHOTO_CATEGORY_QUERIES: Record<string, string> = {
  cafe: 'cafe interior coffee',
  bakery: 'bakery pastry',
  retail: 'boutique shop display',
  portfolio: 'creative studio workspace',
  office: 'modern office team',
  clinic: 'clinic reception',
  fitness: 'gym fitness studio',
  salon: 'hair salon interior',
  classroom: 'classroom learning',
  community: 'community volunteers',
  wedding: 'wedding decor',
  realestate: 'modern home interior',
  tech: 'startup team laptop',
  hotel: 'hotel room',
  trades: 'tradesperson tools',
  blog: 'writing desk notebook',
};

export const RELATED_PHOTO_CATEGORIES: Record<string, readonly string[]> = {
  cafe: ['cafe', 'bakery', 'hotel', 'community'],
  bakery: ['bakery', 'cafe', 'retail', 'wedding'],
  retail: ['retail', 'bakery', 'portfolio', 'office'],
  portfolio: ['portfolio', 'office', 'tech', 'blog'],
  office: ['office', 'tech', 'portfolio', 'community'],
  clinic: ['clinic', 'salon', 'fitness', 'office'],
  fitness: ['fitness', 'clinic', 'salon', 'community'],
  salon: ['salon', 'clinic', 'fitness', 'retail'],
  classroom: ['classroom', 'community', 'office', 'blog'],
  community: ['community', 'classroom', 'cafe', 'blog'],
  wedding: ['wedding', 'hotel', 'bakery', 'cafe'],
  realestate: ['realestate', 'hotel', 'office', 'trades'],
  tech: ['tech', 'office', 'portfolio', 'blog'],
  hotel: ['hotel', 'realestate', 'cafe', 'wedding'],
  trades: ['trades', 'realestate', 'office', 'retail'],
  blog: ['blog', 'portfolio', 'cafe', 'classroom'],
};

export interface UnsplashPhotoCandidate {
  id: string;
  alt: string;
  width: number;
  height: number;
  color: string;
  rawUrl: string;
  photoUrl: string;
  photographerName: string;
  photographerUrl: string;
  downloadLocation: string;
}

export interface StudioPhotoRef {
  id: string;
  slotId: string;
  rawUrl: string;
  alt: string;
  width: number;
  height: number;
  color: string;
  credit: {
    name: string;
    profileUrl: string;
    photoUrl: string;
  };
  downloadLocation?: string;
  tracked?: boolean;
}

export function isValidUnsplashImageUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'images.unsplash.com' ||
        parsed.hostname === 'plus.unsplash.com')
    );
  } catch {
    return false;
  }
}

export function isValidUnsplashPageUrl(pageUrl: string): boolean {
  try {
    const parsed = new URL(pageUrl);
    return (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'unsplash.com' ||
        parsed.hostname.endsWith('.unsplash.com'))
    );
  } catch {
    return false;
  }
}

export const PHOTO_UTM_QUERY = 'utm_source=rhea&utm_medium=referral';

export function appendUnsplashUtm(url: string): string {
  if (!url) return 'https://unsplash.com/?' + PHOTO_UTM_QUERY;
  const sep = url.includes('?') ? '&' : '?';
  return url.includes('utm_source=') ? url : `${url}${sep}${PHOTO_UTM_QUERY}`;
}

export function buildUnsplashImageUrl(rawUrl: string, width = 1200): string {
  if (!rawUrl || !isValidUnsplashImageUrl(rawUrl)) return '';
  const clampedWidth = Math.max(200, Math.min(1600, Math.round(width)));
  const sep = rawUrl.includes('?') ? '&' : '?';
  return `${rawUrl}${sep}auto=format&fit=crop&w=${clampedWidth}&q=80`;
}

export function candidateToPhotoRef(
  c: UnsplashPhotoCandidate,
  slotId: string,
): StudioPhotoRef {
  return {
    id: c.id,
    slotId,
    rawUrl: c.rawUrl,
    alt: c.alt || 'Reference photo',
    width: c.width,
    height: c.height,
    color: c.color || '#E5E7EB',
    credit: {
      name: c.photographerName,
      profileUrl: appendUnsplashUtm(c.photographerUrl),
      photoUrl: appendUnsplashUtm(c.photoUrl),
    },
    ...(c.downloadLocation ? { downloadLocation: c.downloadLocation } : {}),
    tracked: false,
  };
}
