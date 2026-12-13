'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { analyze, briefToMarkdown, buildBrief, hasDraftEstimates } from '@/lib/engine';
import { decodeShareState, type EncodableShareState } from '@/lib/share';
import type { Brief } from '@/lib/schemas';
import { YourSiteSoFar } from '@/components/stage/YourSiteSoFar';
import { ReadOnlyStudio } from '@/components/studio/ReadOnlyStudio';
import { VisualDirectionSection } from '@/components/studio/VisualDirectionSection';

export default function SharedBriefPage() {
  const [initial, setInitial] = useState<{ state: EncodableShareState | null; error: string | null }>({
    state: null,
    error: null,
  });

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(window.location.hash.replace(/^#/, ''));
      const encoded = params.get('d');
      if (!encoded) {
        setInitial({ state: null, error: 'This brief link is missing its data.' });
        return;
      }

      try {
        setInitial({ state: decodeShareState(encoded), error: null });
      } catch (cause) {
        setInitial({
          state: null,
          error: cause instanceof Error ? cause.message : 'This share link is invalid.',
        });
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  const state = initial.state;
  const error = initial.error;

  const analysis = useMemo(() => state ? analyze(state.text, state.projectType) : null, [state]);
  const brief = useMemo<Brief | null>(() => {
    if (!state || !analysis) return null;
    const base = buildBrief(analysis, state.answers);
    const aiSections = state.aiAnswers.map((answer) => ({
      topicId: answer.topicId, topic: answer.snapshot.topic, value: answer.snapshot.optionTitle,
      source: 'answer' as const, origin: 'ai' as const, receiptQuote: answer.snapshot.quote,
    }));
    return { ...base, sections: [...base.sections, ...aiSections] };
  }, [analysis, state]);
  const includesDraftEstimates = Boolean(state && hasDraftEstimates(state.projectType, state.answers));

  if (error) {
    return (
      <main className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="paper-card rounded-2xl border border-coral/40 p-8">
          <p className="font-hand text-2xl text-coralText">This receipt could not be opened.</p>
          <h1 className="mt-2 font-display text-2xl font-semibold text-forestDeep">{error}</h1>
          <Link href="/choose" className="mt-5 inline-block rounded-xl bg-forest px-4 py-2 text-sm text-cream">Start a new brief</Link>
        </div>
      </main>
    );
  }

  if (!brief) {
    return <main className="p-8 text-center font-mono text-xs text-forestDeep/70">Opening shared receipt…</main>;
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 print:px-0 print:py-0">
      <header className="mb-6 flex items-start justify-between gap-4 print:hidden">
        <div>
          <p className="font-hand text-xl text-coralText">Shared Rhea brief</p>
          <h1 className="font-display text-3xl font-semibold text-forestDeep">Read-only project record</h1>
        </div>
        <button type="button" onClick={() => window.print()} className="rounded-xl bg-forest px-4 py-2 text-sm text-cream">Print / Save PDF</button>
      </header>

      <article className="paper-card rounded-2xl border border-forest/15 p-6">
        {brief.sections.map((section) => {
          return (
          <div key={section.topicId}>
          {section.origin === 'ai' && (section === brief.sections.find((entry) => entry.origin === 'ai')) && <h2 className="mt-5 border-t border-forest/15 pt-4 font-display text-xl font-semibold text-forestDeep">About your business</h2>}
          <section key={section.topicId} className="border-b border-forest/10 py-4 last:border-b-0 break-inside-avoid">
            <h2 className="font-display text-lg font-semibold text-forestDeep">{section.topic}</h2>
            {section.origin === 'ai' && <p className="mt-1 text-xs text-forestDeep/70">From an AI-suggested question</p>}
            {section.value ? (
              <>
                <p className="mt-1 text-sm">{state?.briefEdits[section.topicId] || section.value}</p>
                {section.quote && <p className="mt-1 font-mono text-xs text-forestDeep/65">Receipt: “{section.quote.text}”</p>}
                {section.receiptQuote && <p className="mt-1 font-mono text-xs text-forestDeep/65">Because you wrote: “{section.receiptQuote}”</p>}
              </>
            ) : (
              <p className="mt-1 rounded-lg border border-coral/35 bg-coral/10 px-3 py-2 text-sm font-medium">To be confirmed</p>
            )}
          </section>
          </div>
          );
        })}

        {state?.decisionLog.length ? (
          <section className="mt-4 border-t border-forest/15 pt-4 break-inside-avoid">
            <h2 className="font-display text-lg font-semibold text-forestDeep">Decision history</h2>
            <ol className="mt-2 space-y-1 text-sm">
              {state.decisionLog.map((entry, index) => (
                <li key={entry.topicId + entry.at + index}>{entry.topicId}: {entry.from} to {entry.to} ({entry.source})</li>
              ))}
            </ol>
          </section>
        ) : null}

        {state?.changeRequests.some((request) => request.status === 'agreed') && (
          <section className="mt-4 border-t border-forest/15 pt-4 break-inside-avoid">
            <h2 className="font-display text-lg font-semibold text-forestDeep">Changes since agreement</h2>
            {state.changeRequests.filter((request) => request.status === 'agreed').map((request) => (
              <div key={request.id} className="mt-2 text-sm">
                <strong>{request.title}</strong>: {request.description}
              </div>
            ))}
          </section>
        )}
      </article>

      {includesDraftEstimates && (
        <p className="mt-4 text-xs text-forestDeep/70">Some estimates are drafts.</p>
      )}

      {analysis && state && <YourSiteSoFar analysis={analysis} answers={state.answers} readOnly />}
      {state?.v === 4 && state.design ? (
        <>
          <VisualDirectionSection doc={state.design} answers={state.answers} requestText={state.text} briefEdits={state.briefEdits} />
          <ReadOnlyStudio doc={state.design} answers={state.answers} />
        </>
      ) : null}

      <p className="mt-4 text-xs text-forestDeep/60 print:hidden">This link contains the request text. Do not share it publicly.</p>
      <textarea className="sr-only" readOnly spellCheck={false} data-gramm="false" data-enable-grammarly="false" value={briefToMarkdown(brief, { hasDraftEstimates: includesDraftEstimates })} aria-label="Markdown brief" />
    </main>
  );
}
