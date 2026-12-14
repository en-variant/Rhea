'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { BriefDocument } from '@/components/brief/BriefDocument';
import type { BriefSnapshotRecord } from '@/lib/snapshots/schema';
import { authFetch } from '@/lib/authFetch';

export default function SnapshotPrintPage() {
  const params = useParams<{ snapshotId: string }>();
  const snapshotId = params?.snapshotId ?? '';
  const [snapshot, setSnapshot] = useState<BriefSnapshotRecord | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!snapshotId) return;
    let cancelled = false;
    authFetch(`/api/snapshots/${encodeURIComponent(snapshotId)}`)
      .then(async (res) => {
        const data = (await res.json()) as {
          ok?: boolean;
          snapshot?: BriefSnapshotRecord;
          error?: string;
        };
        if (!cancelled) {
          if (res.ok && data.ok && data.snapshot) {
            setSnapshot(data.snapshot);
          } else {
            setError(data.error ?? 'Could not load this brief snapshot.');
          }
        }
      })
      .catch(() => {
        if (!cancelled) setError('Network error loading snapshot.');
      });
    return () => {
      cancelled = true;
    };
  }, [snapshotId]);

  if (error) {
    return (
      <main className="mx-auto max-w-xl px-4 py-12 text-center space-y-4">
        <h1 className="font-display text-2xl font-semibold text-forestDeep">
          Unable to open brief snapshot
        </h1>
        <p className="text-sm text-[#B8432F]">{error}</p>
        <Link
          href="/workspace"
          className="inline-flex rounded-xl border border-forest/20 bg-cream px-4 py-2 text-xs font-medium text-forestDeep"
        >
          Back to workspace
        </Link>
      </main>
    );
  }

  if (!snapshot) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-cream text-sm text-forestDeep">
        Loading brief document...
      </main>
    );
  }

  return <BriefDocument snapshot={snapshot} />;
}
