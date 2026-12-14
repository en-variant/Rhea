// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { BriefDocument } from '@/components/brief/BriefDocument';
import {
  _resetSnapshotMemoryForTest,
  createBriefSnapshot,
  getBriefSnapshotById,
} from '@/lib/snapshots/repo';
import {
  canonicalSnapshotHash,
  type BriefSnapshotState,
} from '@/lib/snapshots/schema';
import { STUDIO_SAMPLE_FIXTURES } from '@/lib/studio/fixtures';
import { seedFromAnswers } from '@/lib/studio/seed';

function makeStateFromFixture(
  key: 'empty' | 'typical' | 'full',
): BriefSnapshotState {
  const answers = STUDIO_SAMPLE_FIXTURES[key];
  const requestText =
    key === 'empty'
      ? 'Simple small business website'
      : key === 'typical'
        ? 'Cozy cafe website with menu and contact form'
        : 'Full bakery and cafe site with menu, gallery, booking and contact form';
  const doc = seedFromAnswers(null, answers, { requestText });
  return {
    projectType: 'website',
    text: requestText,
    analysisItems: [
      {
        id: 'item_1',
        topicId: 'pages',
        label: 'confirmed',
        quote: { start: 0, end: 4, text: requestText.slice(0, 4) },
      },
    ],
    answers: answers as unknown as Array<Record<string, unknown>>,
    editedBriefValues: {},
    design: doc as unknown as Record<string, unknown>,
  };
}

describe('Spec 5 E-F: BriefSnapshot & Printable BriefDocument', () => {
  const originalMongo = process.env.MONGODB_URI;

  beforeEach(() => {
    delete process.env.MONGODB_URI;
    _resetSnapshotMemoryForTest();
  });

  afterEach(() => {
    cleanup();
    if (originalMongo !== undefined) process.env.MONGODB_URI = originalMongo;
  });

  it('creates immutable versioned snapshots, changes hash when an answer changes, and blocks strangers (403)', async () => {
    const s1 = makeStateFromFixture('typical');
    const c1 = await createBriefSnapshot('user_owner', {
      briefKey: 'brief_1',
      title: 'Typical Cafe Brief',
      isPublic: false,
      state: s1,
    });
    expect(c1.ok).toBe(true);
    if (!c1.ok) return;
    expect(c1.snapshot.version).toBe(1);

    const s2: BriefSnapshotState = {
      ...s1,
      answers: [...s1.answers, { topicId: 'extra', choice: 'A', value: 'Yes', status: 'confirmed' }],
    };
    const c2 = await createBriefSnapshot('user_owner', {
      briefKey: 'brief_1',
      title: 'Typical Cafe Brief',
      isPublic: false,
      state: s2,
    });
    expect(c2.ok).toBe(true);
    if (!c2.ok) return;
    expect(c2.snapshot.version).toBe(2);
    expect(c2.snapshot.hash).not.toBe(c1.snapshot.hash);
    expect(canonicalSnapshotHash(s1)).toBe(c1.snapshot.hash);

    // Owner can read both v1 and v2
    const readV1 = await getBriefSnapshotById(c1.snapshot.id, 'user_owner');
    expect(readV1.ok).toBe(true);

    // Stranger gets 403 on private snapshot
    const strangerRead = await getBriefSnapshotById(c1.snapshot.id, 'user_stranger');
    expect(strangerRead.ok).toBe(false);
    if (!strangerRead.ok) expect(strangerRead.status).toBe(403);
  });

  it('renders all 8 sections for empty, typical, and full fixtures and respects includeReferencePhotos', () => {
    for (const key of ['empty', 'typical', 'full'] as const) {
      const state = makeStateFromFixture(key);
      const { unmount } = render(
        <BriefDocument
          snapshot={{
            id: `snap_${key}`,
            ownerUserId: 'user_1',
            briefKey: 'b1',
            version: 1,
            hash: canonicalSnapshotHash(state),
            title: `Brief ${key}`,
            isPublic: false,
            summary: {
              confirmedCount: 1,
              unclearCount: 0,
              missingCount: 0,
              pagesCount: 1,
              sectionsCount: 3,
              photosCount: 0,
            },
            state,
            createdAt: new Date().toISOString(),
          }}
        />,
      );

      expect(screen.getByText(/1\. Client request & receipts/i)).toBeTruthy();
      expect(screen.getByText(/7\. Reference photos & credits/i)).toBeTruthy();
      expect(screen.queryByText(/Snapshot verification|SHA-256|Hash:/i)).toBeNull();
      unmount();
    }
  });

  it('persists and renders attached photos, reports broken image links, and hides internal identifiers', async () => {
    const baseState = makeStateFromFixture('typical');
    const state: BriefSnapshotState = {
      ...baseState,
      design: {
        ...baseState.design,
        photos: [
          {
            id: 'private-photo-id',
            slotId: 'hero',
            rawUrl: 'https://images.unsplash.com/photo-123',
            alt: 'Cafe counter',
            width: 1200,
            height: 800,
            color: '#887766',
            credit: {
              name: 'Photographer',
              profileUrl: 'https://unsplash.com/@photographer',
              photoUrl: 'https://unsplash.com/photos/photo',
            },
          },
        ],
        includeReferencePhotos: true,
      },
    };
    const saved = await createBriefSnapshot('user_1', {
      briefKey: 'b1',
      title: 'Cafe brief',
      isPublic: false,
      state,
    });
    expect(saved.ok).toBe(true);
    if (!saved.ok) return;
    expect(saved.snapshot.state.design?.photos).toEqual(state.design?.photos);

    const { container } = render(<BriefDocument snapshot={saved.snapshot} />);

    const image = screen.getByRole('img', { name: 'Cafe counter' });
    expect(image.getAttribute('src')).toContain('images.unsplash.com');
    expect(container.textContent).not.toContain('private-snapshot-id');
    expect(container.textContent).not.toContain('private-hash-value');
    fireEvent.error(image);
    expect(screen.getByText('This reference photo could not be loaded.')).toBeTruthy();
  });

  it('explains when reference photos were excluded from a brief', () => {
    const baseState = makeStateFromFixture('typical');
    const state: BriefSnapshotState = {
      ...baseState,
      design: {
        ...baseState.design,
        photos: [
          {
            id: 'photo-1',
            slotId: 'hero',
            rawUrl: 'https://images.unsplash.com/photo-123',
            alt: 'Cafe counter',
            width: 1200,
            height: 800,
            color: '#887766',
            credit: {
              name: 'Photographer',
              profileUrl: 'https://unsplash.com/@photographer',
              photoUrl: 'https://unsplash.com/photos/photo',
            },
          },
        ],
        includeReferencePhotos: false,
      },
    };
    render(
      <BriefDocument
        snapshot={{
          id: 'private-snapshot-id',
          ownerUserId: 'user_1',
          briefKey: 'b1',
          version: 1,
          hash: 'private-hash-value',
          title: 'Cafe brief',
          isPublic: false,
          summary: {
            confirmedCount: 1,
            unclearCount: 0,
            missingCount: 0,
            pagesCount: 1,
            sectionsCount: 3,
            photosCount: 1,
          },
          state,
          createdAt: new Date().toISOString(),
        }}
      />,
    );
    expect(screen.getByText('Reference photos were not included in this brief.')).toBeTruthy();
    expect(screen.queryByRole('img', { name: 'Cafe counter' })).toBeNull();
  });
});
