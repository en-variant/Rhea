'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, CheckCircle2, Clock3, Puzzle, RotateCcw, Sparkles, X } from 'lucide-react';

interface PuzzlePieceDef {
  id: 'scope' | 'deliverables' | 'timeline';
  d: string;
  x: number;
  y: number;
  title: string;
  state: string;
  fill: string;
  accent: string;
  ink: string;
  offset: readonly [number, number];
  rotate: number;
  delay: number;
  quote: string;
}

const pieces: readonly PuzzlePieceDef[] = [
  {
    id: 'scope',
    d: 'M20 20 H160 V45 C183 32 183 68 160 55 V100 H103 C116 123 80 123 93 100 H20 Z',
    x: 90,
    y: 61,
    title: 'Scope',
    state: 'Confirmed',
    fill: '#1F4D3A',
    accent: '#3F8F6A',
    ink: '#FFF8E9',
    offset: [-26, -16],
    rotate: -4,
    delay: 0.08,
    quote: '“5-page marketing website”',
  },
  {
    id: 'deliverables',
    d: 'M160 20 H300 V100 H247 C260 77 224 77 237 100 H160 V55 C183 68 183 32 160 45 Z',
    x: 233,
    y: 61,
    title: 'Deliverables',
    state: 'Confirmed',
    fill: '#2E624B',
    accent: '#4FA37C',
    ink: '#FFF8E9',
    offset: [26, -16],
    rotate: 4,
    delay: 0.2,
    quote: '“Contact form & mobile layout”',
  },
  {
    id: 'timeline',
    d: 'M20 100 H93 C80 123 116 123 103 100 H160 V130 C183 117 183 153 160 140 V180 H20 Z',
    x: 90,
    y: 151,
    title: 'Timeline',
    state: 'Unclear',
    fill: '#E7C57E',
    accent: '#D9A441',
    ink: '#47351D',
    offset: [-18, 18],
    rotate: -3,
    delay: 0.34,
    quote: '“Launch quickly” (needs date)',
  },
] as const;

const socket = 'M160 100 H237 C224 77 260 77 247 100 H300 V180 H160 V140 C183 153 183 117 160 130 Z';

