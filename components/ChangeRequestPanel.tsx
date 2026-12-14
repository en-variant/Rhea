'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { impactForChange, requestBecomesAgreed } from '@/lib/changeRequests';
import type { ChangeRequest } from '@/lib/schemas';
import { useRheaStore } from '@/lib/store';

export function ChangeRequestPanel() {
  const user = useRheaStore((s) => s.user);
  const projectType = useRheaStore((s) => s.projectType);
  const analysis = useRheaStore((s) => s.analysis);
  const requests = useRheaStore((s) => s.changeRequests);
  const addChangeRequest = useRheaStore((s) => s.addChangeRequest);
  const updateChangeRequest = useRheaStore((s) => s.updateChangeRequest);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [topicId, setTopicId] = useState('');

  // Signed-in clients use the server-backed fifth workflow step instead.
  // Keep offline recorded agreements for legacy guest briefs only.
  if (user?.role === 'client' && !user.guest) return null;

  function addRequest() {
    if (!title.trim()) return;
    const id = crypto.randomUUID();
    const selectedTopic = topicId || undefined;
    addChangeRequest({
      id,
      title: title.trim(),
      description: description.trim() || 'No description provided.',
      topicId: selectedTopic,
      impact: impactForChange(projectType, selectedTopic),
      status: 'proposed',
      at: new Date().toISOString(),
    });
    setTitle('');
    setDescription('');
    setTopicId('');
  }

  function recordSide(request: ChangeRequest, side: 'client' | 'freelancer', name: string) {
    if (!name.trim()) return;
    const patch = side === 'client'
      ? { clientAgreed: { name: name.trim(), at: new Date().toISOString() } }
      : { freelancerAgreed: { name: name.trim(), at: new Date().toISOString() } };
    updateChangeRequest(request.id, requestBecomesAgreed({ ...request, ...patch }));
  }

  return (
    <section className="paper-card rounded-2xl border border-forest/15 p-5" aria-labelledby="change-heading">
      <h2 id="change-heading" className="font-display text-xl font-semibold text-forestDeep">Change requests</h2>
      <p className="mt-1 text-xs text-forestDeep/70">Extra requests stay visible; they are never silently added to the original brief.</p>

      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <label className="text-xs text-forestDeep">Title
          <input spellCheck={false} data-gramm="false" data-enable-grammarly="false" value={title} onChange={(event) => setTitle(event.target.value)} className="mt-1 w-full rounded-lg border border-forest/20 bg-cream px-3 py-2 text-sm" />
        </label>
        <label className="text-xs text-forestDeep">Maps to topic
          <select value={topicId} onChange={(event) => setTopicId(event.target.value)} className="mt-1 w-full rounded-lg border border-forest/20 bg-cream px-3 py-2 text-sm">
            <option value="">No matching topic</option>
            {analysis?.items.map((item) => <option key={item.topicId} value={item.topicId}>{item.topic}</option>)}
          </select>
        </label>
        <label className="text-xs text-forestDeep sm:col-span-2">Description
          <textarea spellCheck={false} data-gramm="false" data-enable-grammarly="false" value={description} onChange={(event) => setDescription(event.target.value)} rows={2} className="mt-1 w-full rounded-lg border border-forest/20 bg-cream px-3 py-2 text-sm" />
        </label>
      </div>
      <button type="button" onClick={addRequest} disabled={!title.trim()} className="mt-3 inline-flex items-center gap-2 rounded-lg bg-forest px-3 py-2 text-xs font-medium text-cream disabled:opacity-45">
        <Plus className="h-3.5 w-3.5" /> Add change request
      </button>

      <div className="mt-5 space-y-3">
        {requests.map((request) => (
          <article key={request.id} className="rounded-xl border border-forest/15 bg-cream p-3">
            <div className="flex flex-wrap justify-between gap-2">
              <h3 className="text-sm font-semibold text-forestDeep">{request.title}</h3>
              <span className="font-mono text-[10px] uppercase text-forestDeep/65">{request.status}</span>
            </div>
            <p className="mt-1 text-xs text-forestDeep/75">{request.description}</p>
            <p className="mt-2 text-xs"><strong>Impact:</strong> {request.impact}</p>
            {request.status !== 'declined' && (
              <RecordedAgreement request={request} recordSide={recordSide} />
            )}
          </article>
        ))}
      </div>
    </section>
  );
}

function RecordedAgreement({ request, recordSide }: { request: ChangeRequest; recordSide: (request: ChangeRequest, side: 'client' | 'freelancer', name: string) => void }) {
  const [clientName, setClientName] = useState(request.clientAgreed?.name ?? '');
  const [freelancerName, setFreelancerName] = useState(request.freelancerAgreed?.name ?? '');

  return (
    <div className="mt-3 border-t border-forest/10 pt-3">
      <p className="mb-2 text-[11px] font-mono text-forestDeep/65">Recorded agreement (no accounts)</p>
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="rounded-lg border border-forest/20 p-2">
          <label className="mb-1 block text-[10px]" htmlFor={`client-${request.id}`}>Client typed name</label>
          <input id={`client-${request.id}`} spellCheck={false} data-gramm="false" data-enable-grammarly="false" value={clientName} onChange={(event) => setClientName(event.target.value)} className="mb-2 block w-full rounded bg-cream px-2 py-1 text-xs" />
          <button type="button" onClick={() => recordSide(request, 'client', clientName)} className="rounded bg-forest px-2 py-1 text-xs text-cream">Record client</button>
        </div>
        <div className="rounded-lg border border-forest/20 p-2">
          <label className="mb-1 block text-[10px]" htmlFor={`freelancer-${request.id}`}>Freelancer typed name</label>
          <input id={`freelancer-${request.id}`} spellCheck={false} data-gramm="false" data-enable-grammarly="false" value={freelancerName} onChange={(event) => setFreelancerName(event.target.value)} className="mb-2 block w-full rounded bg-cream px-2 py-1 text-xs" />
          <button type="button" onClick={() => recordSide(request, 'freelancer', freelancerName)} className="rounded bg-forest px-2 py-1 text-xs text-cream">Record freelancer</button>
        </div>
      </div>
    </div>
  );
}
