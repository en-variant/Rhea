'use client';

import { useState } from 'react';
import type { Answer } from '@/lib/schemas';
import { runDesignChecks } from '@/lib/studio/checks';
import { useDesignStore } from '@/lib/studio/store';

function DebugPanelOpenBody({ answers }: { answers: Answer[] }) {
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

  const renderCounts =
    typeof document !== 'undefined'
      ? Array.from(document.querySelectorAll('[data-render-count]')).map(
          (el) =>
            `${el.tagName.toLowerCase()}:${el.getAttribute('data-render-count')}`,
        )
      : [];

  const copyReport = async () => {
    const lines = [
      `User-Agent: ${navigator.userAgent}`,
      `Viewport: ${window.innerWidth}x${window.innerHeight}`,
      `Document hash: ${doc.seed.hash}`,
      `Step: ${step} | Size: ${sizeKb} KB | History: ${historyLen} | Issues: ${issueCount}`,
      `Selected: ${selectedBlock?.id ?? 'none'} (${selectedBlock?.type ?? '-'})`,
      `Render counts: ${renderCounts.join(', ') || 'none'}`,
      `Last actions:\n${actionLog.map((a) => `- ${a.at} ${a.label}`).join('\n') || '- none'}`,
    ];
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(lines.join('\n'));
    }
  };

  return (
    <div className="mt-2 max-w-xs space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span>Step: {step}</span>
        <button
          type="button"
          onClick={copyReport}
          className="rounded border border-forest/25 bg-white px-2 py-0.5 font-semibold cursor-pointer"
        >
          Copy report
        </button>
      </div>
      <p>
        Selected: {selectedBlock?.id ?? 'none'} ({selectedBlock?.type ?? '-'})
      </p>
      <p>
        Size: {sizeKb} KB | History: {historyLen} | Issues: {issueCount}
      </p>
      {renderCounts.length > 0 ? (
        <p className="truncate">Renders: {renderCounts.join(', ')}</p>
      ) : null}
      <div>
        <p className="font-semibold">Last {actionLog.length} actions:</p>
        {actionLog.map((a, i) => (
          <p key={i} className="truncate">
            {a.at.slice(11, 19)} {a.label}
          </p>
        ))}
      </div>
    </div>
  );
}

/**
 * Collapsible debug panel (?debug=1). Does zero store/check work when closed
 * and never re-renders the canvas.
 */
export function DebugPanel({ answers }: { answers: Answer[] }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="fixed bottom-3 left-3 z-50 rounded-xl border border-forest/30 bg-cream p-2 text-[11px] font-mono text-forestDeep shadow-lg">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="font-semibold underline cursor-pointer"
      >
        {open ? 'Hide debug' : 'Debug'}
      </button>
      {open ? <DebugPanelOpenBody answers={answers} /> : null}
    </div>
  );
}
