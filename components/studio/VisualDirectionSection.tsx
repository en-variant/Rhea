'use client';

import { designScopeWarnings } from '@/lib/studio/scope-warnings';
import type { Answer } from '@/lib/schemas';
import { BLOCK_CATALOG_MAP } from '@/lib/studio/blocks';
import { compareDesignToAnswers } from '@/lib/studio/compare';
import { deriveGradientCss, deriveTypeScale } from '@/lib/studio/derive';
import { FONT_MAP } from '@/lib/studio/fonts';
import { buildUnsplashImageUrl } from '@/lib/studio/photos';
import type { DesignDoc } from '@/lib/studio/schema';

interface VisualDirectionSectionProps {
  doc: DesignDoc;
  answers: Answer[];
  requestText?: string;
  briefEdits?: Record<string,string>;
}

const TOUCHED_LABELS: Record<keyof DesignDoc['touched'], string> = {
  colors: 'Colours',
  gradient: 'Gradient',
  typography: 'Typography',
  shape: 'Shape and spacing',
  buttons: 'Buttons',
  inputs: 'Forms',
  layout: 'Layout',
};

export function VisualDirectionSection({
  doc,
  answers, requestText, briefEdits,
}: VisualDirectionSectionProps) {
  const warnings = requestText === undefined ? [] : designScopeWarnings(doc, requestText, answers, briefEdits);
  const { tokens } = doc;
  const scale = deriveTypeScale(tokens.typography);
  const headingLabel = FONT_MAP[tokens.typography.headingFont].label;
  const bodyLabel = FONT_MAP[tokens.typography.bodyFont].label;

  const untouched = (
    Object.keys(doc.touched) as Array<keyof DesignDoc['touched']>
  )
    .filter((k) => !doc.touched[k])
    .map((k) => TOUCHED_LABELS[k]);

  const ignored = new Set(doc.ignoredMismatches);
  const diffs = compareDesignToAnswers(doc, answers).filter(
    (m) => !ignored.has(`${m.topicId}:${m.kind}`),
  );

  const colorEntries = Object.entries(tokens.colors) as Array<
    [keyof typeof tokens.colors, string]
  >;

  return (
    <section
      aria-label="Visual direction (designed by the client)"
      className="visual-direction-section paper-card mt-6 rounded-3xl border border-forest/20 p-6 break-inside-avoid"
    >
      <h2 className="font-display text-xl font-semibold text-forestDeep">
        Visual direction (designed by the client)
      </h2>
      <p className="mt-1 text-xs text-forestDeep/75">
        Design reference made by the client. Your freelancer builds the final site.
      </p>

      {warnings.length > 0 && <div className="mt-3 rounded-lg bg-gold/15 border border-gold/40 p-3 text-sm">
        <p className="font-semibold">Prototype differences — not agreed scope</p>
        <ul className="mt-1 list-disc pl-5">{warnings.map(warning => <li key={warning}>{warning}</li>)}</ul>
      </div>}
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <h3 className="font-mono text-[11px] uppercase text-forestDeep/70">
            Colours
          </h3>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {colorEntries.map(([role, hex]) => (
              <div
                key={role}
                className="flex items-center gap-2 rounded-lg border border-forest/15 bg-cream px-2 py-1.5 text-xs"
              >
                <span
                  className="h-4 w-4 shrink-0 rounded border border-forest/20"
                  style={{ backgroundColor: hex }}
                />
                <span className="capitalize">{role}</span>
                <span className="ml-auto font-mono text-[11px]">{hex}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          {tokens.gradient.enabled ? (
            <div>
              <h3 className="font-mono text-[11px] uppercase text-forestDeep/70">
                Gradient
              </h3>
              <div className="mt-1.5 flex items-center gap-2 rounded-lg border border-forest/15 bg-cream p-2 text-xs">
                <span
                  className="h-6 w-12 shrink-0 rounded border border-forest/20"
                  style={{ backgroundImage: deriveGradientCss(tokens.gradient) }}
                />
                <span className="font-mono text-[11px] break-all">
                  {deriveGradientCss(tokens.gradient)}
                </span>
              </div>
            </div>
          ) : null}

          <div>
            <h3 className="font-mono text-[11px] uppercase text-forestDeep/70">
              Fonts &amp; sizes
            </h3>
            <p className="mt-1 text-xs text-forestDeep">
              Heading: {headingLabel} ({tokens.typography.headingWeight},{' '}
              {tokens.typography.headingTracking}) | Body: {bodyLabel} (line{' '}
              {tokens.typography.lineHeight})
            </p>
            <p className="mt-0.5 font-mono text-[11px] text-forestDeep/80">
              H1 {scale.h1}px · H2 {scale.h2}px · H3 {scale.h3}px · H4 {scale.h4}px · Body {scale.body}px · Small {scale.small}px
            </p>
          </div>

          <div>
            <h3 className="font-mono text-[11px] uppercase text-forestDeep/70">
              Shape, buttons &amp; forms
            </h3>
            <p className="mt-1 text-xs text-forestDeep">
              Radius {tokens.shape.radius}px, border {tokens.shape.borderWidth}px, shadow {tokens.shape.shadow}, density {tokens.shape.density}. Buttons: {tokens.buttons.style} {tokens.buttons.size} ({tokens.buttons.hover}). Forms: {tokens.inputs.style} {tokens.inputs.size}.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-4 border-t border-forest/10 pt-3">
        <h3 className="font-mono text-[11px] uppercase text-forestDeep/70">
          Pages
        </h3>
        <ul className="mt-1.5 space-y-1 text-xs text-forestDeep">
          {doc.pages.map((p) => (
            <li key={p.id}>
              <strong>{p.name}:</strong>{' '}
              {p.blocks
                .map((b) => BLOCK_CATALOG_MAP[b.type]?.label ?? b.type)
                .join(', ')}
            </li>
          ))}
        </ul>
      </div>

      {doc.includeReferencePhotos !== false && doc.photos && doc.photos.length > 0 ? (
        <div className="mt-4 border-t border-forest/10 pt-3">
          <h3 className="font-mono text-[11px] uppercase text-forestDeep/70">
            Reference photos
          </h3>
          <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {doc.photos.map((photo) => (
              <figure
                key={`${photo.slotId}-${photo.id}`}
                className="overflow-hidden rounded-xl border border-forest/15 bg-white"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={buildUnsplashImageUrl(photo.rawUrl, 500)}
                  alt={photo.alt || 'Reference photo'}
                  loading="lazy"
                  className="aspect-[4/3] w-full object-cover"
                />
                <figcaption className="px-2.5 py-1.5 text-[11px] text-forestDeep/75">
                  Photo by {photo.credit.name || 'Unsplash'}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      ) : null}

      <div className="mt-3 space-y-1 border-t border-forest/10 pt-3 text-xs text-forestDeep/85">
        <p>
          <strong>Starting points the client did not change:</strong>{' '}
          {untouched.length > 0 ? untouched.join(', ') : 'none'}
        </p>
        <p>
          <strong>Differs from your answers:</strong>{' '}
          {diffs.length > 0
            ? diffs
                .map((d) => `${d.topicId} (expected ${d.expected}, got ${d.actual})`)
                .join('; ')
            : 'none'}
        </p>
      </div>
    </section>
  );
}
