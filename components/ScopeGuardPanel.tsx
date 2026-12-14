'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '@/components/auth/AuthProvider';
import type { ScopeChangeRequest } from '@/lib/scope-guard';

type Payload = { requirements?: { id: string; label: string; value: string }[]; project: { status: string; clientUserId: string; freelancerUserId: string }; requests: ScopeChangeRequest[] };

export function ScopeGuardPanel({ projectId }: { projectId?: string }) {
  const { user, authFetch } = useAuth();
  const [data, setData] = useState<Payload | null>(null);
  const [topic, setTopic] = useState('');
  const [original, setOriginal] = useState('');
  const [change, setChange] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const retry = useRef<{ fingerprint: string; key: string } | null>(null);
  const endpoint = `/api/projects/${encodeURIComponent(projectId ?? '')}/scope`;
  const load = useCallback(async () => {
    if (!projectId) return;
    try {
      const response = await authFetch(endpoint, { cache: 'no-store' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Could not load Scope Guard.');
      setData(result);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not load Scope Guard.'); }
  }, [authFetch, endpoint, projectId]);
  useEffect(() => {
    const initialLoad = window.setTimeout(() => { void load(); }, 0);
    const timer = window.setInterval(() => { if (!document.hidden) void load(); }, 5000);
    return () => { window.clearTimeout(initialLoad); window.clearInterval(timer); };
  }, [load]);
  useEffect(() => {
    if (data && window.location.hash.startsWith('#cr_')) document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ block: 'nearest' });
  }, [data]);
  async function send() {
    if (!projectId || !data || busy) return;
    setError(''); setNotice('');
    if (original.trim().length < 3 || change.trim().length < 10) { setError('Enter the original requirement (3+ characters) and requested change (10+ characters).'); return; }
    const fingerprint = JSON.stringify([topic, original, change]);
    if (retry.current?.fingerprint !== fingerprint) retry.current = { fingerprint, key: crypto.randomUUID() };
    setBusy(true);
    try {
      const response = await authFetch(`${endpoint}/change-requests`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ simple: true, idempotencyKey: retry.current.key, title: original.trim(), description: change.trim(), type: 'modification', affectedTopic: topic || '__new_item__', affectedTopicLabel: data.requirements?.find(r => r.id === topic)?.label || original.trim() }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Could not send request.');
      setTopic(''); setOriginal(''); setChange(''); retry.current = null; setNotice('Change request sent. Waiting for approval.'); await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not send request.'); } finally { setBusy(false); }
  }
  async function decide(request: ScopeChangeRequest, action: 'approve' | 'decline') {
    if (busy) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const response = await authFetch(`${endpoint}/change-requests/${encodeURIComponent(request.id)}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, version: request.version, ...(action === 'approve' && !request.simple ? { typedName: user?.name } : {}) }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Could not update request.');
      setNotice(action === 'approve' ? 'Approval recorded.' : 'Change declined.'); await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not update request.'); } finally { setBusy(false); }
  }
  const closed = data?.project.status === 'completed' || data?.project.status === 'cancelled';
  return <section className="rounded-2xl border border-forest/15 bg-white p-5 space-y-4">
    <h2 className="font-display text-xl font-semibold">Change requests</h2>
    {error && <p role="alert" className="text-sm text-coralInk">{error}</p>}
    {notice && <p role="status" className="text-sm text-forest">{notice}</p>}
    {!closed && <div className="space-y-3">
      <label className="block text-sm font-semibold">Original feature or requirement
      {!!data?.requirements?.length && <select aria-label="Choose original requirement" value={topic} onChange={e => { setTopic(e.target.value); setOriginal(data.requirements?.find(r => r.id === e.target.value)?.value.slice(0, 120) || ''); }} className="mt-1 w-full rounded-lg border px-3 py-2"><option value="">Enter manually</option>{data.requirements.map(r => <option key={r.id} value={r.id}>{r.label}</option>)}</select>}
      <textarea rows={2} maxLength={120} value={original} onChange={e => setOriginal(e.target.value)} className="mt-1 w-full rounded-lg border px-3 py-2" placeholder="What was originally agreed?" /></label>
      <label className="block text-sm font-semibold">Requested change<textarea rows={4} maxLength={3000} value={change} onChange={e => setChange(e.target.value)} className="mt-1 w-full rounded-lg border px-3 py-2" placeholder="What should change?" /></label>
      <button type="button" disabled={!data || !projectId || busy} onClick={() => void send()} className="rounded-xl bg-forest px-4 py-2 text-sm font-semibold text-cream disabled:opacity-50">Send change request</button>
      {!projectId && <p className="text-xs">Link an accepted freelancer project to send this request.</p>}
      {projectId && !data && !error && <p role="status">Loading Scope Guard…</p>}
    </div>}
    {(data?.requests ?? []).map(request => <article key={request.id} id={request.id} className="rounded-xl border border-forest/15 p-4 space-y-2">
      <div className="flex justify-between text-xs font-semibold"><span>{request.reference}</span><span className="capitalize">{request.status}</span></div>
      <p className="text-sm"><strong>Original:</strong> {request.title}</p>
      <p className="text-sm whitespace-pre-wrap"><strong>Requested change:</strong> {request.description}</p>
      {!closed && request.status === 'pending' && (request.approvals.some(a => a.userId === user?.id) ? <p className="text-xs">Waiting for the other party.</p> : <div className="flex gap-2"><button disabled={busy} onClick={() => void decide(request, 'approve')} className="rounded-lg bg-forest px-3 py-2 text-xs text-cream">Approve</button><button disabled={busy} onClick={() => void decide(request, 'decline')} className="rounded-lg border border-coral/40 px-3 py-2 text-xs text-coralInk">Decline</button></div>)}
    </article>)}
  </section>;
}
