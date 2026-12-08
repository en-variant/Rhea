'use client';

import { useMemo, useRef, useState, type MouseEvent } from 'react';
import { DownloadFeedbackIcon } from '@/components/anim/DownloadFeedbackIcon';
import { toPng } from 'html-to-image';
import { Monitor, Smartphone, Tablet } from 'lucide-react';
import type { Analysis, Answer, Item } from '@/lib/schemas';
import { deriveSpec, type CanvasBlock } from '@/lib/preview/deriveSpec';
import { useRheaStore } from '@/lib/store';
import { BlockView } from './BlockView';
import { DeviceFrame, type DeviceType } from './DeviceFrame';
import { SlideOverEditor } from './SlideOverEditor';

interface SiteCanvasProps {
  analysis?: Analysis;
  answers?: Answer[];
  briefEdits?: Record<string, string>;
  readOnly?: boolean;
}

export function SiteCanvas({ analysis: analysisProp, answers: answersProp, briefEdits, readOnly = false }: SiteCanvasProps) {
  const storeAnalysis = useRheaStore((state) => state.analysis);
  const storeAnswers = useRheaStore((state) => state.answers);
  const previewOption = useRheaStore((state) => state.previewOption);
  const activeTopicId = useRheaStore((state) => state.activeTopicId);
  const setActiveTopicId = useRheaStore((state) => state.setActiveTopicId);
  const setHoveredItemId = useRheaStore((state) => state.setHoveredItemId);

  const analysis = analysisProp ?? storeAnalysis;
  const answers = useMemo(() => {
    const source = answersProp ?? storeAnswers;
    if (!briefEdits) return source;
    return source.map((answer) => {
      const edit = briefEdits[answer.topicId]?.trim();
      return edit && edit.toLowerCase() !== 'to be confirmed' ? { ...answer, value: edit } : answer;
    });
  }, [answersProp, storeAnswers, briefEdits]);

  const spec = useMemo(
    () => analysis ? deriveSpec(analysis, answers, previewOption) : null,
    [analysis, answers, previewOption]
  );
  const blocks = useMemo(() => spec?.pages.flatMap((page) => page.blocks) ?? [], [spec]);

  const [device, setDevice] = useState<DeviceType>('desktop');
  const [listView, setListView] = useState(false);
  const [checkWithoutColour, setCheckWithoutColour] = useState(false);
  const [tooltip, setTooltip] = useState<{ item: Item | null; x: number; y: number } | null>(null);
  const [pulseTopicId, setPulseTopicId] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const [downloadSequence, setDownloadSequence] = useState(0);
  const frameRef = useRef<HTMLDivElement>(null);

  if (!analysis || !spec) return null;

  function findItem(block: CanvasBlock): Item | null {
    for (const topicId of block.topicIds) {
      const item = analysis?.items.find((candidate) => candidate.topicId === topicId);
      if (item) return item;
    }
    return null;
  }

  function handleHover(block: CanvasBlock | null) {
    if (!block) {
      setHoveredItemId(null);
      setTooltip(null);
      return;
    }
    const item = findItem(block);
    if (item) setHoveredItemId(item.id);
  }

  function handleBlockHover(block: CanvasBlock, event?: MouseEvent) {
    const item = findItem(block);
    if (item) {
      setHoveredItemId(item.id);
      setTooltip({ item, x: event?.clientX ?? 0, y: event?.clientY ?? 0 });
    }
  }

  function handleMouseMove(event: MouseEvent) {
    setTooltip((current) => current ? { ...current, x: event.clientX, y: event.clientY } : current);
  }

  function handleActivate(block: CanvasBlock) {
    if (readOnly) return;
    setActiveTopicId(block.topicIds[0] ?? null);
  }

  function handlePulse(topicId: string) {
    setPulseTopicId(topicId);
    window.setTimeout(() => setPulseTopicId((current) => current === topicId ? null : current), 600);
  }

  async function downloadPng() {
    if (!frameRef.current) return;
    try {
      const dataUrl = await toPng(frameRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: '#ffffff',
      });
      const anchor = document.createElement('a');
      anchor.download = 'rhea-layout-reference.png';
      anchor.href = dataUrl;
      anchor.click();
      setDownloadSequence((sequence) => sequence + 1);
      setAnnouncement('Layout reference picture downloaded');
    } catch {
      setAnnouncement('The layout picture could not be downloaded');
    }
  }

  const summary = blocks.map((block) => {
    const status = block.state === 'confirmed'
      ? 'Confirmed'
      : block.state === 'suggested'
        ? 'Suggested, not yet confirmed'
        : block.state === 'previewing'
          ? 'Previewing'
          : 'To be confirmed';
    return `${block.label}: ${status}`;
  }).join('. ');

  const panelOpen = Boolean(activeTopicId && !readOnly);
  const activeTopic = activeTopicId;

  return (
    <section
      className={`canvas-root mt-6 border border-neutral-300 bg-neutral-50 p-3 sm:p-4 ${panelOpen ? 'canvas-with-panel' : ''}`}
      aria-label="Site canvas"
    >
      <p className="sr-only">{summary}</p>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2" aria-label="Canvas controls">
        <div className="flex items-center gap-1">
          {([['desktop', Monitor], ['tablet', Tablet], ['mobile', Smartphone]] as const).map(([name, Icon]) => (
            <button
              key={name}
              type="button"
              aria-label={`Switch to ${name}`}
              aria-pressed={device === name}
              onClick={() => setDevice(name)}
              className={`inline-flex h-9 w-9 items-center justify-center border ${device === name ? 'border-neutral-950 bg-neutral-950 text-white' : 'border-neutral-300 bg-white text-neutral-950'} focus-visible:outline-2 focus-visible:outline-neutral-950`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            aria-pressed={checkWithoutColour}
            onClick={() => setCheckWithoutColour((value) => !value)}
            className="border border-neutral-400 bg-white px-3 py-2 text-xs text-neutral-950"
          >
            Check without colour
          </button>
          <button
            type="button"
            aria-pressed={listView}
            onClick={() => setListView((value) => !value)}
            className="border border-neutral-400 bg-white px-3 py-2 text-xs text-neutral-950"
          >
            {listView ? 'Canvas view' : 'List view'}
          </button>
          <button
            type="button"
            onClick={() => void downloadPng()}
            className="inline-flex items-center gap-2 border border-neutral-950 bg-neutral-950 px-3 py-2 text-xs text-white"
          >
            <DownloadFeedbackIcon sequence={downloadSequence} />
            Download picture
          </button>
        </div>
      </div>

      <p className="mb-3 font-mono text-[11px] text-neutral-600">Colours show status only, not the site&apos;s design.</p>
      <div className="sr-only" aria-live="polite">{announcement}</div>

      {listView ? (
        <ul className="grid gap-2 sm:grid-cols-2" aria-label="Canvas block list">
          {blocks.map((block) => (
            <li key={block.id}>
              <button
                type="button"
                onClick={() => handleActivate(block)}
                className="flex w-full items-center justify-between gap-3 border border-neutral-300 bg-white px-3 py-2 text-left text-xs text-neutral-950"
              >
                <span>{block.label}</span>
                <span className="font-mono text-[10px]">{block.state === 'confirmed' ? 'Confirmed' : block.state === 'suggested' ? 'Suggested, not yet confirmed' : block.state === 'previewing' ? 'Previewing' : 'To be confirmed'}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <DeviceFrame ref={frameRef} device={device}>
          <div
            className={`canvas-page-column w-full p-3 sm:p-4 ${checkWithoutColour ? 'grayscale' : ''}`}
            onMouseMove={handleMouseMove}
          >
            {blocks.map((block) => (
              <div key={block.id} className="mb-3 w-full last:mb-0">
                <BlockView
                  block={block}
                  active={Boolean(activeTopic && block.topicIds.includes(activeTopic))}
                  pulsing={Boolean(pulseTopicId && block.topicIds.includes(pulseTopicId))}
                  onActivate={handleActivate}
                  onHover={(hovered) => hovered ? handleBlockHover(hovered) : handleHover(null)}
                  onMouseMove={handleMouseMove}
                />
              </div>
            ))}

            {spec.notes.length > 0 && (
              <aside className="mt-4 flex w-full flex-wrap gap-2 border-t border-neutral-300 pt-3" aria-label="Notes tray">
                {spec.notes.map((note, index) => (
                  <span key={`${note}-${index}`} className="border border-neutral-400 bg-neutral-100 px-2 py-1 text-xs text-neutral-950">{note}</span>
                ))}
              </aside>
            )}
          </div>
        </DeviceFrame>
      )}

      {tooltip?.item && (
        <div
          role="tooltip"
          className="pointer-events-none fixed z-[80] max-w-64 border border-neutral-500 bg-white px-3 py-2 text-xs text-neutral-950 shadow-lg"
          style={{ left: tooltip.x + 14, top: tooltip.y + 14 }}
        >
          {tooltip.item.topic}. {tooltip.item.quote ? `Your words: "${tooltip.item.quote.text}".` : 'Not mentioned yet.'}{' '}{tooltip.item.label === 'confirmed' ? 'Confirmed.' : 'Click to decide.'}
        </div>
      )}

      {panelOpen && (
        <SlideOverEditor
          onAnnounce={setAnnouncement}
          onPulse={handlePulse}
        />
      )}
    </section>
  );
}
