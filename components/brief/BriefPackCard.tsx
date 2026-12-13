'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Copy, ExternalLink, FileCheck2, Printer, RefreshCw, Send } from 'lucide-react';
import type { BriefSnapshotRecord, BriefSnapshotState } from '@/lib/snapshots/schema';
import { useRheaStore } from '@/lib/store';
import { activeClientProject } from '@/lib/client-projects';
import { useDesignStore } from '@/lib/studio/store';

export function BriefPackCard() {
  const user = useRheaStore((s) => s.user);
  const analysis = useRheaStore((s) => s.analysis);
  const text = useRheaStore((s) => s.text);
  const projectType = useRheaStore((s) => s.projectType);
  const answers = useRheaStore((s) => s.answers);
  const editedBriefValues = useRheaStore((s) => s.editedBriefValues);
  const designSkipped = useRheaStore((s) => s.designSkipped);
  const changeRequests = useRheaStore((s) => s.changeRequests);
  const decisionLog = useRheaStore((s) => s.boardLog);
  const designDoc = useDesignStore((s) => s.doc);

  const [snapshot, setSnapshot] = useState<BriefSnapshotRecord | null>(null);
  const [prevSnapshot, setPrevSnapshot] = useState<BriefSnapshotRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const isGuest = !user || user.guest;
  const briefKey = (user && activeClientProject(user.id)?._id) || `${projectType}:${(analysis?.text || text || 'brief').slice(0, 24)}`;

  const buildCurrentState = (): BriefSnapshotState => ({
    projectType,
    text: analysis?.text || text || 'Project request',
    analysisItems: (analysis?.items ?? []).map((i) => ({
      id: i.id,
      topicId: i.topicId,
      label: i.label,
      ...(i.quote ? { quote: i.quote } : {}),
    })),
    answers: answers as unknown as Array<Record<string, unknown>>,
    editedBriefValues,
    changeRequests: changeRequests as unknown as Array<Record<string, unknown>>,
    decisionLog: decisionLog as unknown as Array<Record<string, unknown>>,
    design: designSkipped ? null : (designDoc as unknown as Record<string, unknown>) ?? null,
  });

  const createOrUpdateSnapshot = async (): Promise<BriefSnapshotRecord | null> => {
    if (isGuest) {
      setStatusMsg('Create an account to save versioned snapshots.');
      return null;
    }
    setSaving(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/snapshots', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          briefKey,
          title: user?.business ? `${user.business} Brief` : 'Project Brief',
          isPublic: false,
          state: buildCurrentState(),
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        snapshot?: BriefSnapshotRecord;
        error?: string;
        message?: string;
      };
      if (!res.ok || !data.ok || !data.snapshot) {
        setStatusMsg(data.message ?? data.error ?? 'Could not save snapshot.');
        return null;
      }
      if (snapshot) {
        setPrevSnapshot(snapshot);
      }
      setSnapshot(data.snapshot);
      setStatusMsg(`Saved snapshot v${data.snapshot.version}.`);
      return data.snapshot;
    } catch {
      setStatusMsg('Network error saving snapshot.');
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handleFindFreelancer = async () => {
    if (isGuest) {
      window.location.assign('/freelancers');
      return;
    }
    const snap = snapshot && JSON.stringify(snapshot.state) === JSON.stringify(buildCurrentState()) ? snapshot : await createOrUpdateSnapshot();
    if (snap) {
      window.location.assign(`/freelancers?snapshot=${encodeURIComponent(snap.id)}`);
    }
  };

  const printHref = snapshot ? `/brief/${snapshot.id}/print` : '/brief/local/print';

  const whatChanged: string[] = [];
  if (prevSnapshot && snapshot) {
    if (prevSnapshot.state.text !== snapshot.state.text) {
      whatChanged.push('Original request text updated.');
    }
    if (
      JSON.stringify(prevSnapshot.state.answers) !==
      JSON.stringify(snapshot.state.answers)
    ) {
      whatChanged.push('Client answers updated.');
    }
    if (
      JSON.stringify(prevSnapshot.state.design) !==
      JSON.stringify(snapshot.state.design)
    ) {
      whatChanged.push('Visual layout or colours updated.');
    }
    if (whatChanged.length === 0) {
      whatChanged.push('New snapshot version recorded.');
    }
  }

  return (
    <section
      aria-label="Brief pack"
      className="mt-6 rounded-2xl border border-forest/20 bg-white p-5 shadow-sm space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <FileCheck2 className="h-4 w-4 text-forest" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-forestDeep">
              Brief pack
            </h2>
            <span className="rounded-md bg-creamSoft px-2 py-0.5 font-mono text-[11px] text-forestDeep">
              {snapshot ? `v${snapshot.version}` : 'Local draft'}
            </span>
          </div>
          <p className="text-xs text-forestDeep/75">
            {snapshot
              ? `Snapshot ${snapshot.id} · ${snapshot.hash.slice(0, 12)}`
              : isGuest
                ? 'Guests can print locally. Sign in to save versioned snapshots.'
                : 'Save an immutable snapshot before sharing with a freelancer.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={printHref}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-forest/20 bg-cream px-3 py-1.5 text-xs font-medium text-forestDeep hover:bg-creamSoft"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            Open
          </Link>
          <Link
            href={printHref}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-forest/20 bg-cream px-3 py-1.5 text-xs font-medium text-forestDeep hover:bg-creamSoft"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            Download PDF
          </Link>
          <button
            type="button"
            onClick={() => {
              const url =
                typeof window !== 'undefined'
                  ? `${window.location.origin}${printHref}`
                  : printHref;
              void navigator.clipboard?.writeText(url);
              setCopied(true);
              window.setTimeout(() => setCopied(false), 2000);
            }}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-forest/20 bg-cream px-3 py-1.5 text-xs font-medium text-forestDeep hover:bg-creamSoft cursor-pointer"
          >
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            {copied ? 'Copied' : 'Copy print link'}
          </button>
          {!isGuest ? (
            <button
              type="button"
              disabled={saving}
              onClick={() => void createOrUpdateSnapshot()}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-forest/20 bg-cream px-3 py-1.5 text-xs font-medium text-forestDeep hover:bg-creamSoft disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              {snapshot ? 'Send an update' : 'Save snapshot'}
            </button>
          ) : null}
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleFindFreelancer()}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-forest px-3.5 py-1.5 text-xs font-semibold text-cream hover:bg-forestDeep disabled:opacity-50 cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            Send to a freelancer
          </button>
        </div>
      </div>

      {statusMsg ? (
        <p role="status" className="text-xs font-medium text-forest">
          {statusMsg}
        </p>
      ) : null}

      {whatChanged.length > 0 ? (
        <div className="rounded-xl border border-forest/15 bg-creamSoft/60 p-3 text-xs space-y-1">
          <p className="font-semibold text-forestDeep">What changed</p>
          <ul className="list-disc pl-5 text-forestDeep/85">
            {whatChanged.map((c, i) => (
              <li key={i}>{c}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
