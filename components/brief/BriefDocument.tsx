'use client';

import { useState } from 'react';
import { SnapshotScopeChanges } from '@/components/brief/ApprovedScopeChanges';
import Link from 'next/link';
import { ArrowLeft, Printer } from 'lucide-react';
import { Button } from '@/components/ui/AuthPrimitives';
import type { BriefSnapshotRecord } from '@/lib/snapshots/schema';
import { buildUnsplashImageUrl, type StudioPhotoRef } from '@/lib/studio/photos';

interface BriefDocumentProps {
  snapshot: BriefSnapshotRecord;
  backHref?: string;
}

export function BriefDocument({
  snapshot,
  backHref = '/workspace',
}: BriefDocumentProps) {
  const [printHint, setPrintHint] = useState(false);
  const [unavailablePhotoSlots, setUnavailablePhotoSlots] = useState<Set<string>>(
    () => new Set(),
  );

  const { state, summary } = snapshot;
  const quotedItems = state.analysisItems
    .filter((i) => i.quote && typeof i.quote.start === 'number')
    .sort((a, b) => (a.quote?.start ?? 0) - (b.quote?.start ?? 0));

  const design = state.design as
    | {
        look?: string;
        tokens?: {
          colors?: { primary?: string; bg?: string; accent?: string };
          typography?: { headingFont?: string; bodyFont?: string };
        };
        pages?: Array<{ name?: string; blocks?: Array<{ type?: string; planLevel?: string }> }>;
        photos?: StudioPhotoRef[];
        includeReferencePhotos?: boolean;
      }
    | null
    | undefined;

  const photos = Array.isArray(design?.photos) ? design.photos : [];
  const includePhotos = design?.includeReferencePhotos !== false;
  const pages = Array.isArray(design?.pages) ? design.pages : [];
  const confirmedAnswers = state.answers.filter((a) => a.status === 'confirmed');
  const openItems = state.analysisItems.filter(
    (i) => i.label === 'unclear' || i.label === 'missing',
  );

  // Build receipt-annotated request text
  const segments: Array<{ text: string; receiptNum?: number }> = [];
  let cursor = 0;
  quotedItems.forEach((item, idx) => {
    const q = item.quote;
    if (!q || q.start < cursor || q.end > state.text.length) return;
    if (q.start > cursor) {
      segments.push({ text: state.text.slice(cursor, q.start) });
    }
    segments.push({
      text: state.text.slice(q.start, q.end),
      receiptNum: idx + 1,
    });
    cursor = q.end;
  });
  if (cursor < state.text.length) {
    segments.push({ text: state.text.slice(cursor) });
  }

  return (
    <div className="min-h-dvh bg-cream text-forestDeep">
      <style>{`
        @media print {
          @page { size: A4; margin: 16mm; }
          .print-hidden { display: none !important; }
          .print-section { break-inside: avoid; page-break-inside: avoid; }
          .print-cover { break-after: page; page-break-after: always; }
          .print-footer {
            position: fixed;
            bottom: 0;
            left: 0;
            right: 0;
            font-size: 9pt;
            border-top: 1px solid #d4d0c5;
            padding-top: 4pt;
          }
        }
      `}</style>

      {/* Web toolbar (hidden on print) */}
      <div className="print-hidden sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-forest/15 bg-cream px-6 py-3">
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-forestDeep hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          {printHint ? (
            <span className="text-xs font-medium text-[#B8432F]">
              Choose Save as PDF.
            </span>
          ) : null}
          <Button
            variant="primary"
            className="min-h-10! px-4! py-1.5! text-xs!"
            onClick={() => {
              setPrintHint(true);
              window.print();
            }}
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            Download PDF
          </Button>
        </div>
      </div>

      <main className="mx-auto max-w-3xl px-6 py-8 space-y-8 print:max-w-none print:p-0">
        {/* Cover */}
        <header className="print-cover rounded-2xl border border-forest/15 bg-white p-8 space-y-4 print:border-0 print:p-0">
          <p className="font-mono text-xs uppercase tracking-widest text-[#B8432F]">
            Rhea Project Brief — v{snapshot.version}
          </p>
          <h1 className="font-display text-3xl font-semibold text-forestDeep">
            {snapshot.title}
          </h1>
          <div className="grid gap-3 pt-2 text-xs text-forestDeep/80 sm:grid-cols-3">
            <div>
              <span className="block font-mono uppercase text-[10px]">Type</span>
              <span className="font-semibold text-forestDeep capitalize">
                {state.projectType}
              </span>
            </div>
            <div>
              <span className="block font-mono uppercase text-[10px]">Created</span>
              <span className="font-semibold text-forestDeep">
                {new Date(snapshot.createdAt).toLocaleDateString()}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap gap-4 border-t border-forest/10 pt-4 text-xs">
            <span>Confirmed: {summary.confirmedCount}</span>
            <span>Unclear: {summary.unclearCount}</span>
            <span>Missing: {summary.missingCount}</span>
            <span>Pages: {summary.pagesCount}</span>
            <span>Sections: {summary.sectionsCount}</span>
          </div>
        </header>

        {/* Section 1: Original request with receipt underlines */}
        <section className="print-section rounded-2xl border border-forest/15 bg-white p-6 space-y-2">
          <h2 className="font-display text-lg font-semibold">
            1. Client request &amp; receipts
          </h2>
          <p className="text-sm leading-relaxed text-forestDeep">
            {segments.map((seg, idx) =>
              seg.receiptNum ? (
                <span key={idx} className="underline decoration-[#B8432F] underline-offset-4">
                  {seg.text}
                  <sup className="ml-0.5 font-mono text-[10px] font-bold text-[#B8432F]">
                    [{seg.receiptNum}]
                  </sup>
                </span>
              ) : (
                <span key={idx}>{seg.text}</span>
              ),
            )}
          </p>
        </section>

        {/* Section 2: Confirmed answers */}
        <section className="print-section rounded-2xl border border-forest/15 bg-white p-6 space-y-2">
          <h2 className="font-display text-lg font-semibold">
            2. Confirmed decisions ({confirmedAnswers.length})
          </h2>
          {confirmedAnswers.length === 0 ? (
            <p className="text-xs text-forestDeep/75">
              No extra checklist answers confirmed yet.
            </p>
          ) : (
            <ul className="space-y-1.5 text-xs">
              {confirmedAnswers.map((ans, idx) => (
                <li key={idx} className="border-b border-forest/10 pb-1">
                  <span className="font-mono text-forestDeep/70 mr-2">
                    {String(ans.topicId ?? 'item')}:
                  </span>
                  <span className="font-medium text-forestDeep">
                    {String(ans.value ?? ans.choice ?? '')}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Section 3: Open questions */}
        <section className="print-section rounded-2xl border border-forest/15 bg-white p-6 space-y-2">
          <h2 className="font-display text-lg font-semibold">
            3. Open or missing details ({openItems.length})
          </h2>
          {openItems.length === 0 ? (
            <p className="text-xs text-forestDeep/75">All checked items are clear.</p>
          ) : (
            <ul className="list-disc pl-5 text-xs space-y-1">
              {openItems.map((item, idx) => (
                <li key={idx}>
                  <span className="font-medium">{item.topicId}</span> ({item.label})
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Section 4: Edited brief notes */}
        <section className="print-section rounded-2xl border border-forest/15 bg-white p-6 space-y-2">
          <h2 className="font-display text-lg font-semibold">
            4. Brief sections
          </h2>
          {Object.keys(state.editedBriefValues).length === 0 ? (
            <p className="text-xs text-forestDeep/75">
              Built directly from confirmed request and answers.
            </p>
          ) : (
            <dl className="space-y-2 text-xs">
              {Object.entries(state.editedBriefValues).map(([k, v]) => (
                <div key={k}>
                  <dt className="font-mono text-[11px] text-forestDeep/70">{k}</dt>
                  <dd className="text-forestDeep">{v}</dd>
                </div>
              ))}
            </dl>
          )}
        </section>

        {/* Section 5: Site pages & sections */}
        <section className="print-section rounded-2xl border border-forest/15 bg-white p-6 space-y-2">
          <h2 className="font-display text-lg font-semibold">
            5. Pages &amp; structure ({pages.length})
          </h2>
          {pages.length === 0 ? (
            <p className="text-xs text-forestDeep/75">
              No visual layout sketched yet.
            </p>
          ) : (
            <ul className="space-y-1.5 text-xs">
              {pages.map((p, idx) => (
                <li key={idx}>
                  <span className="font-semibold">{p.name ?? `Page ${idx + 1}`}:</span>{' '}
                  {(p.blocks ?? []).map((b) => b.type ?? 'section').join(', ')}
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Section 6: Visual direction & tokens */}
        <section className="print-section rounded-2xl border border-forest/15 bg-white p-6 space-y-2">
          <h2 className="font-display text-lg font-semibold">
            6. Visual direction &amp; design tokens
          </h2>
          {design?.tokens ? (
            <div className="grid gap-2 text-xs sm:grid-cols-2">
              <div>
                <span className="font-mono text-[11px] text-forestDeep/70">Colours: </span>
                <span>
                  {design.tokens.colors?.primary ?? '-'} /{' '}
                  {design.tokens.colors?.bg ?? '-'} /{' '}
                  {design.tokens.colors?.accent ?? '-'}
                </span>
              </div>
              <div>
                <span className="font-mono text-[11px] text-forestDeep/70">Fonts: </span>
                <span>
                  {design.tokens.typography?.headingFont ?? '-'} +{' '}
                  {design.tokens.typography?.bodyFont ?? '-'}
                </span>
              </div>
            </div>
          ) : (
            <p className="text-xs text-forestDeep/75">No custom tokens recorded.</p>
          )}
        </section>

        {/* Section 7: Reference photos & credits */}
        <section className="print-section rounded-2xl border border-forest/15 bg-white p-6 space-y-3">
          <h2 className="font-display text-lg font-semibold">
            7. Reference photos &amp; credits
          </h2>
          {photos.length === 0 ? (
            <p className="text-xs text-forestDeep/75">
              Placeholder boxes used (no stock photos attached).
            </p>
          ) : (
            <>
              <p className="text-xs text-forestDeep/80">
                Reference photos only. Your freelancer will use your own photos.
              </p>
              {includePhotos ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  {photos.map((p) => {
                    const url = buildUnsplashImageUrl(p.rawUrl, 600);
                    return (
                      <div
                        key={p.slotId}
                        className="rounded-xl border border-forest/15 p-2 text-xs space-y-1"
                      >
                        {url ? (
                          unavailablePhotoSlots.has(p.slotId) ? (
                            <div
                              role="status"
                              className="flex h-28 items-center justify-center rounded bg-creamSoft px-3 text-center text-xs text-forestDeep/75"
                            >
                              This reference photo could not be loaded.
                            </div>
                          ) : (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={url}
                              alt={p.alt || 'Reference photo'}
                              onError={() =>
                                setUnavailablePhotoSlots((current) => {
                                  const next = new Set(current);
                                  next.add(p.slotId);
                                  return next;
                                })
                              }
                              className="h-28 w-full rounded object-cover"
                            />
                          )
                        ) : (
                          <div
                            role="status"
                            className="flex h-28 items-center justify-center rounded bg-creamSoft px-3 text-center text-xs text-forestDeep/75"
                          >
                            This reference photo has no usable image link.
                          </div>
                        )}
                        <p className="text-[11px] text-forestDeep/80">
                          Photo by {p.credit.name} on Unsplash
                        </p>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-forestDeep/75">
                  Reference photos were not included in this brief.
                </p>
              )}
            </>
          )}
        </section>

        <footer className="print-footer flex items-center justify-between text-[11px] text-forestDeep/70 pt-4 border-t border-forest/15">
          <span>Rhea Project Brief</span>
          <span>Version {snapshot.version}</span>
        </footer>
        <SnapshotScopeChanges snapshotId={snapshot.id} />
      </main>
    </div>
  );
}
