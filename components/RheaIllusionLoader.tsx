'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';

interface RheaIllusionLoaderProps {
  variant?: 'fullscreen' | 'inline';
  isReady?: boolean;
  minDurationMs?: number;
  onFinished?: () => void;
  label?: string;
  messages?: string[];
  compact?: boolean;
  className?: string;
}

const DEFAULT_STATUS_LINES = [
  'Preparing drafting table',
  'Balancing geometry',
  'Setting typography',
  'Ready',
];
const EXIT_DURATION_MS = 550;
const COMPLETE_HOLD_MS = 250;

export function RheaIllusionLoader({
  variant = 'fullscreen',
  isReady = true,
  minDurationMs = 2100,
  onFinished,
  label = 'Loading…',
  messages = DEFAULT_STATUS_LINES,
  compact = false,
  className = '',
}: RheaIllusionLoaderProps) {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const [progress, setProgress] = useState(0);
  const [exiting, setExiting] = useState(false);
  const onFinishedRef = useRef(onFinished);
  const startedAtRef = useRef<number | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const holdTimeoutRef = useRef<number | null>(null);
  const exitTimeoutRef = useRef<number | null>(null);
  const exitStartedRef = useRef(false);
  const finishedRef = useRef(false);

  const finishImmediately = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onFinishedRef.current?.();
  }, []);

  const startExit = useCallback(() => {
    if (exitStartedRef.current || finishedRef.current) return;
    exitStartedRef.current = true;
    setProgress(100);
    setExiting(true);
    if (animationFrameRef.current !== null) {
      window.cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (holdTimeoutRef.current !== null) {
      window.clearTimeout(holdTimeoutRef.current);
      holdTimeoutRef.current = null;
    }
    exitTimeoutRef.current = window.setTimeout(
      finishImmediately,
      EXIT_DURATION_MS,
    );
  }, [finishImmediately]);

  useEffect(() => {
    if (variant !== 'fullscreen') return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [variant]);

  useEffect(() => {
    onFinishedRef.current = onFinished;
  }, [onFinished]);

  useEffect(() => {
    if (variant !== 'fullscreen') return;
    if (prefersReducedMotion) {
      finishImmediately();
      return;
    }

    if (startedAtRef.current === null) {
      startedAtRef.current = performance.now();
    }
    const start = startedAtRef.current;
    const duration = Math.max(1, minDurationMs);
    let active = true;

    const tick = (now: number) => {
      if (!active || exitStartedRef.current || finishedRef.current) return;
      const raw = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - raw, 4);
      setProgress(Math.round(eased * (isReady ? 100 : 94)));

      if (!isReady || raw < 1) {
        animationFrameRef.current = window.requestAnimationFrame(tick);
        return;
      }

      setProgress(100);
      holdTimeoutRef.current = window.setTimeout(startExit, COMPLETE_HOLD_MS);
    };

    animationFrameRef.current = window.requestAnimationFrame(tick);
    return () => {
      active = false;
      if (animationFrameRef.current !== null) {
        window.cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
      if (holdTimeoutRef.current !== null) {
        window.clearTimeout(holdTimeoutRef.current);
        holdTimeoutRef.current = null;
      }
    };
  }, [finishImmediately, isReady, minDurationMs, prefersReducedMotion, startExit, variant]);

  useEffect(() => () => {
    if (animationFrameRef.current !== null) {
      window.cancelAnimationFrame(animationFrameRef.current);
    }
    if (holdTimeoutRef.current !== null) {
      window.clearTimeout(holdTimeoutRef.current);
    }
    if (exitTimeoutRef.current !== null) {
      window.clearTimeout(exitTimeoutRef.current);
    }
  }, []);

  const skip = () => {
    if (prefersReducedMotion) {
      finishImmediately();
      return;
    }
    startExit();
  };

  if (variant === 'inline') {
    const inlineSize = compact ? 'min-h-28 p-3' : 'min-h-[220px] p-6';
    return (
      <div
        role="status"
        aria-live="polite"
        className={`bg-drafting-dots flex w-full flex-col items-center justify-center rounded-2xl border border-[#1A3C2B]/10 text-[#153022] ${className || inlineSize}`}
      >
        <PolyhedronEmblem sizeClass={compact ? 'h-14 w-14' : 'h-24 w-24'} />
        <div className={`mt-2 flex items-center gap-1.5 font-display font-bold ${compact ? 'text-sm' : 'text-base'}`}>
          <span className="text-[#C65B3A]">&lt;</span>
          <span>Rhea</span>
          <span className="text-[#C65B3A]">/&gt;</span>
        </div>
        <p className="mt-1 text-center text-xs text-[#43564A]">{label}</p>
      </div>
    );
  }

  const statusLines = messages.length > 1 ? messages : DEFAULT_STATUS_LINES;
  const lastLoadingStatus = statusLines.length - 2;
  const statusIndex = Math.min(
    isReady ? statusLines.length - 1 : lastLoadingStatus,
    Math.floor((progress / 100) * statusLines.length),
  );

  return (
    <div
      role="status"
      aria-label="Rhea Notebook loading screen"
      className={`bg-drafting-dots fixed inset-0 z-[100] flex flex-col justify-between overflow-hidden px-6 py-8 text-[#153022] transition-transform duration-[550ms] ease-[cubic-bezier(0.76,0,0.24,1)] ${
        exiting ? '-translate-y-full' : 'translate-y-0'
      }`}
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-5 sm:inset-8">
        <span className="absolute left-0 top-0 h-5 w-5 border-l border-t border-[#1A3C2B]/35" />
        <span className="absolute right-0 top-0 h-5 w-5 border-r border-t border-[#1A3C2B]/35" />
        <span className="absolute bottom-0 left-0 h-5 w-5 border-b border-l border-[#1A3C2B]/35" />
        <span className="absolute bottom-0 right-0 h-5 w-5 border-b border-r border-[#1A3C2B]/35" />
      </div>

      <header className="relative mx-auto flex w-full max-w-6xl items-center justify-between gap-4 text-[11px] uppercase tracking-[0.2em] text-[#5C6D62]">
        <span className="font-mono tabular-nums">Draft 01 / Brief Studio</span>
        <div className="flex items-center gap-4">
          <span className="font-mono tabular-nums">{String(progress).padStart(2, '0')}%</span>
          <button
            type="button"
            onClick={skip}
            disabled={exiting}
            className="rounded border border-[#1A3C2B]/25 px-2.5 py-1.5 font-sans text-[10px] tracking-[0.12em] text-[#153022] transition-colors hover:bg-[#1A3C2B]/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A3C2B] disabled:opacity-50"
          >
            Skip intro
          </button>
        </div>
      </header>

      <div className="mx-auto flex flex-col items-center justify-center">
        <PolyhedronEmblem sizeClass="h-44 w-44 sm:h-52 sm:w-52" />
        <div className="mt-4 flex flex-col items-center">
          <div className="flex items-center gap-2 overflow-hidden py-1 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            <span className="animate-bracket-left text-[#C65B3A]">
              <span className="animate-bracket-breathe-left">&lt;</span>
            </span>
            <span className="animate-mask-reveal inline-block text-[#153022]">Rhea</span>
            <span className="animate-bracket-right text-[#C65B3A]">
              <span className="animate-bracket-breathe-right">/&gt;</span>
            </span>
          </div>
          <div className="overflow-hidden">
            <span className="animate-mask-reveal block text-[11px] font-medium uppercase tracking-[0.34em] text-[#5C6D62]">
              Notebook
            </span>
          </div>
        </div>
      </div>

      <footer className="mx-auto w-full max-w-md space-y-2.5">
        <div className="flex items-center justify-between gap-4 text-xs text-[#43564A]">
          <span key={statusIndex} className="animate-loader-caption" aria-live="polite">
            {statusLines[statusIndex]}…
          </span>
          <span className="font-mono tabular-nums text-[#153022]">{progress}%</span>
        </div>
        <div
          className="h-px w-full overflow-hidden rounded-full bg-[#1A3C2B]/15"
          role="progressbar"
          aria-label="Loading Rhea Notebook"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
        >
          <div
            className="h-full origin-left bg-[#1A3C2B] transition-transform duration-100 ease-out"
            style={{ transform: `scaleX(${progress / 100})` }}
          />
        </div>
      </footer>
    </div>
  );
}

function PolyhedronEmblem({ sizeClass }: { sizeClass: string }) {
  return (
    <div className={`relative flex items-center justify-center ${sizeClass}`}>
      <svg viewBox="0 0 220 220" className="h-full w-full overflow-visible" aria-hidden="true">
        <circle
          cx="110"
          cy="110"
          r="96"
          fill="none"
          stroke="#1A3C2B"
          strokeOpacity="0.16"
          strokeWidth="1"
          strokeDasharray="3 6"
          className="animate-illusion-cw"
        />
        <circle
          cx="110"
          cy="110"
          r="82"
          fill="none"
          stroke="#C65B3A"
          strokeOpacity="0.45"
          strokeWidth="1.25"
          strokeDasharray="58 140 22 140"
          className="animate-illusion-ccw"
        />
        <g className="animate-illusion-cw">
          <polygon
            points="110,42 158,64 176,110 158,156 110,178 62,156 44,110 62,64"
            fill="#FAF6EC"
            fillOpacity="0.72"
            stroke="#153022"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M110 42 L110 178 M44 110 L176 110 M62 64 L158 156 M158 64 L62 156"
            stroke="#153022"
            strokeOpacity="0.32"
            strokeWidth="1.1"
          />
          <polygon
            points="110,58 152,96 134,152 86,152 68,96"
            fill="none"
            stroke="#1A3C2B"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
        </g>
        <g className="animate-illusion-ccw">
          <polygon
            points="110,68 144,128 76,128"
            fill="none"
            stroke="#1A3C2B"
            strokeOpacity="0.65"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <polygon
            points="110,152 144,92 76,92"
            fill="none"
            stroke="#1A3C2B"
            strokeOpacity="0.45"
            strokeWidth="1.1"
            strokeLinejoin="round"
          />
        </g>
        <g className="animate-facet-flip">
          <polygon
            points="110,80 134,110 110,140 86,110"
            fill="#E08A4B"
            fillOpacity="0.88"
            stroke="#153022"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path
            d="M110 80 L110 140 M86 110 L134 110"
            stroke="#FAF6EC"
            strokeOpacity="0.7"
            strokeWidth="1"
          />
        </g>
      </svg>
    </div>
  );
}
