'use client';

import { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';
import { Button } from '@/components/ui/AuthPrimitives';
import {
  buildUnsplashImageUrl,
  candidateToPhotoRef,
  RELATED_PHOTO_CATEGORIES,
  type UnsplashPhotoCandidate,
} from '@/lib/studio/photos';
import { useDesignStore } from '@/lib/studio/store';

interface PhotoPickerModalProps {
  slotId: string | null;
  category: string | null;
  onClose: () => void;
}

export async function autoFillPhotos(category: string | null) {
  if (!category) return;
  const state = useDesignStore.getState();
  const doc = state.doc;
  if (!doc) return;
  try {
    const res = await fetch(
      `/api/studio/photos?category=${encodeURIComponent(category)}`,
    );
    if (!res.ok) return;
    const data = (await res.json()) as {
      enabled?: boolean;
      photos?: UnsplashPhotoCandidate[];
    };
    if (!data.enabled || !Array.isArray(data.photos) || data.photos.length === 0) {
      return;
    }

    const slots: string[] = [];
    for (const page of doc.pages) {
      for (const blk of page.blocks) {
        if (blk.type === 'hero') slots.push(`${blk.id}:hero`);
        else if (blk.type === 'aboutBio') slots.push(`${blk.id}:about`);
        else if (blk.type === 'gallery') {
          const cnt = Math.min(6, blk.props.count);
          for (let i = 0; i < cnt; i++) slots.push(`${blk.id}:gallery-${i}`);
        } else if (blk.type === 'cardGrid') {
          for (let i = 0; i < blk.props.items.length; i++) {
            slots.push(`${blk.id}:card-${i}`);
          }
        }
      }
    }

    const usedIds = new Set((doc.photos ?? []).map((p) => p.id));
    const nextPhotos = [...(doc.photos ?? [])];
    let idx = 0;
    for (const slotId of slots) {
      if (nextPhotos.some((p) => p.slotId === slotId)) continue;
      while (idx < data.photos.length && usedIds.has(data.photos[idx].id)) {
        idx += 1;
      }
      if (idx >= data.photos.length) break;
      const cand = data.photos[idx++];
      usedIds.add(cand.id);
      nextPhotos.push(candidateToPhotoRef(cand, slotId));
      void trackPhotoDownload(cand.id, cand.downloadLocation);
    }
    state.setSlotPhotos(nextPhotos);
  } catch {
    // Non-fatal
  }
}

export async function trackPhotoDownload(
  photoId: string,
  downloadLocation: string,
) {
  if (!downloadLocation) return;
  try {
    await fetch('/api/studio/photos/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ photoId, downloadLocation }),
    });
    useDesignStore.getState().markPhotoTracked(photoId);
  } catch {
    // Non-fatal
  }
}

