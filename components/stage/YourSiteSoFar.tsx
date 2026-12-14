'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { Check, CheckCircle2, CircleDashed, Download, Lightbulb } from 'lucide-react';
import { AnimatedButtonLabel } from '@/components/AnimatedButtonLabel';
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

function MorphViewIcon({ isList }: { isList: boolean }) {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0" fill="currentColor" aria-hidden="true">
      <rect x="1.5" y={isList ? 2.5 : 2} width={isList ? 13 : 5.5} height={isList ? 2.4 : 5} rx="1" className="site-view-icon__block" />
      <rect x={isList ? 1.5 : 9} y={isList ? 6.8 : 2} width={isList ? 13 : 5.5} height={isList ? 2.4 : 5} rx="1" className="site-view-icon__block" />
      <rect x="1.5" y={isList ? 11.1 : 9} width={isList ? 13 : 5.5} height={isList ? 2.4 : 5} rx="1" className="site-view-icon__block" />
      <rect
        x="9"
        y="9"
        width={isList ? 0 : 5.5}
        height={isList ? 0 : 5}
        rx="1"
        className={`site-view-icon__block ${isList ? 'opacity-0' : 'opacity-100'}`}
      />
    </svg>
  );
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
  const [savedPicture, setSavedPicture] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const captureRef = useRef<HTMLDivElement>(null);
  const savedResetTimeoutRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (savedResetTimeoutRef.current !== null) {
      window.clearTimeout(savedResetTimeoutRef.current);
    }
  }, []);

  if (!analysis || !spec) return null;

  async function downloadPng() {
    if (!captureRef.current || isDownloading) return;
    setIsDownloading(true);
    setSavedPicture(false);
    try {
      const image = await toPng(captureRef.current, { cacheBust: true, pixelRatio: 2, backgroundColor: '#ffffff' });
      const anchor = document.createElement('a');
      anchor.download = 'rhea-site-status.png';
      anchor.href = image;
      anchor.click();
      setSavedPicture(true);
      if (savedResetTimeoutRef.current !== null) {
        window.clearTimeout(savedResetTimeoutRef.current);
      }
      savedResetTimeoutRef.current = window.setTimeout(() => setSavedPicture(false), 1700);
      setAnnouncement('Your site so far picture downloaded.');
    } catch {
      setAnnouncement('The picture could not be downloaded.');
    } finally {
      setIsDownloading(false);
    }
  }

  return (
    <section className="your-site-so-far mt-6 border border-neutral-300 bg-neutral-50 p-4" aria-label="Your site so far">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#14352A]">Your site so far</h2>
          <p className="mt-1 text-xs text-neutral-700">A status-only planning view, not a site mockup.</p>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          <button
            type="button"
            aria-pressed={checkWithoutColour}
            onClick={() => setCheckWithoutColour((value) => !value)}
            className={`site-colour-toggle inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs text-[#153022] transition-all duration-300 focus-visible:outline-2 focus-visible:outline-[#14352A] ${
              checkWithoutColour
                ? 'border-[#2D6A4F]/45 bg-gradient-to-r from-[#E6F2EC] via-[#FDF3DE] to-[#E6F2EC] shadow-xs ring-1 ring-[#D99B26]/35'
                : 'border-neutral-400 bg-white hover:bg-[#F5F1E6]'
            }`}
          >
            <span className="inline-flex h-3 w-8 shrink-0 items-center justify-between" aria-hidden="true">
              <span className={`site-colour-swatch h-2 w-2 rounded-full bg-[#1A5D3F] ${checkWithoutColour ? 'animate-swatch-pop' : 'scale-0 opacity-0'}`} />
              <span className={`site-colour-swatch h-2 w-2 rounded-full bg-[#D99B26] ${checkWithoutColour ? 'animate-swatch-pop' : 'scale-0 opacity-0'}`} style={{ animationDelay: checkWithoutColour ? '60ms' : undefined }} />
              <span className={`site-colour-swatch h-2 w-2 rounded-full bg-[#7F8781] ${checkWithoutColour ? 'animate-swatch-pop' : 'scale-0 opacity-0'}`} style={{ animationDelay: checkWithoutColour ? '120ms' : undefined }} />
            </span>
            <AnimatedButtonLabel
              idleText="Check without colour"
              activeText="Check with colour"
              isActive={checkWithoutColour}
            />
          </button>
          <button
            type="button"
            aria-pressed={listView}
            onClick={() => setListView((value) => !value)}
            className="inline-flex items-center gap-2 rounded-lg border border-neutral-400 bg-white px-3 py-2 text-xs text-neutral-950 transition-colors hover:bg-[#F5F1E6] focus-visible:outline-2 focus-visible:outline-[#14352A]"
          >
            <MorphViewIcon isList={listView} />
            <AnimatedButtonLabel idleText="List view" activeText="Grid view" isActive={listView} />
          </button>
          <button
            type="button"
            onClick={() => void downloadPng()}
            disabled={isDownloading}
            className="inline-flex items-center gap-2 border border-[#14352A] bg-[#14352A] px-3 py-2 text-xs text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14352A] disabled:cursor-wait"
          >
            <span className="relative flex h-4 w-4 shrink-0 items-center justify-center">
              {savedPicture ? (
                <Check className="animate-tick-pop h-4 w-4 text-[#8FD3A8]" aria-hidden="true" />
              ) : (
                <Download className="h-4 w-4" aria-hidden="true" />
              )}
            </span>
            <AnimatedButtonLabel idleText="Download picture" activeText="Saved!" isActive={savedPicture} />
          </button>
        </div>
      </div>
      <p className="sr-only" aria-live="polite">{announcement}</p>
      <div ref={captureRef} className={`site-status-colour transition-all duration-300 ${checkWithoutColour ? 'grayscale' : ''}`}>
        {listView ? (
          <ul className="flex flex-col gap-2" aria-label="Site status list">
            {blocks.map((block, index) => {
              const status = statusFor(block.state);
              const Icon = status.Icon;
              return (
                <li key={block.id} style={{ animationDelay: `${index * 35}ms` }} className="animate-view-reveal">
                  {readOnly || !onOpenTopic ? (
                    <div className={`site-status-card flex w-full items-center justify-between gap-3 border px-3 py-2 text-left text-xs text-neutral-950 transition-all duration-300 ${status.style}`}>
                      <span>{block.label}</span>
                      <span className="inline-flex items-center gap-1.5"><Icon className="h-4 w-4" aria-hidden="true" />{status.label}</span>
                    </div>
                  ) : (
                    <button type="button" onClick={() => onOpenTopic(block.topicIds[0] ?? '')} className={`site-status-card flex w-full items-center justify-between gap-3 border px-3 py-2 text-left text-xs text-neutral-950 transition-all duration-300 focus-visible:outline-2 focus-visible:outline-[#14352A] ${status.style}`}>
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
            {blocks.map((block, index) => {
              const status = statusFor(block.state);
              const Icon = status.Icon;
              return (
                <div key={block.id} style={{ animationDelay: `${index * 35}ms` }} className={`site-status-card animate-view-reveal flex min-h-16 flex-col justify-center gap-1 border px-2 py-2 text-center text-xs text-neutral-950 transition-all duration-300 ${status.style}`}>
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
