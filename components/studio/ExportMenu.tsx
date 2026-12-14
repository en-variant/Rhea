'use client';

import { useRef, useState } from 'react';
import { Download, Image as ImageIcon } from 'lucide-react';
import { useLoading } from '@/components/LoadingProvider';
import { RheaIllusionLoader } from '@/components/RheaIllusionLoader';
import { Button } from '@/components/ui/AuthPrimitives';
import type { Answer } from '@/lib/schemas';
import {
  generateDesignJson,
  generateDesignSummaryMd,
  generateTokensCss,
} from '@/lib/studio/export';
import type { DesignDoc } from '@/lib/studio/schema';
import { useDismissOnOutside } from './useDismissOnOutside';
import { KineticActionButton } from './KineticAction';

interface ExportMenuProps {
  doc: DesignDoc;
  answers: Answer[];
  onAnnounce: (msg: string) => void;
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

export function ExportMenu({ doc, answers, onAnnounce }: ExportMenuProps) {
  const { withLoader } = useLoading();
  const [open, setOpen] = useState(false);
  const [pictureLoading, setPictureLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useDismissOnOutside(menuRef, open, () => setOpen(false));

  const handleDownloadPicture = async () => {
    const target = document.querySelector<HTMLElement>('[data-testid="canvas-root"]');
    if (!target) {
      setError('Canvas is not ready.');
      return;
    }

    setPictureLoading(true);
    setError(null);

    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    try {
      const timeoutPromise = new Promise<never>((_, reject) => {
        timeoutId = setTimeout(() => {
          reject(new Error('Picture export timed out. Try again.'));
        }, 3000);
      });

      const exportPromise = (async () => {
        const { toPng } = await import('html-to-image');
        return toPng(target);
      })();

      const dataUrl = await withLoader(
        () => Promise.race([exportPromise, timeoutPromise]),
        ['Preparing picture export', 'Rendering your design', 'Finishing the image'],
        500,
        'inline',
      );
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = 'studio-page.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
      onAnnounce('Picture downloaded.');
      setOpen(false);
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : 'Could not export picture.',
      );
    } finally {
      if (timeoutId !== null) clearTimeout(timeoutId);
      setPictureLoading(false);
    }
  };

  return (
    <div ref={menuRef} className="relative">
      <Button
        variant="secondary"
        aria-expanded={open}
        className="min-h-11! px-2.5! py-1.5! text-xs! whitespace-nowrap"
        onClick={() => {
          setError(null);
          setOpen((v) => !v);
        }}
      >
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
        Export
      </Button>

      {open ? (
        <>
          <div
            aria-hidden="true"
            className="fixed inset-0 z-30"
            onClick={(e) => {
              e.stopPropagation();
              setOpen(false);
            }}
          />
          <div
            role="menu"
            aria-label="Export options"
            className="absolute right-0 top-12 z-40 w-60 rounded-2xl border border-forest/20 bg-cream p-2 shadow-lg space-y-1"
          >
          <button
            type="button"
            role="menuitem"
            className="flex w-full min-h-10 items-center gap-2 rounded-lg px-3 text-left text-xs font-medium hover:bg-creamSoft cursor-pointer"
            onClick={() => {
              triggerDownload(
                'design.json',
                generateDesignJson(doc),
                'application/json',
              );
              onAnnounce('Downloaded design.json.');
              setOpen(false);
            }}
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download design.json
          </button>

          <button
            type="button"
            role="menuitem"
            className="flex w-full min-h-10 items-center gap-2 rounded-lg px-3 text-left text-xs font-medium hover:bg-creamSoft cursor-pointer"
            onClick={() => {
              triggerDownload(
                'tokens.css',
                generateTokensCss(doc.tokens),
                'text/css',
              );
              onAnnounce('Downloaded tokens.css.');
              setOpen(false);
            }}
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download tokens.css
          </button>

          <button
            type="button"
            role="menuitem"
            className="flex w-full min-h-10 items-center gap-2 rounded-lg px-3 text-left text-xs font-medium hover:bg-creamSoft cursor-pointer"
            onClick={() => {
              triggerDownload(
                'design-summary.md',
                generateDesignSummaryMd(doc, answers),
                'text/markdown',
              );
              onAnnounce('Downloaded design-summary.md.');
              setOpen(false);
            }}
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download design-summary.md
          </button>

          <KineticActionButton
            kind="copy"
            label="Copy CSS variables"
            feedbackLabel="Copied!"
            variant="ghost"
            type="button"
            role="menuitem"
            className="flex w-full min-h-10 items-center gap-2 rounded-lg px-3 text-left text-xs font-medium hover:bg-creamSoft cursor-pointer"
            actionDelayMs={450}
            onClick={async () => {
              const css = generateTokensCss(doc.tokens);
              if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(css);
              }
              onAnnounce('Copied CSS variables.');
              setOpen(false);
            }}
          />

          <button
            type="button"
            role="menuitem"
            disabled={pictureLoading}
            className="flex w-full min-h-10 items-center gap-2 rounded-lg px-3 text-left text-xs font-medium hover:bg-creamSoft disabled:opacity-50 cursor-pointer"
            onClick={handleDownloadPicture}
          >
            <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
            {pictureLoading ? 'Exporting picture...' : 'Download picture'}
          </button>

          {pictureLoading && (
            <RheaIllusionLoader
              variant="inline"
              compact
              label="Preparing your picture…"
              className="my-2 min-h-28 p-3"
            />
          )}

          {error ? (
            <p role="alert" className="px-3 py-1 text-[11px] text-[#B8432F]">
              {error}
            </p>
          ) : null}
        </div>
        </>
      ) : null}
    </div>
  );
}
