'use client';

import { useState } from 'react';
import type { Answer } from '@/lib/schemas';
import { runDesignChecks } from '@/lib/studio/checks';
import { useDesignStore } from '@/lib/studio/store';

export function DebugPanel({ answers }: { answers: Answer[] }) {
  const [open, setOpen] = useState(false);
  const doc = useDesignStore((s) => s.doc);
  const step = useDesignStore((s) => s.ui.step);
  const selectedBlockId = useDesignStore((s) => s.selectedBlockId);
  const actionLog = useDesignStore((s) => s.ui.actionLog);
  const historyLen = useDesignStore((s) => s.history.length);

  if (!doc) return null;

  const activePage =
    doc.pages.find((p) => p.id === doc.activePageId) ?? doc.pages[0];
  const selectedBlock = activePage?.blocks.find(
    (b) => b.id === selectedBlockId,
  );
  const sizeKb = (
    new TextEncoder().encode(JSON.stringify(doc)).length / 1024
  ).toFixed(1);
  const report = runDesignChecks(doc, answers);
  const issueCount =
    report.contrastProblems.length +
    report.smallText.length +
    report.unfilledSockets.length +
    report.mismatches.length +
    report.textLimitsReached.length;

  const copyReport = async () => {
    const lines = [
      `UA: ${navigator.userAgent}`,
      `Viewport: ${window.innerWidth}x${window.innerHeight}`,
      `Seed hash: ${doc.seed.hash}`,
      `Step: ${step} | Size: ${sizeKb} KB | History: ${historyLen} | Issues: ${issueCount}`,
      `Last actions: ${actionLog.map((a) => `${a.at} ${a.label}`).join('; ')}`,
    ];
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(lines.join('\n'));
    }
  };

  return (
    <div className="fixed bottom-3 left-3 z-50 rounded-xl border border-forest/30 bg-cream p-2 text-[11px] font-mono text-forestDeep shadow-lg">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="font-semibold underline cursor-pointer"
        >
          {open ? 'Hide debug' : 'Debug'}
        </button>
        <button
          type="button"
          onClick={copyReport}
          className="rounded border border-forest/20 px-1.5 py-0.5 cursor-pointer"
        >
          Copy report
        </button>
      </div>
      {open ? (
        <div className="mt-2 max-w-xs space-y-1">
          <p>Step: {step}</p>
          <p>
            Selected: {selectedBlock?.id ?? 'none'} ({selectedBlock?.type ?? '-'})
          </p>
          <p>
            Size: {sizeKb} KB | History: {historyLen} | Issues: {issueCount}
          </p>
          <div>
            <p className="font-semibold">Recent actions:</p>
            {actionLog.map((a, i) => (
              <p key={i} className="truncate">
                {a.label}
              </p>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
