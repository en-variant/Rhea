'use client';

import { useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronUp,
  Gauge,
  Puzzle,
  Type,
} from 'lucide-react';
import { Button } from '@/components/ui/AuthPrimitives';
import type { Answer } from '@/lib/schemas';
import { runDesignChecks, type DesignCheckReport } from '@/lib/studio/checks';
import type { DesignDoc } from '@/lib/studio/schema';
import type { DesignAccordionId } from './DesignTab';

interface IssuesStripProps {
  doc: DesignDoc;
  answers: Answer[];
  onJumpToDesign: (section: DesignAccordionId) => void;
  onJumpToBlock: (pageId: string, blockId: string) => void;
  onOpenQuestion: (topicId: string) => void;
  onIgnoreMismatch: (topicId: string, kind: string) => void;
}

const EMPTY_REPORT: DesignCheckReport = {
  contrastProblems: [],
  smallText: [],
  unfilledSockets: [],
  mismatches: [],
  textLimitsReached: [],
};

export function IssuesStrip({
  doc,
  answers,
  onJumpToDesign,
  onJumpToBlock,
  onOpenQuestion,
  onIgnoreMismatch,
}: IssuesStripProps) {
  const [report, setReport] = useState<DesignCheckReport>(EMPTY_REPORT);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    let idleId: number | null = null;
    const timer = setTimeout(() => {
      const run = () => {
        setReport(runDesignChecks(doc, answers));
      };
      if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
        idleId = window.requestIdleCallback(run);
      } else {
        run();
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      if (
        idleId !== null &&
        typeof window !== 'undefined' &&
        'cancelIdleCallback' in window
      ) {
        window.cancelIdleCallback(idleId);
      }
    };
  }, [doc, answers]);

  const totalIssues =
    report.contrastProblems.length +
    report.smallText.length +
    report.unfilledSockets.length +
    report.mismatches.length +
    report.textLimitsReached.length;

  return (
    <footer className="relative z-20 border-t border-forest/15 bg-cream text-xs text-forestDeep">
      {expanded ? (
        <div
          role="region"
          aria-label="Design issues"
          className="absolute inset-x-0 bottom-10 h-60 overflow-y-auto border-t border-forest/20 bg-cream p-3 shadow-lg"
        >
          <div className="mb-2 flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold">Issues</h3>
            <Button
              variant="ghost"
              className="min-h-9 px-2 py-1 text-xs"
              onClick={() => setExpanded(false)}
            >
              Close
            </Button>
          </div>

          {totalIssues === 0 ? (
            <p className="flex items-center gap-1.5 text-forest">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>No issues found.</span>
            </p>
          ) : (
            <div className="space-y-2">
              {report.contrastProblems.map((c, idx) => (
                <button
                  key={`c-${idx}`}
                  type="button"
                  onClick={() => onJumpToDesign('colors')}
                  className="flex w-full min-h-9 items-center justify-between rounded-lg border border-forest/15 bg-white px-3 py-1.5 text-left hover:bg-creamSoft cursor-pointer"
                >
                  <span className="flex items-center gap-1.5 text-[#B8432F]">
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                    Contrast problem: {c.pair} ({c.ratio.toFixed(1)})
                  </span>
                  <span className="font-mono text-[11px]">Colours</span>
                </button>
              ))}

              {report.smallText.map((s, idx) => (
                <button
                  key={`s-${idx}`}
                  type="button"
                  onClick={() => onJumpToDesign('typography')}
                  className="flex w-full min-h-9 items-center justify-between rounded-lg border border-forest/15 bg-white px-3 py-1.5 text-left hover:bg-creamSoft cursor-pointer"
                >
                  <span className="flex items-center gap-1.5 text-[#B8432F]">
                    <Type className="h-3.5 w-3.5" aria-hidden="true" />
                    Text too small: {s.token} ({s.size}px)
                  </span>
                  <span className="font-mono text-[11px]">Typography</span>
                </button>
              ))}

              {report.unfilledSockets.map((sock) => (
                <div
                  key={sock.id}
                  className="flex items-center justify-between rounded-lg border border-forest/15 bg-white px-3 py-1.5"
                >
                  <span className="flex items-center gap-1.5">
                    <Puzzle className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
                    Unfilled socket: {sock.label}
                  </span>
                </div>
              ))}

              {report.mismatches.map((m) => (
                <div
                  key={`${m.topicId}:${m.kind}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-forest/15 bg-white px-3 py-1.5"
                >
                  <span className="flex items-center gap-1.5 text-[#B8432F]">
                    <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    Differs from answers ({m.topicId}): expected {m.expected}, got {m.actual}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="secondary"
                      className="min-h-8 px-2 py-1 text-[11px]"
                      onClick={() => onOpenQuestion(m.topicId)}
                    >
                      Open question
                    </Button>
                    <Button
                      variant="ghost"
                      className="min-h-8 px-2 py-1 text-[11px]"
                      onClick={() => onIgnoreMismatch(m.topicId, m.kind)}
                    >
                      Ignore this
                    </Button>
                  </div>
                </div>
              ))}

              {report.textLimitsReached.map((tl, idx) => (
                <button
                  key={`tl-${idx}`}
                  type="button"
                  onClick={() => onJumpToBlock(tl.pageId, tl.blockId)}
                  className="flex w-full min-h-9 items-center justify-between rounded-lg border border-forest/15 bg-white px-3 py-1.5 text-left hover:bg-creamSoft cursor-pointer"
                >
                  <span className="flex items-center gap-1.5">
                    <Gauge className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
                    Text limit reached: {tl.prop} ({tl.length}/{tl.max})
                  </span>
                  <span className="font-mono text-[11px]">Block</span>
                </button>
              ))}
            </div>
          )}
        </div>
      ) : null}

      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded((v) => !v)}
        className="flex h-10 w-full items-center justify-between px-4 hover:bg-creamSoft/60 cursor-pointer"
      >
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1">
            <AlertTriangle className="h-3.5 w-3.5 text-[#B8432F]" aria-hidden="true" />
            Contrast problems: {report.contrastProblems.length}
          </span>
          <span className="inline-flex items-center gap-1">
            <Type className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
            Text too small: {report.smallText.length}
          </span>
          <span className="inline-flex items-center gap-1">
            <Puzzle className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
            Unfilled sockets: {report.unfilledSockets.length}
          </span>
          <span className="inline-flex items-center gap-1">
            <AlertCircle className="h-3.5 w-3.5 text-[#B8432F]" aria-hidden="true" />
            Differences from your answers: {report.mismatches.length}
          </span>
          <span className="inline-flex items-center gap-1">
            <Gauge className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
            Text limits reached: {report.textLimitsReached.length}
          </span>
        </div>
        <ChevronUp
          className={`h-4 w-4 transition-transform ${expanded ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>
    </footer>
  );
}
