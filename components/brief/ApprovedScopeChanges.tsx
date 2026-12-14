'use client';

import { useEffect, useState } from 'react';
import { authFetch } from '@/lib/authFetch';
import type { ScopeBaseline, ScopeChangeRequest, ScopeTotals } from '@/lib/scope-guard';
import type { ProjectRecord } from '@/lib/marketplace/schema';

type Payload = { baseline: ScopeBaseline | null; requests: ScopeChangeRequest[]; totals: ScopeTotals | null };
const labels = { new_page: 'Add page', new_feature: 'Add feature', modification: 'Modify requirement', removal: 'Remove requirement' };

export function ApprovedScopeChanges({ projectId, label }: { projectId: string; label?: string }) {
  const [data, setData] = useState<Payload | null>(null);
  useEffect(() => {
    let live = true;
    async function load() {
      try {
        const response = await authFetch(`/api/projects/${encodeURIComponent(projectId)}/scope`, { cache: 'no-store' });
        if (!response.ok) return;
        const result = await response.json() as Payload;
        if (live) setData(result);
      } catch { /* The immutable brief remains readable during temporary network failures. */ }
    }
    void load();
    const timer = window.setInterval(() => { if (!document.hidden) void load(); }, 5000);
    return () => { live = false; window.clearInterval(timer); };
  }, [projectId]);
  const approved = data?.requests?.filter(r => r.status === 'approved') ?? [];
  if (!approved.length) return null;
  return <section className="print-section my-4 rounded-2xl border border-forest/20 bg-white p-5 text-forestDeep">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="font-display text-xl font-semibold">Approved changes to the brief{label ? ` · ${label}` : ''}</h2>

    </div>
    <p className="mt-1 text-sm">These amendments take precedence over the original brief where they change the same requirement. Pending and declined requests are excluded.</p>
    {approved.map(row => <article key={row.id} className="mt-3 border-t border-forest/10 pt-3">
      <p className="text-xs font-semibold text-forest">{row.reference} · {row.simple ? 'Changed requirement' : labels[row.type]}</p>
      <h3 className="mt-1 font-semibold">Original: <s>{row.title}</s></h3>
      <p className="whitespace-pre-wrap text-sm"><strong>Updated:</strong> {row.description}</p>
    </article>)}
  </section>;
}

export function SnapshotScopeChanges({ snapshotId }: { snapshotId: string }) {
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  useEffect(() => {
    let live = true;
    void authFetch('/api/projects', { cache: 'no-store' }).then(async response => {
      if (!response.ok) return;
      const data = await response.json() as { projects?: ProjectRecord[] };
      if (live) setProjects((data.projects ?? []).filter(p => p.snapshotId === snapshotId));
    }).catch(() => {});
    return () => { live = false; };
  }, [snapshotId]);
  return <>{projects.map(p => <ApprovedScopeChanges key={p.id} projectId={p.id} label={projects.length > 1 ? p.id.slice(-6) : undefined} />)}</>;
}