export function DecisionPuzzleTeaser() {
  const titleId = useId();
  const descriptionId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [shown, setShown] = useState(false);
  const [selectedPieceId, setSelectedPieceId] = useState<'scope' | 'deliverables' | 'timeline' | 'budget'>('timeline');
  const [timelineFitted, setTimelineFitted] = useState(false);
  const [playNonce, setPlayNonce] = useState(0);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (shown && dialog.current && !dialog.current.open) dialog.current.showModal();
  }, [shown]);

  function open() {
    setTimelineFitted(false);
    setSelectedPieceId('timeline');
    setPlayNonce((n) => n + 1);
    setShown(true);
  }

  function close() {
    dialog.current?.close();
    setShown(false);
    trigger.current?.focus();
  }

  function replayBoard() {
    setTimelineFitted(false);
    setPlayNonce((n) => n + 1);
  }

  const fittedCount = timelineFitted ? 3 : 2;
  const activeMeta =
    selectedPieceId === 'budget'
      ? {
          title: 'Budget',
          badge: 'Missing',
          tone: 'border-coral/40 bg-coral/12 text-coralInk',
          detail: 'No budget mentioned yet — stays visibly open until both sides agree.',
        }
      : selectedPieceId === 'timeline'
        ? {
            title: 'Timeline',
            badge: timelineFitted ? 'Preview snapped' : 'Unclear',
            tone: timelineFitted
              ? 'border-forest/35 bg-forest/12 text-forest'
              : 'border-gold/60 bg-gold/25 text-forestDeep',
            detail: timelineFitted
              ? 'Illustrative snap: once you pick a launch date, this piece locks cleanly into place.'
              : '“Quickly” is ambiguous — click the Timeline piece on the board to preview it snapping in.',
          }
        : {
            title: selectedPieceId === 'scope' ? 'Scope' : 'Deliverables',
            badge: 'Confirmed',
            tone: 'border-forest/35 bg-forest/12 text-forest',
            detail:
              selectedPieceId === 'scope'
                ? 'Locked from your request: “5-page marketing website”.'
                : 'Locked from your request: “Contact form & mobile layout”.',
          };

  return (
    <>
      <button
        ref={trigger}
        type="button"
        aria-haspopup="dialog"
        onClick={open}
        data-interactive-motion-surface=""
        className="group inline-flex items-center gap-2 rounded-xl border border-forest/25 bg-cream px-3 py-2 text-xs font-medium text-forestDeep shadow-xs hover:border-forest/60 hover:bg-creamSoft transition-all duration-200 motion-reduce:transition-none cursor-pointer"
      >
        <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-forest/10 text-forest transition-transform duration-200 group-hover:rotate-12 group-hover:scale-105 motion-reduce:transform-none">
          <Puzzle className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
        <span>Decision Puzzle Board</span>
        <span className="rounded-full bg-gold/25 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wide text-forestDeep">
          Soon
        </span>
      </button>

      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        onClose={() => {
          setShown(false);
          trigger.current?.focus();
        }}
        onCancel={(event) => {
          event.preventDefault();
          close();
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') event.stopPropagation();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
        className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-[680px] overflow-y-auto rounded-3xl border border-forest/20 bg-cream p-0 text-forestDeep shadow-2xl backdrop:bg-forestDeep/65"
      >
        {shown && (
          <motion.div
            initial={reduced ? false : { opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: reduced ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="relative"
          >
            {/* Top studio window chrome */}
            <div className="flex items-center justify-between gap-3 border-b border-forest/15 bg-creamSoft/60 px-4 py-3 sm:px-6">
              <div className="flex items-center gap-2.5 font-mono text-[10px] uppercase tracking-[0.16em] text-forestDeep/75">
                <span aria-hidden="true" className="flex gap-1">
                  <span className="h-2 w-2 rounded-full bg-coral" />
                  <span className="h-2 w-2 rounded-full bg-gold" />
                  <span className="h-2 w-2 rounded-full bg-forest" />
                </span>
                <Puzzle className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
                <span>Rhea / Feature preview</span>
              </div>
              <button
                type="button"
                onClick={close}
                aria-label="Close Decision Puzzle Board"
                data-interactive-motion-surface=""
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-forest/20 bg-cream hover:bg-creamSoft transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-4 sm:p-6">
              {/* Top badges */}
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-forest px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-cream">
                    Round 3
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-forestDeep/70">
                    Coming soon · Named improvement 02
                  </span>
                </div>
                <button
                  type="button"
                  onClick={replayBoard}
                  data-interactive-motion-surface=""
                  className="inline-flex items-center gap-1 rounded-full border border-forest/20 bg-creamSoft/70 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-forestDeep hover:bg-creamSoft cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  <span>Replay snap</span>
                </button>
              </div>

              <div className="grid items-start gap-5 sm:grid-cols-[1fr_1.2fr]">
                {/* Left: Copy + live selected piece inspector */}
                <div className="space-y-3">
                  <div>
                    <h2
                      id={titleId}
                      className="font-display text-2xl font-semibold leading-tight tracking-tight sm:text-3xl"
                    >
                      Decision Puzzle Board
                    </h2>
                    <p className="mt-1.5 font-hand text-xl text-coralText">
                      Every decision is a piece of the bigger picture.
                    </p>
                    <p id={descriptionId} className="mt-2 text-sm leading-relaxed text-forestDeep/80">
                      See confirmed decisions fit together while unclear and missing requirements stay visible.
                    </p>
                  </div>

                  {/* Interactive piece inspector */}
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={`${selectedPieceId}-${String(timelineFitted)}`}
                      initial={reduced ? false : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduced ? undefined : { opacity: 0, y: -4 }}
                      transition={{ duration: reduced ? 0 : 0.18 }}
                      className="rounded-2xl border border-forest/15 bg-creamSoft/85 p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-sm font-semibold text-forestDeep">
                          {activeMeta.title}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider ${activeMeta.tone}`}
                        >
                          {activeMeta.badge}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-forestDeep/80">
                        {activeMeta.detail}
                      </p>
                    </motion.div>
                  </AnimatePresence>

                  {/* Mini timestamped decision log */}
                  <div className="rounded-xl border border-forest/15 bg-cream p-3">
                    <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-forestDeep/70">
                      <Clock3 className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
                      <span>Decision log receipt</span>
                    </div>
                    <ul className="mt-2 space-y-1.5 text-[11px] text-forestDeep/85">
                      <li className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
                          Scope confirmed
                        </span>
                        <span className="font-mono text-[10px] text-forestDeep/55">10:02</span>
                      </li>
                      <li className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
                          Deliverables locked
                        </span>
                        <span className="font-mono text-[10px] text-forestDeep/55">10:04</span>
                      </li>
                      {timelineFitted && (
                        <motion.li
                          initial={reduced ? false : { opacity: 0, x: -6 }}
                          animate={{ opacity: 1, x: 0 }}
                          className="flex items-center justify-between gap-2 font-medium text-forest"
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <Sparkles className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                            Timeline preview fitted
                          </span>
                          <span className="font-mono text-[10px]">Now</span>
                        </motion.li>
                      )}
                    </ul>
                  </div>
                </div>

                {/* Right: Interactive tactile SVG puzzle board */}
                <div
                  className="mx-auto w-full max-w-[330px] rounded-2xl border border-forest/20 bg-creamSoft p-3 shadow-inner"
                  style={{
                    backgroundImage: 'radial-gradient(#214d3b1c 1px, transparent 1px)',
                    backgroundSize: '14px 14px',
                  }}
                >
                  <div className="mb-1.5 flex items-center justify-between gap-2 font-mono text-[9px] uppercase tracking-wider text-forestDeep/75">
                    <span>Illustrative board</span>
                    <span className="rounded-full bg-cream px-2 py-0.5 border border-forest/15 tabular-nums">
                      0{fittedCount} / 04 fitted
                    </span>
                  </div>

                  <svg
                    key={playNonce}
                    viewBox="0 0 320 211"
                    className="block w-full overflow-visible"
                    role="img"
                    aria-label="An illustrative puzzle: scope and deliverables confirmed, timeline partially fitted and budget missing"
                  >
                    <defs>
                      <filter id="rhea-piece-shadow" x="-15%" y="-15%" width="130%" height="140%">
                        <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#14352A" floodOpacity="0.18" />
                      </filter>
                    </defs>

                    {/* Base board mat */}
                    <rect
                      x="16"
                      y="16"
                      width="288"
                      height="168"
                      rx="10"
                      fill="#EAE0C8"
                      stroke="#1F4D3A"
                      strokeOpacity="0.12"
                    />
                    <rect x="20" y="20" width="280" height="160" rx="5" fill="#D9D0BB" opacity=".42" />

                    {/* Ghost socket outlines */}
                    {pieces.map((piece) => (
                      <path
                        key={piece.title}
                        d={piece.d}
                        fill="none"
                        stroke="#8D9B87"
                        strokeWidth="1"
                        strokeDasharray="3 3"
                      />
                    ))}

                    {/* Missing Budget socket (interactive) */}
                    <g
                      className="cursor-pointer"
                      onClick={() => setSelectedPieceId('budget')}
                    >
                      <path
                        d={socket}
                        fill={selectedPieceId === 'budget' ? '#FFF1EC' : '#F8F3E7'}
                        stroke={selectedPieceId === 'budget' ? '#B43B29' : '#839182'}
                        strokeWidth={selectedPieceId === 'budget' ? '1.8' : '1.4'}
                        strokeDasharray="4 4"
                      />
                      <text x="235" y="139" textAnchor="middle" fontSize="12" fill="#465846" fontWeight="600">
                        Budget
                      </text>
                      <text x="235" y="154" textAnchor="middle" fontSize="9" fill="#9F3B2A" fontWeight="600">
                        Missing · ?
                      </text>
                    </g>

                    {/* Interactive pieces */}
                    {pieces.map((piece) => {
                      const isTimeline = piece.id === 'timeline';
                      const targetX = isTimeline && !timelineFitted ? -6 : 0;
                      const targetY = isTimeline && !timelineFitted ? 9 : 0;
                      const targetRotate = isTimeline && !timelineFitted ? -3 : 0;
                      const isSelected = selectedPieceId === piece.id;
                      const fill = isTimeline && timelineFitted ? '#2E624B' : piece.fill;
                      const ink = isTimeline && timelineFitted ? '#FFF8E9' : piece.ink;
                      const stateLabel = isTimeline && timelineFitted ? 'Fitted' : piece.state;

                      return (
                        <motion.g
                          key={piece.title}
                          filter="url(#rhea-piece-shadow)"
                          className="cursor-pointer"
                          style={{ transformOrigin: `${piece.x}px ${piece.y}px` }}
                          initial={
                            reduced
                              ? false
                              : { x: piece.offset[0], y: piece.offset[1], rotate: piece.rotate, opacity: 0, scale: 0.94 }
                          }
                          animate={{
                            x: targetX,
                            y: targetY,
                            rotate: targetRotate,
                            opacity: 1,
                            scale: isSelected ? 1.02 : 1,
                          }}
                          whileHover={reduced ? undefined : { y: targetY - 3, scale: 1.03 }}
                          whileTap={reduced ? undefined : { scale: 0.98 }}
                          transition={
                            reduced
                              ? { duration: 0 }
                              : {
                                  type: 'spring',
                                  stiffness: 320,
                                  damping: 22,
                                  delay: piece.delay,
                                }
                          }
                          onClick={() => {
                            setSelectedPieceId(piece.id);
                            if (isTimeline) setTimelineFitted((v) => !v);
                          }}
                        >
                          <path
                            d={piece.d}
                            fill={fill}
                            stroke={isSelected ? '#FF6F59' : '#F7F1E3'}
                            strokeWidth={isSelected ? '2' : '1.4'}
                            strokeLinejoin="round"
                          />
                          {/* Subtle top sheen edge */}
                          <path
                            d={piece.d}
                            fill="none"
                            stroke="#FFFFFF"
                            strokeOpacity="0.2"
                            strokeWidth="0.7"
                            strokeLinejoin="round"
                          />
                          <text
                            x={piece.x}
                            y={piece.y}
                            fill={ink}
                            textAnchor="middle"
                            fontSize="12"
                            fontWeight="600"
                          >
                            {piece.title}
                          </text>
                          <text
                            x={piece.x}
                            y={piece.y + 15}
                            fill={ink}
                            fillOpacity="0.9"
                            textAnchor="middle"
                            fontSize="9"
                          >
                            {stateLabel}
                          </text>
                        </motion.g>
                      );
                    })}
                  </svg>

                  <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 border-t border-forest/15 pt-2 text-[10px] text-forestDeep/85">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="inline-flex items-center gap-1">
                        <span className="h-2 w-2 rounded-sm bg-forest" /> Confirmed
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="h-2 w-2 rounded-sm bg-gold" /> Unclear
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="h-2 w-2 rounded-sm border border-dashed border-forest/60" /> Missing
                      </span>
                    </div>
                    <span className="font-mono text-[9px] text-forestDeep/60">Tap pieces</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-forest/15 pt-3.5">
                <p className="max-w-[360px] text-xs leading-relaxed text-forestDeep/75">
                  Concept preview only. Full board coming in Round 3; your answers are unchanged.
                </p>
                <button
                  type="button"
                  onClick={close}
                  data-interactive-motion-surface=""
                  className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-4 py-2.5 text-xs font-medium text-cream hover:bg-forestDeep transition-colors cursor-pointer"
                >
                  <span>Continue deciding</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </dialog>
    </>
  );
}
