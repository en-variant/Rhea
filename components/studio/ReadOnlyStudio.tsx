'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Copy, Download, Laptop, Smartphone, Tablet } from 'lucide-react';
import { Button } from '@/components/ui/AuthPrimitives';
import type { Answer } from '@/lib/schemas';
import { tokensToCssVars } from '@/lib/studio/cssVars';
import {
  generateDesignJson,
  generateDesignSummaryMd,
  generateTokensCss,
} from '@/lib/studio/export';
import { STUDIO_FONT_VARIABLES_CLASS } from '@/lib/studio/fontsLoader';
import type { DesignDoc } from '@/lib/studio/schema';
import { BlockRenderer } from './blocks/BlockRenderer';
import { DeviceFrame, type DeviceMode } from './DeviceFrame';
import { applyTokensToElement } from './useCanvasTokens';
import './canvas.css';

interface ReadOnlyStudioProps {
  doc: DesignDoc;
  answers: Answer[];
}

function triggerDownload(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function ReadOnlyStudio({ doc, answers }: ReadOnlyStudioProps) {
  const [activePageId, setActivePageId] = useState(doc.activePageId);
  const [device, setDevice] = useState<DeviceMode>('desktop');
  const [copied, setCopied] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (rootRef.current) {
      applyTokensToElement(rootRef.current, doc.tokens, doc.colorSystem);
    }
  }, [doc.tokens, doc.colorSystem, activePageId]);

  const activePage = useMemo(
    () => doc.pages.find((p) => p.id === activePageId) ?? doc.pages[0],
    [doc.pages, activePageId],
  );
  const pageNames = useMemo(() => doc.pages.map((p) => p.name), [doc.pages]);
  const activePageName = activePage?.name ?? '';
  const blockContext = useMemo(
    () => ({
      pageNames,
      activePageName,
      preview: true,
      onNavigatePage: (name: string) => {
        const target = doc.pages.find((p) => p.name === name);
        if (target) setActivePageId(target.id);
      },
    }),
    [pageNames, activePageName, doc.pages],
  );

  const tokenEntries = useMemo(
    () => Object.entries(tokensToCssVars(doc.tokens)),
    [doc.tokens],
  );

  return (
    <section
      aria-label="Read-only Studio"
      className={`${STUDIO_FONT_VARIABLES_CLASS} mt-6 rounded-3xl border border-forest/20 bg-cream p-4 text-forestDeep print:hidden`}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-forest/15 pb-3">
        <nav aria-label="Shared pages" className="flex flex-wrap items-center gap-1">
          {doc.pages.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setActivePageId(p.id)}
              className={`min-h-10 border-b-2 px-3 text-xs font-semibold cursor-pointer ${
                p.id === activePage.id
                  ? 'border-forest text-forestDeep'
                  : 'border-transparent text-forestDeep/70'
              }`}
            >
              {p.name}
            </button>
          ))}
        </nav>

        <div
          role="group"
          aria-label="Device width"
          className="flex items-center rounded-xl border border-forest/20 bg-creamSoft/60 p-0.5"
        >
          {(
            [
              { id: 'desktop', label: 'Desktop', Icon: Laptop },
              { id: 'tablet', label: 'Tablet', Icon: Tablet },
              { id: 'mobile', label: 'Mobile', Icon: Smartphone },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              aria-pressed={device === id}
              onClick={() => setDevice(id)}
              className={`inline-flex min-h-9 items-center gap-1 rounded-lg px-2.5 text-xs font-medium cursor-pointer ${
                device === id ? 'bg-forest text-cream' : 'text-forestDeep'
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="overflow-x-hidden rounded-2xl border border-forest/15 bg-creamSoft/30 p-3">
          <DeviceFrame device={device}>
            <div
              ref={rootRef}
              role="region"
              aria-label={`Page preview: ${activePage.name}`}
              data-edit="false"
              className="studio-canvas"
            >
              {activePage.blocks.map((block) => (
                <BlockRenderer
                  key={block.id}
                  block={block}
                  context={blockContext}
                />
              ))}
            </div>
          </DeviceFrame>
        </div>

        <aside
          aria-label="Design tokens"
          className="rounded-2xl border border-forest/15 bg-white p-4 text-xs"
        >
          <div className="flex items-center justify-between gap-2 pb-2">
            <h3 className="font-display text-base font-semibold">
              Design tokens
            </h3>
            <Button
              variant="secondary"
              className="min-h-9! px-2.5! py-1! text-xs!"
              onClick={async () => {
                if (navigator.clipboard?.writeText) {
                  await navigator.clipboard.writeText(
                    generateTokensCss(doc.tokens),
                  );
                }
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
            >
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              {copied ? 'Copied' : 'Copy'}
            </Button>
          </div>

          <div className="max-h-64 space-y-1 overflow-y-auto border-y border-forest/10 py-2 font-mono text-[11px]">
            {tokenEntries.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-2">
                <span className="text-forestDeep/75">{k}</span>
                <span className="truncate text-right">{v}</span>
              </div>
            ))}
          </div>

          <div className="mt-3 space-y-1.5">
            <Button
              variant="secondary"
              className="min-h-10! w-full justify-start px-3! py-1.5! text-xs!"
              onClick={() =>
                triggerDownload(
                  'design.json',
                  generateDesignJson(doc),
                  'application/json',
                )
              }
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download design.json
            </Button>
            <Button
              variant="secondary"
              className="min-h-10! w-full justify-start px-3! py-1.5! text-xs!"
              onClick={() =>
                triggerDownload(
                  'tokens.css',
                  generateTokensCss(doc.tokens),
                  'text/css',
                )
              }
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download tokens.css
            </Button>
            <Button
              variant="secondary"
              className="min-h-10! w-full justify-start px-3! py-1.5! text-xs!"
              onClick={() =>
                triggerDownload(
                  'design-summary.md',
                  generateDesignSummaryMd(doc, answers),
                  'text/markdown',
                )
              }
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download design-summary.md
            </Button>
          </div>
        </aside>
      </div>
    </section>
  );
}
