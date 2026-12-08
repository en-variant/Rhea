'use client';

import { useMemo, useRef, useState } from 'react';
import { DownloadFeedbackIcon } from '@/components/anim/DownloadFeedbackIcon';
import { toPng } from 'html-to-image';
import { CheckCircle2, CircleDashed, Lightbulb } from 'lucide-react';
import type { Analysis, Answer } from '@/lib/schemas';
import { deriveSpec } from '@/lib/preview/deriveSpec';
import { useRheaStore } from '@/lib/store';

interface YourSiteSoFarProps {
  analysis?: Analysis;
  answers?: Answer[];
  readOnly?: boolean;
  onOpenTopic?: (topicId: string) => void;
}

function statusFor(state: string) {
  if (state === 'confirmed') return { label: 'Confirmed', Icon: CheckCircle2, style: 'border-[#1F4D3A] bg-[#E8F0E9]' };
  if (state === 'suggested') return { label: 'Suggested, not yet confirmed', Icon: Lightbulb, style: 'border-[#D9A441] bg-[#FFF8E7]' };
  if (state === 'previewing') return { label: 'Previewing', Icon: Lightbulb, style: 'border-[#1F4D3A] bg-white' };
  return { label: 'To be confirmed', Icon: CircleDashed, style: 'border-dashed border-neutral-500 bg-white' };
}

export function YourSiteSoFar({ analysis: analysisProp, answers: answersProp, readOnly = false, onOpenTopic }: YourSiteSoFarProps) {
  const storeAnalysis = useRheaStore((state) => state.analysis);
  const storeAnswers = useRheaStore((state) => state.answers);
  const analysis = analysisProp ?? storeAnalysis;
  const answers = answersProp ?? storeAnswers;
  const spec = useMemo(() => analysis ? deriveSpec(analysis, answers) : null, [analysis, answers]);
  const blocks = useMemo(() => spec?.pages.flatMap((page) => page.blocks) ?? [], [spec]);
  const [listView, setListView] = useState(false);
  const [checkWithoutColour, setCheckWithoutColour] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const [downloadSequence, setDownloadSequence] = useState(0);
  const captureRef = useRef<HTMLDivElement>(null);

  if (!analysis || !spec) return null;

  async function downloadPng() {
    if (!captureRef.current) return;
    try {
      const image = await toPng(captureRef.current, { cacheBust: true, pixelRatio: 2, backgroundColor: '#ffffff' });
      const anchor = document.createElement('a');
      anchor.download = 'rhea-site-status.png';
      anchor.href = image;
      anchor.click();
      setDownloadSequence((sequence) => sequence + 1);
      setAnnouncement('Your site so far picture downloaded.');
    } catch {
      setAnnouncement('The picture could not be downloaded.');
    }
  }

  return (
    <section className="mt-6 border border-neutral-300 bg-neutral-50 p-4" aria-label="Your site so far">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#14352A]">Your site so far</h2>
          <p className="mt-1 text-xs text-neutral-700">A status-only planning view, not a site mockup.</p>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          <button type="button" aria-pressed={checkWithoutColour} onClick={() => setCheckWithoutColour((value) => !value)} className="border border-neutral-400 bg-white px-3 py-2 text-xs text-neutral-950 focus-visible:outline-2 focus-visible:outline-[#14352A]">Check without colour</button>
          <button type="button" aria-pressed={listView} onClick={() => setListView((value) => !value)} className="border border-neutral-400 bg-white px-3 py-2 text-xs text-neutral-950 focus-visible:outline-2 focus-visible:outline-[#14352A]">{listView ? 'Thumbnail view' : 'List view'}</button>
          <button type="button" onClick={() => void downloadPng()} className="inline-flex items-center gap-2 border border-[#14352A] bg-[#14352A] px-3 py-2 text-xs text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14352A]">
            <DownloadFeedbackIcon sequence={downloadSequence} /> Download picture
          </button>
        </div>
      </div>
      <p className="sr-only" aria-live="polite">{announcement}</p>
      <div ref={captureRef} className={checkWithoutColour ? 'grayscale' : ''}>
        {listView ? (
          <ul className="grid gap-2 sm:grid-cols-2" aria-label="Site status list">
            {blocks.map((block) => {
              const status = statusFor(block.state);
              const Icon = status.Icon;
              return (
                <li key={block.id}>
                  {readOnly || !onOpenTopic ? (
                    <div className={`flex w-full items-center justify-between gap-3 border px-3 py-2 text-left text-xs text-neutral-950 ${status.style}`}>
                      <span>{block.label}</span>
                      <span className="inline-flex items-center gap-1.5"><Icon className="h-4 w-4" aria-hidden="true" />{status.label}</span>
                    </div>
                  ) : (
                    <button type="button" onClick={() => onOpenTopic(block.topicIds[0] ?? '')} className={`flex w-full items-center justify-between gap-3 border px-3 py-2 text-left text-xs text-neutral-950 focus-visible:outline-2 focus-visible:outline-[#14352A] ${status.style}`}>
                      <span>{block.label}</span>
                      <span className="inline-flex items-center gap-1.5"><Icon className="h-4 w-4" aria-hidden="true" />{status.label}</span>
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="mx-auto grid min-h-44 max-w-3xl grid-cols-2 gap-2 border border-neutral-300 bg-white p-3 sm:grid-cols-3" aria-label="Site status thumbnail">
            {blocks.map((block) => {
              const status = statusFor(block.state);
              const Icon = status.Icon;
              return (
                <div key={block.id} className={`flex min-h-16 flex-col justify-center gap-1 border px-2 py-2 text-center text-xs text-neutral-950 ${status.style}`}>
                  <span className="font-medium">{block.label}</span>
                  <span className="inline-flex items-center justify-center gap-1"><Icon className="h-4 w-4" aria-hidden="true" />{status.label}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
