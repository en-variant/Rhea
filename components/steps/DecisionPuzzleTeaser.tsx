'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Clock3, Puzzle, X } from 'lucide-react';

const pieces = [
  { d: 'M20 20 H160 V45 C183 32 183 68 160 55 V100 H103 C116 123 80 123 93 100 H20 Z', x: 90, y: 61, title: 'Scope', state: 'Confirmed', fill: '#214d3b', ink: '#fff8e9', offset: [-24, -14], delay: 0.10 },
  { d: 'M160 20 H300 V100 H247 C260 77 224 77 237 100 H160 V55 C183 68 183 32 160 45 Z', x: 233, y: 61, title: 'Deliverables', state: 'Confirmed', fill: '#35634c', ink: '#fff8e9', offset: [24, -14], delay: 0.25 },
  { d: 'M20 100 H93 C80 123 116 123 103 100 H160 V130 C183 117 183 153 160 140 V180 H20 Z', x: 90, y: 151, title: 'Timeline', state: 'Unclear', fill: '#e7c57e', ink: '#47351d', offset: [-18, 18], delay: 0.42 },
] as const;

const socket = 'M160 100 H237 C224 77 260 77 247 100 H300 V180 H160 V140 C183 153 183 117 160 130 Z';

export function DecisionPuzzleTeaser() {
  const titleId = useId();
  const descriptionId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [shown, setShown] = useState(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (shown && dialog.current && !dialog.current.open) dialog.current.showModal();
  }, [shown]);

  function open() {
    setShown(true);
  }

  function close() {
    dialog.current?.close();
    setShown(false);
    trigger.current?.focus();
  }

  return (
    <>
      <button ref={trigger} type="button" aria-haspopup="dialog" onClick={open}
        data-interactive-motion-surface=""
        className="inline-flex items-center gap-1.5 rounded-xl border border-forest/25 bg-cream px-2.5 py-2 text-xs font-medium text-forestDeep hover:border-forest/60 hover:bg-creamSoft transition-colors! duration-150! motion-reduce:transition-none! cursor-pointer">
        <Puzzle className="h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
        <span>Decision Puzzle Board</span>
        <span className="rounded-full bg-gold/20 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wide text-forestDeep">Soon</span>
      </button>
      <dialog ref={dialog} aria-labelledby={titleId} aria-describedby={descriptionId}
        onClose={() => { setShown(false); trigger.current?.focus(); }}
        onCancel={(event) => { event.preventDefault(); close(); }}
        onKeyDown={(event) => { if (event.key === 'Escape') event.stopPropagation(); }}
        onClick={(event) => { if (event.target === event.currentTarget) close(); }}
        className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-[600px] overflow-y-auto rounded-2xl border border-forest/20 bg-cream p-0 text-forestDeep shadow-2xl backdrop:bg-forestDeep/65">
        {shown && <motion.div initial={reduced ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.24 }}
          className="relative">
          <div className="flex items-center justify-between gap-3 border-b border-forest/15 px-4 py-2.5 sm:px-5">
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-forestDeep/75">
              <Puzzle className="h-4 w-4 text-forest" aria-hidden="true" />
              <span>Rhea / Feature preview</span>
            </div>
            <button type="button" onClick={close} aria-label="Close Decision Puzzle Board" data-interactive-motion-surface=""
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-forest/20 bg-cream hover:bg-creamSoft cursor-pointer">
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <div className="p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-forest px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-cream">Round 3</span>
              <span className="font-mono text-[10px] uppercase tracking-wider text-forestDeep/70">Coming soon · Named improvement 02</span>
            </div>
            <div className="grid items-center gap-4 sm:grid-cols-[1fr_1.12fr]">
              <div>
                <h2 id={titleId} className="font-display text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">Decision Puzzle Board</h2>
                <p className="mt-1.5 font-hand text-lg text-coralText">Every decision is a piece of the bigger picture.</p>
                <p id={descriptionId} className="mt-2 text-sm leading-relaxed text-forestDeep/80">See confirmed decisions fit together while unclear and missing requirements stay visible.</p>
              </div>
              <div className="mx-auto w-full max-w-[300px] rounded-xl border border-forest/20 bg-creamSoft p-2.5" style={{ backgroundImage: 'radial-gradient(#214d3b19 1px, transparent 1px)', backgroundSize: '14px 14px' }}>
                <div className="mb-1 flex items-center justify-between gap-2 font-mono text-[9px] uppercase tracking-wider text-forestDeep/75">
                  <span>Illustrative board</span><span>02 / 04 fitted</span>
                </div>
                <svg viewBox="0 0 320 211" className="block w-full" role="img" aria-label="An illustrative puzzle: scope and deliverables confirmed, timeline partially fitted and budget missing">
                  <rect x="20" y="20" width="280" height="160" rx="3" fill="#d9d0bb" opacity=".35" />
                  {pieces.map((piece) => <path key={piece.title} d={piece.d} fill="none" stroke="#8d9b87" strokeWidth="1" strokeDasharray="3 3" />)}
                  <path d={socket} fill="#f8f3e7" stroke="#839182" strokeWidth="1.4" strokeDasharray="4 4" />
                  <text x="235" y="143" textAnchor="middle" fontSize="12" fill="#536653" fontWeight="600">Budget</text>
                  <text x="235" y="158" textAnchor="middle" fontSize="9" fill="#536653">Missing</text>
                  {pieces.map((piece, index) => (
                    <motion.g key={piece.title} initial={reduced ? false : { x: piece.offset[0], y: piece.offset[1], opacity: 0 }}
                      animate={{ x: index === 2 ? -5 : 0, y: index === 2 ? 8 : 0, opacity: 1 }}
                      transition={{ duration: reduced ? 0 : 0.44, delay: reduced ? 0 : piece.delay, ease: [0.22, 1, 0.36, 1] }}>
                      <path d={piece.d} fill={piece.fill} stroke="#f7f1e3" strokeWidth="1.4" strokeLinejoin="round" />
                      <text x={piece.x} y={piece.y} fill={piece.ink} textAnchor="middle" fontSize="12" fontWeight="600">{piece.title}</text>
                      <text x={piece.x} y={piece.y + 15} fill={piece.ink} textAnchor="middle" fontSize="9">{piece.state}</text>
                    </motion.g>
                  ))}
                </svg>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-forest/15 pt-2 text-[10px] text-forestDeep/85">
                  <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-forest" /> Confirmed</span>
                  <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-gold" /> Unclear</span>
                  <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-sm border border-dashed border-forest/60" /> Missing</span>
                </div>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-2 rounded-lg border border-forest/15 bg-creamSoft/70 px-3 py-2">
              <Clock3 className="h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
              <p className="text-xs leading-relaxed text-forestDeep/85">A timestamped decision log keeps a receipt of every agreement.</p>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-forest/15 pt-3">
              <p className="max-w-[300px] text-xs leading-relaxed text-forestDeep/75">Concept preview only. Full board coming in Round 3; your answers are unchanged.</p>
              <button type="button" onClick={close} data-interactive-motion-surface=""
                className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-4 py-2.5 text-xs font-medium text-cream hover:bg-forestDeep cursor-pointer">
                Continue deciding <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </motion.div>}
      </dialog>
    </>
  );
}
