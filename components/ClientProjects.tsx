'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { ArrowRight, FileText, FolderOpen, Plus, RefreshCw } from 'lucide-react';
import type { AuthUser } from '@/lib/auth';
import type { BriefSnapshotRecord } from '@/lib/snapshots/schema';
import { useRheaStore } from '@/lib/store';
import { useDesignStore } from '@/lib/studio/store';
import { Logo } from '@/components/Logo';
import { BackgroundMedia } from '@/components/background/BackgroundMedia';
import { Button } from '@/components/ui/AuthPrimitives';
import AuthenticatedWorkspace from './AuthenticatedWorkspace';
import { useAuth } from '@/components/auth/AuthProvider';
import {
  activeClientProject, closeClientProject, flushClientProject, getProjectStatus,
  isClientProject, leaveClientProject, localClientProjects, mergeClientProjects,
  openClientProject, snapshotProject, storedActiveProject, subscribeProjectStatus, type ClientProject,
} from '@/lib/client-projects';

const stepLabels = ['Request draft', 'Review', 'Decisions', 'Brief'];

export default function ClientProjects({ user, onLogout }: { user: AuthUser; onLogout: () => Promise<void> }) {
  const { authFetch } = useAuth();
  const [editing, setEditing] = useState(false);
  const [ready, setReady] = useState(false);
  const [projects, setProjects] = useState<ClientProject[]>([]);
  const [snapshots, setSnapshots] = useState<BriefSnapshotRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const saveStatus = useSyncExternalStore(subscribeProjectStatus, getProjectStatus, () => 'idle' as const);

  const reload = useCallback(async () => {
    setLoading(true); setError('');
    const local = localClientProjects(user.id);
    setProjects(local);
    const results = await Promise.allSettled([
      authFetch('/api/briefs', { cache: 'no-store' }).then(async r => {
        if (!r.ok) throw new Error('Projects unavailable');
        const data = await r.json(); if (!data.ok) throw new Error('Projects unavailable');
        return (data.briefs ?? []).filter(isClientProject).map((p: ClientProject) => ({ ...p, synced: true })) as ClientProject[];
      }),
      authFetch('/api/snapshots', { cache: 'no-store' }).then(async r => {
        if (!r.ok) throw new Error('Snapshots unavailable');
        const data = await r.json(); if (!data.ok) throw new Error('Snapshots unavailable');
        return (data.snapshots ?? []) as BriefSnapshotRecord[];
      }),
    ]);
    if (results[0].status === 'fulfilled') setProjects(mergeClientProjects(results[0].value, localClientProjects(user.id)));
    else setError('Account projects could not be loaded. Any drafts saved on this device are still shown.');
    if (results[1].status === 'fulfilled') setSnapshots(results[1].value);
    else setError(prev => prev || 'Previously shared snapshots could not be loaded.');
    setLoading(false);
  }, [authFetch, user.id]);

  useEffect(() => {
    // The active editor survives navigation to the studio and back. A fresh
    // login starts from the account's project list, not someone else's draft.
    let cancelled = false;
    queueMicrotask(() => {
    if (cancelled) return;
    const current = activeClientProject(user.id);
    if (current) { setEditing(true); setReady(true); return; }
    const resume = storedActiveProject(user.id);
    if (resume) { openClientProject(user, resume); setEditing(true); }
    else {
      closeClientProject();
      useRheaStore.getState().setUser(user);
      useRheaStore.getState().setAuthChecked(true);
      useDesignStore.getState().clearAll();
      void reload();
    }
    setReady(true);
    });
    return () => { cancelled = true; };
  }, [user, reload]);

  const open = (project?: ClientProject) => {
    openClientProject(user, project);
    setEditing(true);
  };
  const goProjects = async () => {
    if (busy) return;
    setBusy(true);
    if (await leaveClientProject()) {
      setEditing(false); void reload();
    } else setError('Could not save your project. Retry before leaving.');
    setBusy(false);
  };
  const newProject = async () => {
    if (busy) return;
    setBusy(true);
    if (await leaveClientProject()) open();
    else setError('Could not save your project. Retry before starting another.');
    setBusy(false);
  };
  const signOut = async () => {
    if (!(await leaveClientProject())) throw new Error('Could not save your project.');
    await onLogout();
  };

  if (!ready) return <main className="p-8 text-center text-forestDeep">Loading projects…</main>;
  if (editing) return <AuthenticatedWorkspace user={user} onLogout={signOut}
    onNewProject={() => void newProject()}
    projectToolbar={<div className="flex flex-wrap items-center justify-between gap-2 border-b border-forest/10 bg-cream px-4 py-2 text-sm">
      <button type="button" disabled={busy} onClick={() => void goProjects()} className="font-medium text-forest underline underline-offset-4">← My projects</button>
      <div className="flex flex-wrap items-center gap-3">
        <span role="status">{saveStatus === 'saving' ? 'Saving…' : saveStatus === 'saved' ? 'Saved to account' : saveStatus === 'unsynced' ? 'Not synced — saved on this device if storage is available' : 'Changes save automatically'}</span>
        {saveStatus === 'unsynced' && <button type="button" className="underline" onClick={() => void flushClientProject()}>Retry save</button>}
      </div>
      {error && <p role="alert" className="w-full text-coralInk">{error}</p>}
    </div>} />;

  const latestSnapshots = [...new Map([...snapshots].sort((a,b) => a.version - b.version).map(s => [s.briefKey, s])).values()]
    .filter(s => !projects.some(p => p._id === s.briefKey || p._id === 'client-snapshot-' + s.id));
  return (
    <>
    <main className="background-media-scope relative min-h-dvh bg-cream/85 text-forestDeep">
      <BackgroundMedia videoEnabled />
      <header className="relative z-10 border-b border-forest/15 bg-cream/75 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-5">
          <Logo variant="light" width={120} />
          <nav className="flex flex-wrap items-center gap-4 text-sm font-medium">
            <Link href="/freelancers">Find freelancers</Link>
            <Link href="/inbox">Inbox</Link>
            <Link href="/account">Account</Link>
            <Button variant="secondary" disabled={busy} onClick={async () => { setBusy(true); try { await signOut(); } catch { setError('Could not sign out. Please retry.'); } finally { setBusy(false); } }}>Sign out</Button>
          </nav>
        </div>
      </header>
      <div className="relative z-10 mx-auto max-w-6xl space-y-6 px-5 py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div><h1 className="font-display text-4xl font-semibold">My projects</h1>
            <p className="mt-2 text-forestDeep/75">Welcome, {user.name}. Pick up a request where you left off.</p></div>
          <Button onClick={() => open()}><Plus size={18} /> New project</Button>
        </div>
        {error && <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-coral/30 p-4 text-coralInk">{error}<button type="button" onClick={() => void reload()} className="inline-flex items-center gap-1 underline"><RefreshCw size={14}/> Retry</button></div>}
        {loading && <p role="status">Loading saved projects…</p>}
        {!loading && !projects.length && <div className="rounded-2xl border border-dashed border-forest/25 p-12 text-center"><FolderOpen className="mx-auto mb-3" size={34}/><h2 className="font-display text-2xl">No projects yet</h2><p className="mt-2 mb-5 text-forestDeep/75">Create a request. Your draft, decisions and design will be saved as you work.</p><Button onClick={() => open()}>Start a project</Button></div>}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map(project => <button key={project._id} type="button" onClick={() => open(project)} className="flex min-w-0 flex-col gap-3 rounded-2xl border border-forest/15 bg-creamSoft/60 p-5 text-left hover:border-forest/60 focus-visible:outline-2 focus-visible:outline-forest">
            <span className="flex items-center justify-between gap-2 text-xs font-medium"><FileText size={20}/><span className="rounded-full bg-forest/10 px-3 py-1">{stepLabels[project.state.draft.currentStep - 1]}</span></span>
            <strong className="line-clamp-2 min-h-12 text-lg">{project.title}</strong>
            <span className="text-sm capitalize text-forestDeep/70">{project.state.draft.projectType} · {new Date(project.updatedAt).toLocaleDateString()}{!project.synced && ' · On this device'}</span>
            <span className="mt-auto flex items-center justify-between font-medium text-forest">Open project <ArrowRight size={17}/></span>
          </button>)}
        </div>
        {!!latestSnapshots.length && <section className="space-y-3">
          <h2 className="font-display text-2xl">Previously saved briefs</h2>
          <p className="text-sm text-forestDeep/70">Reopen a saved snapshot as an editable project. The original shared version stays unchanged.</p>
          {latestSnapshots.map(s => <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-forest/15 p-4"><div><strong>{s.title}</strong><p className="line-clamp-2 text-sm text-forestDeep/75">{s.state.text}</p><span className="text-xs">Version {s.version}</span></div><Button variant="secondary" onClick={() => open(snapshotProject(s))}>Reopen brief</Button></div>)}
        </section>}
      </div>
    </main>
    </>
  );
}
