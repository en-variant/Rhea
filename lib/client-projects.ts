'use client';

import type { AuthUser } from '@/lib/auth';
import { authFetch } from '@/lib/authFetch';
import type { BriefSnapshotRecord } from '@/lib/snapshots/schema';
import { useRheaStore, hasCurrentAnalysis } from '@/lib/store';
import { useDesignStore, flushDesignPersist } from '@/lib/studio/store';
import { analyze } from '@/lib/engine';
import { parseDesignDoc } from '@/lib/studio/schema';
import type { DesignDoc } from '@/lib/studio/schema';

type Workflow = ReturnType<typeof useRheaStore.getState>;
const fields = ['text', 'projectType', 'analysis', 'answers', 'currentStep', 'editedBriefValues',
  'rewordedQuestions', 'aiQuestions', 'aiConsent', 'aiEnabled', 'aiRegeneratedHash',
  'aiTryCount', 'openedAiQuestionIds', 'questionIndex', 'customDrafts', 'changeRequests',
  'boardLog', 'designSkipped', 'ui'] as const;
type Draft = Pick<Workflow, (typeof fields)[number]>;
export type ClientProjectState = { kind: 'client-project-v1'; draft: Draft; design: DesignDoc | null };
export type ClientProject = { _id: string; title: string; updatedAt: string; state: ClientProjectState; synced?: boolean };
export type SaveStatus = 'idle' | 'saving' | 'saved' | 'unsynced';

function capture(): ClientProjectState {
  const s = useRheaStore.getState();
  const draft = Object.fromEntries(fields.map(key => [key, s[key]])) as Draft;
  if (draft.aiQuestions.status === 'loading') {
    draft.aiQuestions = { ...draft.aiQuestions, status: 'idle' };
  }
  return { kind: 'client-project-v1', draft, design: useDesignStore.getState().doc };
}

export function isClientProject(value: unknown): value is ClientProject {
  if (!value || typeof value !== 'object') return false;
  const p = value as ClientProject;
  const d = p.state?.draft;
  return typeof p._id === 'string' && typeof p.title === 'string' &&
    p.state?.kind === 'client-project-v1' && !!d && typeof d.text === 'string' &&
    ['website', 'branding'].includes(d.projectType) && Array.isArray(d.answers) &&
    [1, 2, 3, 4].includes(d.currentStep);
}