export function PhotoPickerModal({
  slotId,
  category,
  onClose,
}: PhotoPickerModalProps) {
  const setSlotPhoto = useDesignStore((s) => s.setSlotPhoto);
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(
    category ?? null,
  );
  const [results, setResults] = useState<UnsplashPhotoCandidate[]>([]);
  const [loading, setLoading] = useState(false);
  const [rateLimitedNote, setRateLimitedNote] = useState<string | null>(null);

  const relatedCategories =
    category && RELATED_PHOTO_CATEGORIES[category]
      ? RELATED_PHOTO_CATEGORIES[category].slice(0, 4)
      : ['cafe', 'office', 'portfolio', 'retail'];

  const loadPhotos = async (searchText?: string, overrideCat?: string | null) => {
    setLoading(true);
    setRateLimitedNote(null);
    try {
      const catToUse = overrideCat !== undefined ? overrideCat : activeCategory;
      const sp = new URLSearchParams();
      if (searchText && searchText.trim()) {
        sp.set('q', searchText.trim());
      } else if (catToUse) {
        sp.set('category', catToUse);
      } else {
        sp.set('q', 'modern workspace');
      }
      const res = await fetch(`/api/studio/photos?${sp.toString()}`);
      if (!res.ok) return;
      const data = (await res.json()) as {
        enabled?: boolean;
        rateLimited?: boolean;
        note?: string;
        photos?: UnsplashPhotoCandidate[];
      };
      if (data.rateLimited && data.note) {
        setRateLimitedNote(data.note);
      }
      if (data.enabled && Array.isArray(data.photos)) {
        setResults(data.photos.slice(0, 12));
      } else {
        setResults([]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!slotId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [slotId, onClose]);

  useEffect(() => {
    if (!slotId) return;
    let cancelled = false;
    const sp = new URLSearchParams();
    if (category) {
      sp.set('category', category);
    } else {
      sp.set('q', 'modern workspace');
    }
    fetch(`/api/studio/photos?${sp.toString()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (data: { enabled?: boolean; photos?: UnsplashPhotoCandidate[] } | null) => {
          if (cancelled) return;
          if (data?.enabled && Array.isArray(data.photos)) {
            setResults(data.photos.slice(0, 12));
          } else {
            setResults([]);
          }
        },
      )
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [slotId, category]);

  if (!slotId) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Choose a photo"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-forestDeep/45 p-4"
    >
      <div className="flex max-h-[85vh] w-full max-w-3xl flex-col rounded-2xl border border-forest/20 bg-cream text-forestDeep shadow-2xl">
        <div className="flex items-center justify-between border-b border-forest/15 px-5 py-4">
          <div>
            <h2 className="font-display text-xl font-semibold">
              Choose a photo
            </h2>
            <p className="text-xs text-forestDeep/75">
              Reference photos only. Your freelancer will use your own photos.
            </p>
          </div>
          <Button
            variant="ghost"
            aria-label="Close photo picker"
            className="min-h-10! px-2.5! py-1! text-xs!"
            onClick={onClose}
          >
            <X className="h-4 w-4" aria-hidden="true" />
            Close
          </Button>
        </div>

        <form
          className="flex flex-wrap items-center gap-2 border-b border-forest/10 px-5 py-3"
          onSubmit={(e) => {
            e.preventDefault();
            void loadPhotos(query);
          }}
        >
          <label className="relative flex-1 min-w-[200px]">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-forestDeep/60"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search another kind of photo"
              className="min-h-10 w-full rounded-xl border border-forest/20 bg-white pl-9 pr-3 text-sm text-forestDeep"
            />
          </label>
          <Button
            type="submit"
            variant="secondary"
            className="min-h-10! px-3! py-1.5! text-xs!"
          >
            Search
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="min-h-10! px-3! py-1.5! text-xs!"
            onClick={() => {
              setSlotPhoto(slotId, null);
              onClose();
            }}
          >
            Use a grey box instead
          </Button>
        </form>

        <div className="flex flex-wrap items-center gap-1.5 border-b border-forest/10 px-5 py-2">
          <span className="text-[11px] text-forestDeep/70 mr-1">Related:</span>
          {relatedCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setActiveCategory(cat);
                setQuery('');
                void loadPhotos('', cat);
              }}
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                activeCategory === cat
                  ? 'bg-forest text-cream'
                  : 'bg-creamSoft text-forestDeep hover:bg-forest/10'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {rateLimitedNote ? (
          <p className="mx-5 mt-3 rounded-xl border border-forest/20 bg-white px-3 py-2 text-xs text-forestDeep/85">
            {rateLimitedNote}
          </p>
        ) : null}

        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          {loading ? (
            <p className="py-8 text-center text-sm text-forestDeep/70">
              Loading reference photos...
            </p>
          ) : results.length === 0 ? (
            <p className="py-8 text-center text-sm text-forestDeep/70">
              No photos found. Try another search word or use a grey box.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-3">
              {results.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    const ref = candidateToPhotoRef(item, slotId);
                    setSlotPhoto(slotId, ref);
                    void trackPhotoDownload(item.id, item.downloadLocation);
                    onClose();
                  }}
                  className="group overflow-hidden rounded-xl border border-forest/15 bg-white text-left hover:border-forest cursor-pointer"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={buildUnsplashImageUrl(item.rawUrl, 500)}
                    alt={item.alt}
                    loading="lazy"
                    className="h-32 w-full object-cover"
                  />
                  <div className="px-2.5 py-1.5 text-[11px] text-forestDeep/80 truncate">
                    Photo by {item.photographerName}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
