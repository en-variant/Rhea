'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { authFetch } from '@/lib/authFetch';
import { activeClientProject } from '@/lib/client-projects';
import type { AuthUser } from '@/lib/auth';
import type { ProjectRecord } from '@/lib/marketplace/schema';
import type { BriefSnapshotRecord } from '@/lib/snapshots/schema';
import type { ConversationRecord } from '@/lib/chat/schema';
import { useRheaStore } from '@/lib/store';
import { ScopeGuardPanel } from '@/components/ScopeGuardPanel';
import { ApprovedScopeChanges } from '@/components/brief/ApprovedScopeChanges';

export function ClientScopeGuard({ user, mode, onManage }: { user: AuthUser; mode: 'manage' | 'approved'; onManage?: () => void }) {
  const projectType = useRheaStore(s => s.projectType);
  const text = useRheaStore(s => s.analysis?.text || s.text);
  const key = activeClientProject(user.id)?._id || `${projectType}:${(text || 'brief').slice(0, 24)}`;
  const [projects, setProjects] = useState<Array<ProjectRecord & { label: string }>>([]);
  const [selected, setSelected] = useState('');
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  useEffect(() => {
    let live = true;
    async function load() {
      try {
        const [p, s, c] = await Promise.all([
          authFetch('/api/projects', { cache: 'no-store' }),
          authFetch('/api/snapshots', { cache: 'no-store' }),
          authFetch('/api/conversations', { cache: 'no-store' }),
        ]);
        if (!p.ok || !s.ok) throw new Error('Projects unavailable');
        const projectData = await p.json() as { projects?: ProjectRecord[] };
        const snapshotData = await s.json() as { snapshots?: BriefSnapshotRecord[] };
        const conversations = c.ok ? (await c.json() as { conversations?: ConversationRecord[] }).conversations ?? [] : [];
        const snapshots = (snapshotData.snapshots ?? []).filter(row => row.briefKey === key || key === 'client-snapshot-' + row.id);
        const ids = new Set(snapshots.map(row => row.id));
        const matching = (projectData.projects ?? []).filter(row => row.clientUserId === user.id && ids.has(row.snapshotId))
          .map(row => ({ ...row, label: conversations.find(conv => conv.id === row.conversationId)?.freelancerName || `Freelancer project ${row.id.slice(-6)}` }));
        if (live) {
          setProjects(matching);
          setSelected(previous => matching.some(row => row.id === previous) ? previous : matching.length === 1 ? matching[0].id : '');
          setState('ready');
        }
      } catch { if (live) setState('error'); }
    }
    void load();
    const interval = window.setInterval(() => { if (!document.hidden) void load(); }, 10000);
    return () => { live = false; window.clearInterval(interval); };
  }, [key, user.id]);

  if (mode === 'approved') return projects.length > 0 ? (
    <section className="mx-auto max-w-6xl space-y-4 px-4 pb-8">
      {projects.map(row => <ApprovedScopeChanges key={row.id} projectId={row.id} label={row.label} />)}
      <button type="button" onClick={onManage} className="rounded-xl border border-forest/20 bg-white px-4 py-2 text-sm font-semibold">Open Scope Guard →</button>
    </section>
  ) : null;

  return <section className="mx-auto max-w-5xl space-y-5 px-4 py-8 text-forestDeep">
    <h1 className="font-display text-3xl font-semibold">Scope Guard</h1>
    <p className="text-sm text-forestDeep/80">Propose changes and send them to the freelancer working on this brief. Only changes approved by both parties become part of the agreed scope.</p>
    {state === 'loading' ? <p role="status">Loading your linked projects…</p> : state === 'error' ? <p role="alert">Could not load your linked projects. Please return to the brief and retry.</p> : projects.length === 0 ? (
      <div className="rounded-2xl border border-forest/20 bg-white p-5">
        <h2 className="font-semibold">No accepted freelancer request for this brief yet</h2>
        <p className="mt-2 text-sm">Share this brief with a freelancer and wait for them to accept. Then you can send changes here.</p>
        <Link href="/inbox" className="mt-3 inline-flex rounded-lg bg-forest px-4 py-2 text-sm font-semibold text-cream">Open messages</Link>
      </div>
    ) : <>
      <label className="block text-sm font-semibold">Freelancer working on this brief
        <select value={selected} onChange={event => setSelected(event.target.value)} className="mt-2 block w-full rounded-xl border border-forest/20 bg-white px-3 py-3">
          <option value="">Choose a freelancer project</option>
          {projects.map(row => <option key={row.id} value={row.id}>{row.label} · {row.status} · {row.id.slice(-6)}</option>)}
        </select>
      </label>

    </>}
    <ScopeGuardPanel key={selected || 'unlinked'} projectId={selected || undefined} />
  </section>;
}