const keyPrefix = (owner: string) => 'rhea-client-project:' + owner + ':';
const activeKey = 'rhea-active-client-project';
function remember(owner: string, project: ClientProject) {
  try { localStorage.setItem(keyPrefix(owner) + project._id, JSON.stringify(project)); return true; }
  catch { return false; }
}
export function localClientProjects(owner: string): ClientProject[] {
  const result: ClientProject[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key?.startsWith(keyPrefix(owner))) continue;
      try {
        const obj: unknown = JSON.parse(localStorage.getItem(key) ?? 'null');
        if (isClientProject(obj)) result.push(obj);
      } catch { /* ignore damaged cache entries */ }
    }
  } catch { /* storage unavailable */ }
  return result;
}
export function mergeClientProjects(remote: ClientProject[], local: ClientProject[]) {
  const map = new Map(remote.map(p => [p._id, p]));
  for (const p of local) {
    const existing = map.get(p._id);
    if (!existing || (!p.synced && p.updatedAt > existing.updatedAt)) map.set(p._id, p);
  }
  return [...map.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
export function snapshotProject(snapshot: BriefSnapshotRecord): ClientProject {
  const s = snapshot.state;
  const initial = useRheaStore.getInitialState();
  const parsed = s.design ? parseDesignDoc(s.design) : null;
  return {
    _id: 'client-snapshot-' + snapshot.id,
    title: snapshot.title,
    updatedAt: snapshot.createdAt,
    state: {
      kind: 'client-project-v1',
      draft: {
        ...Object.fromEntries(fields.map(key => [key, initial[key]])) as Draft,
        text: s.text, projectType: s.projectType, analysis: analyze(s.text, s.projectType),
        currentStep: 4, answers: s.answers as unknown as Draft['answers'],
        editedBriefValues: s.editedBriefValues,
        changeRequests: (s.changeRequests ?? []) as unknown as Draft['changeRequests'],
        boardLog: (s.decisionLog ?? []) as unknown as Draft['boardLog'],
      },
      design: parsed?.ok ? parsed.doc : null,
    },
  };
}

let active: { owner: string; project: ClientProject; last: string; sent: string; localOk: boolean } | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
let pending: Promise<boolean> | null = null;
let unsub: (() => void)[] = [];
let status: SaveStatus = 'idle';
const listeners = new Set<() => void>();
export const subscribeProjectStatus = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
export const getProjectStatus = () => status;
function updateStatus(next: SaveStatus) { status = next; listeners.forEach(fn => fn()); }
function detach() {
  if (timer) clearTimeout(timer);
  unsub.forEach(fn => fn()); unsub = [];
}
export function activeClientProject(owner: string) { return active?.owner === owner ? active.project : null; }
export function storedActiveProject(owner: string): ClientProject | null {
  try {
    const marker = JSON.parse(sessionStorage.getItem(activeKey) ?? 'null');
    if (marker?.owner !== owner) return null;
    return localClientProjects(owner).find(p => p._id === marker.id) ?? null;
  } catch { return null; }
}

function changed() {
  if (!active || useRheaStore.getState().user?.id !== active.owner) return;
  const state = capture();
  if (!state.draft.text.trim() && !active.project.state.draft.text.trim()) return;
  const serialized = JSON.stringify(state);
  if (serialized === active.last) return;
  active.last = serialized;
  active.project = { ...active.project, title: state.draft.text.trim().replace(/\s+/g, ' ').slice(0, 100) || active.project.title,
    state, synced: false, updatedAt: new Date().toISOString() };
  active.localOk = remember(active.owner, active.project);
  updateStatus('saving');
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => { void flushClientProject(); }, 650);
}

export async function flushClientProject(): Promise<boolean> {
  if (!active) return true;
  if (timer) clearTimeout(timer);
  const a = active;
  while (pending) { await pending; if (active !== a) return false; }
  if ((!a.project.state.draft.text.trim() && a.project.title === 'Untitled project') || a.last === a.sent) return true;
  if (useRheaStore.getState().user?.id !== a.owner) return false;
  const serialized = a.last;
  const project = a.project;
  updateStatus('saving');
  const request = (async () => {
    try {
      const res = await authFetch('/api/briefs', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: project._id, title: project.title, state: project.state, ownerId: a.owner }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error('Save failed');
      a.sent = serialized;
      if (active === a && a.last === serialized) {
        // Server timestamp avoids local clock discrepancies on reopening.
        a.project = { ...a.project, updatedAt: data.brief.updatedAt, synced: true };
        a.localOk = remember(a.owner, a.project);
        updateStatus('saved');
      }
      return true;
    } catch {
      if (active === a) updateStatus('unsynced');
      return false;
    }
  })();
  pending = request;
  const ok = await request;
  if (pending === request) pending = null;
  if (ok && active === a && a.last !== a.sent) return flushClientProject();
  return ok;
}

export function closeClientProject() {
  detach();
  active = null;
  try { sessionStorage.removeItem(activeKey); } catch {}
  updateStatus('idle');
  useRheaStore.getState().resetFlow();
  useRheaStore.setState({ aiConsent: 'unset', aiEnabled: false, aiTryCount: 0 });
  useDesignStore.getState().clearAll();
  flushDesignPersist();
}

export function openClientProject(user: AuthUser, project?: ClientProject) {
  detach();
  active = null;
  useRheaStore.getState().setUser(user);
  useRheaStore.getState().setAuthChecked(true);
  useRheaStore.getState().resetFlow();
  useRheaStore.setState({ aiConsent: 'unset', aiEnabled: false, aiTryCount: 0 });
  useDesignStore.getState().clearAll();
  if (project) {
    const draft = project.state.draft;
    const restored = Object.fromEntries(fields.filter(k => draft[k] !== undefined).map(k => [k, draft[k]])) as Partial<Draft>;
    if (!hasCurrentAnalysis(draft) && draft.currentStep !== 1) {
      restored.analysis = analyze(draft.text, draft.projectType);
    }
    const baseUi = useRheaStore.getInitialState().ui;
    const restoredAnalysis = restored.analysis ?? draft.analysis;
    const answeredTopics = new Set((draft.answers ?? []).map((a) => a.topicId));
    const fallbackSessionIds =
      restoredAnalysis && answeredTopics.size > 0
        ? [
            ...restoredAnalysis.items
              .filter((item) => item.label !== 'confirmed' || answeredTopics.has(item.topicId))
              .map((item) => item.topicId),
            ...(draft.aiQuestions?.questions ?? []).map((q) => q.topicId),
          ]
        : [];
    const savedSessionIds = draft.ui?.sessionTopicIds ?? [];
    restored.ui = {
      ...baseUi,
      ...draft.ui,
      stageOpen: false,
      sessionTopicIds: savedSessionIds.length > 0 ? savedSessionIds : Array.from(new Set(fallbackSessionIds)),
    };
    useRheaStore.setState(restored);
    const design = project.state.design ? parseDesignDoc(project.state.design) : null;
    if (design?.ok) useDesignStore.setState({ doc: design.doc });
  }
  flushDesignPersist();
  const state = capture();
  const record: ClientProject = project ?? { _id: 'client-' + crypto.randomUUID(), title: 'Untitled project', updatedAt: new Date().toISOString(), state };
  active = { owner: user.id, project: record, last: JSON.stringify(state), sent: project?.synced ? JSON.stringify(state) : '', localOk: true };
  if (project) active.localOk = remember(user.id, record);
  try { sessionStorage.setItem(activeKey, JSON.stringify({ owner: user.id, id: record._id })); } catch {}
  unsub = [useRheaStore.subscribe(changed), useDesignStore.subscribe(changed)];
  updateStatus(project?.synced ? 'saved' : project ? 'saving' : 'idle');
  if (project && !project.synced) { active.project = { ...record, state }; void flushClientProject(); }
}

export async function leaveClientProject(): Promise<boolean> {
  const a = active;
  if (!a) return true;
  const saved = await flushClientProject();
  if (active !== a) return false;
  if (!saved && !a.localOk) return false;
  closeClientProject();
  return true;
}

export function clearClientProjectCache(owner: string) {
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i);
      if (key?.startsWith(keyPrefix(owner))) localStorage.removeItem(key);
    }
  } catch { /* unavailable */ }
}
