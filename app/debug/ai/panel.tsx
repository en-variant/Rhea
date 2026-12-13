'use client';

import { useState } from 'react';
import type { ProjectType, Question } from '@/lib/schemas';
import { useRheaStore } from '@/lib/store';
import { getTopicsForProject } from '@/lib/engine';

interface DebugResponse {
  status: string;
  stageReason?: string;
  questions: Question[];
  dropped: unknown[];
  meta: unknown;
  debug?: unknown;
  error?: string;
}

export function AiDebugClient() {
  const projectType = useRheaStore((state) => state.projectType);
  const [text, setText] = useState('My bakery needs a way for customers to order celebration cakes online and choose pickup or delivery.');
  const [result, setResult] = useState<DebugResponse | null>(null);
  const [busy, setBusy] = useState(false);
  async function run() {
    setBusy(true);
    try {
      const response = await fetch('/api/ai/questions', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text, projectType: projectType as ProjectType, requestHash: `debug-${Date.now()}`,
          existingTopics: getTopicsForProject(projectType).map(({ id, topic, question }) => ({ id, topic, question })),
        }),
      });
      setResult(await response.json() as DebugResponse);
    } catch {
      setResult({ status: 'failed', questions: [], dropped: [], meta: null, error: 'Request failed.' });
    } finally { setBusy(false); }
  }
  return (
    <main className="mx-auto max-w-5xl space-y-4 p-6 text-forestDeep">
      <h1 className="font-display text-3xl font-semibold">AI question debug</h1>
      <label className="block space-y-2 text-sm font-medium">Client request
        <textarea value={text} onChange={(event) => setText(event.target.value)} maxLength={8000} rows={8} className="w-full rounded-xl border border-forest/25 bg-cream p-3" />
      </label>
      <button type="button" onClick={run} disabled={busy || !text.trim()} className="rounded-xl bg-forest px-4 py-2 text-cream disabled:opacity-50">{busy ? 'Checking…' : 'Generate and cross-check'}</button>
      {result && <div className="space-y-4">
        <p role="status">Status: {result.status}{result.stageReason ? ` (${result.stageReason})` : ''}{result.error ? ` — ${result.error}` : ''}</p>
        <section><h2 className="font-semibold">Questions</h2><pre className="overflow-auto whitespace-pre-wrap rounded-xl bg-white p-4 text-xs">{JSON.stringify(result.questions, null, 2)}</pre></section>
        <section><h2 className="font-semibold">Raw model output and validation</h2><pre className="overflow-auto whitespace-pre-wrap rounded-xl bg-white p-4 text-xs">{JSON.stringify(result.debug, null, 2)}</pre></section>
        <section><h2 className="font-semibold">Dropped reasons</h2><pre className="overflow-auto whitespace-pre-wrap rounded-xl bg-white p-4 text-xs">{JSON.stringify(result.dropped, null, 2)}</pre></section>
        <section><h2 className="font-semibold">Metadata</h2><pre className="overflow-auto whitespace-pre-wrap rounded-xl bg-white p-4 text-xs">{JSON.stringify(result.meta, null, 2)}</pre></section>
      </div>}
    </main>
  );
}
