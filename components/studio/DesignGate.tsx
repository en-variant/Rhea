'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { motion, useReducedMotion } from 'motion/react';
import { Check } from 'lucide-react';
import { HandUnderline } from '@/components/HandUnderline';
import { useRheaStore } from '@/lib/store';
import {
  getStudioLevel,
  setStudioLevel,
  type StudioKnowledgeLevel,
} from '@/lib/studio/level';
import { useDesignStore } from '@/lib/studio/store';

const LEVEL_OPTIONS: ReadonlyArray<{
  value: StudioKnowledgeLevel;
  title: string;
  description: string;
}> = [
  {
    value: 'new',
    title: 'I am new to this',
    description: 'We will walk you through every part, step by step.',
  },
  {
    value: 'basic',
    title: 'I know the basics',
    description: 'A short tour of the main parts.',
  },
  {
    value: 'expert',
    title: 'I know what I want',
    description: 'No tour. Go straight in.',
  },
];

export function DesignGate() {
  const pathname = usePathname();
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion() ?? false;
  const savedAt = useDesignStore((s) => s.doc?.savedAt);
  const setCurrentStep = useRheaStore((s) => s.setCurrentStep);
  const setDesignSkipped = useRheaStore((s) => s.setDesignSkipped);
  const appendBoardLog = useRheaStore((s) => s.appendBoardLog);

  const [level, setLevel] = useState<StudioKnowledgeLevel>(() =>
    getStudioLevel(),
  );
  const [hoveredAction, setHoveredAction] = useState<'start' | 'skip' | null>(
    null,
  );
  const [pendingAction, setPendingAction] = useState<
    'start' | 'skip' | 'later' | null
  >(null);
  const actionTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [lastPathname, setLastPathname] = useState(pathname);

  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    setPendingAction(null);
  }

  useEffect(() => {
    if (savedAt) {
      router.replace('/studio');
    }
  }, [savedAt, router]);

  useEffect(() => {
    if (pathname !== '/studio/gate') return;

    return () => {
      if (actionTimeout.current !== null) {
        clearTimeout(actionTimeout.current);
        actionTimeout.current = null;
      }
    };
  }, [pathname]);

  const handleStart = () => {
    setStudioLevel(level);
    setDesignSkipped(false);
    router.push('/studio');
  };

  const beginStart = () => {
    if (pendingAction) return;
    setPendingAction('start');
    actionTimeout.current = setTimeout(() => {
      actionTimeout.current = null;
      setPendingAction(null);
      handleStart();
    }, prefersReducedMotion ? 0 : 520);
  };

  const handleSkip = () => {
    appendBoardLog({
      topicId: 'design',
      from: 'empty',
      to: 'confirmed',
      source: 'client',
      note: 'skipped',
      at: new Date().toISOString(),
    });
    setDesignSkipped(true);
    setCurrentStep(4);
    router.push('/workspace');
  };

  const beginSkip = () => {
    if (pendingAction) return;
    setPendingAction('skip');
    actionTimeout.current = setTimeout(() => {
      actionTimeout.current = null;
      setPendingAction(null);
      handleSkip();
    }, prefersReducedMotion ? 0 : 420);
  };

  const handleDecideLater = () => {
    setCurrentStep(4);
    router.push('/workspace');
  };

  const beginDecideLater = () => {
    if (pendingAction) return;
    setPendingAction('later');
    actionTimeout.current = setTimeout(() => {
      actionTimeout.current = null;
      setPendingAction(null);
      handleDecideLater();
    }, prefersReducedMotion ? 0 : 420);
  };

  const handleKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      const next = LEVEL_OPTIONS[(idx + 1) % LEVEL_OPTIONS.length];
      setLevel(next.value);
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const prev =
        LEVEL_OPTIONS[(idx - 1 + LEVEL_OPTIONS.length) % LEVEL_OPTIONS.length];
      setLevel(prev.value);
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      setLevel(LEVEL_OPTIONS[idx].value);
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-cream text-forestDeep">
      <main className="flex min-h-0 flex-1 items-center justify-center overflow-y-auto px-4 py-10">
      <div className="w-full max-w-2xl rounded-2xl border border-forest/15 bg-creamSoft/60 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="space-y-2">
          <h1 className="font-serif text-2xl sm:text-3xl text-forestDeep">
            Questions done. Want to <HandUnderline>sketch</HandUnderline> how your site could look?
          </h1>
          <p className="text-sm text-forestDeep/80">
            This is optional. It helps your designer see what you imagine.
          </p>
        </div>

        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-forestDeep">
            How comfortable are you with websites?
          </h2>
          <div
            role="radiogroup"
            aria-label="How comfortable are you with websites?"
            className="grid gap-3"
          >
            {LEVEL_OPTIONS.map((opt, idx) => {
              const checked = level === opt.value;
              return (
                <div
                  key={opt.value}
                  role="radio"
                  aria-checked={checked}
                  tabIndex={checked ? 0 : -1}
                  onClick={() => setLevel(opt.value)}
                  onKeyDown={(e) => handleKeyDown(e, idx)}
                  className={`flex cursor-pointer items-center justify-between gap-4 rounded-2xl border p-4 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1A3C2B] focus-visible:ring-offset-2 ${
                    checked
                      ? 'border-[#1A3C2B] bg-[#1A3C2B] text-white'
                      : 'border-[#E3DEC9] bg-[#FAF8F2] text-[#153022] hover:border-[#1A3C2B]/50 hover:bg-white'
                  }`}
                >
                  <div>
                    <p className={`text-sm font-semibold ${checked ? 'text-white' : 'text-[#153022]'}`}>
                      {opt.title}
                    </p>
                    <p className={`mt-0.5 text-xs ${checked ? 'text-[#DCE5DF]' : 'text-[#586A5E]'}`}>
                      {opt.description}
                    </p>
                  </div>
                  {checked && (
                    <span
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/15 text-white"
                      aria-hidden="true"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <motion.button
            type="button"
            onClick={beginStart}
            onMouseEnter={() => setHoveredAction('start')}
            onMouseLeave={() => setHoveredAction(null)}
            whileHover={prefersReducedMotion ? undefined : { y: -1, scale: 1.015 }}
            whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
            disabled={pendingAction !== null}
            className="relative inline-flex min-h-12 cursor-pointer items-center gap-3 overflow-hidden rounded-xl bg-[#1A4733] px-6 py-3.5 text-[15px] font-semibold text-white shadow-sm transition-shadow hover:shadow-md disabled:cursor-wait disabled:opacity-90"
          >
            <motion.span
              aria-hidden="true"
              animate={
                !prefersReducedMotion &&
                (hoveredAction === 'start' || pendingAction === 'start')
                  ? { x: ['-120%', '140%'], opacity: [0, 0.35, 0] }
                  : { x: '-120%', opacity: 0 }
              }
              transition={{
                duration: prefersReducedMotion ? 0 : 0.75,
                ease: 'easeInOut',
              }}
              className="pointer-events-none absolute inset-y-0 left-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/30 to-transparent"
            />
            <span
              className="relative inline-flex h-5 w-5 items-center justify-center"
              aria-hidden="true"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5 overflow-visible"
                fill="none"
              >
                <motion.path
                  d="M3 19.5C6.5 19.5 9.5 16.5 13 18.5C16 20.2 18.5 18 21 18"
                  stroke="#FDE68A"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  initial={false}
                  animate={
                    prefersReducedMotion
                      ? { pathLength: 0.45 }
                      : pendingAction === 'start'
                        ? { pathLength: [0.2, 1] }
                        : hoveredAction === 'start'
                          ? { pathLength: [0.35, 1, 0.35] }
                          : { pathLength: 0.45 }
                  }
                  transition={{
                    duration: prefersReducedMotion
                      ? 0
                      : pendingAction === 'start'
                        ? 0.45
                        : 1.3,
                    repeat:
                      !prefersReducedMotion &&
                      hoveredAction === 'start' &&
                      pendingAction === null
                        ? Infinity
                        : 0,
                    ease: 'easeInOut',
                  }}
                />
                <motion.g
                  animate={
                    prefersReducedMotion
                      ? { x: 0, y: 0, rotate: 0 }
                      : pendingAction === 'start'
                        ? { x: [0, 5, 2], y: [0, -3, 0], rotate: [0, -14, 8] }
                        : hoveredAction === 'start'
                          ? {
                              x: [0, 2.5, -1, 0],
                              y: [0, -1.5, 0.5, 0],
                              rotate: [0, -10, 6, 0],
                            }
                          : { x: 0, y: 0, rotate: 0 }
                  }
                  transition={{
                    duration: prefersReducedMotion
                      ? 0
                      : pendingAction === 'start'
                        ? 0.45
                        : 1.1,
                    repeat:
                      !prefersReducedMotion &&
                      hoveredAction === 'start' &&
                      pendingAction === null
                        ? Infinity
                        : 0,
                    ease: 'easeInOut',
                  }}
                  style={{ transformOrigin: '12px 12px' }}
                >
                  <path
                    d="M15.2 4.2L19.8 8.8L9.6 19L4.5 19.5L5 14.4L15.2 4.2Z"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinejoin="round"
                    fill="rgba(255,255,255,0.12)"
                  />
                  <path
                    d="M13.2 6.2L17.8 10.8"
                    stroke="currentColor"
                    strokeWidth="1.6"
                  />
                </motion.g>
              </svg>
            </span>
            <span aria-live="polite">
              {pendingAction === 'start' ? 'Opening canvas...' : 'Start designing'}
            </span>
          </motion.button>

          <motion.button
            type="button"
            onClick={beginSkip}
            onMouseEnter={() => setHoveredAction('skip')}
            onMouseLeave={() => setHoveredAction(null)}
            whileHover={prefersReducedMotion ? undefined : { y: -1 }}
            whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
            disabled={pendingAction !== null}
            className="relative inline-flex min-h-12 cursor-pointer items-center gap-2.5 overflow-hidden rounded-xl border border-[#CFC9B6] bg-[#FAF8F2] px-4 py-3 text-[14px] font-semibold text-[#183C2D] transition-colors hover:border-[#1A4733] hover:bg-white disabled:cursor-wait disabled:opacity-90"
          >
            <span
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-[2.5px] bg-[#E3DEC9]"
            >
              <motion.span
                className="block h-full bg-[#C54B2F]"
                initial={{ width: '18%' }}
                animate={{
                  width:
                    pendingAction === 'skip'
                      ? '100%'
                      : hoveredAction === 'skip'
                        ? '85%'
                        : '18%',
                }}
                transition={{
                  duration: prefersReducedMotion ? 0 : 0.35,
                  ease: [0.16, 1, 0.3, 1],
                }}
              />
            </span>
            <span aria-live="polite">
              {pendingAction === 'skip' ? 'Skipping...' : 'Skip this part'}
            </span>
            <svg
              viewBox="0 0 24 20"
              className="h-4 w-5 overflow-visible"
              fill="none"
              aria-hidden="true"
            >
              <motion.path
                d="M3 4L9.5 10L3 16V4Z"
                fill="currentColor"
                animate={
                  prefersReducedMotion
                    ? { x: 0, opacity: 1 }
                    : pendingAction === 'skip'
                      ? { x: [0, 6, 0], opacity: [1, 0.3, 1] }
                      : hoveredAction === 'skip'
                        ? { x: [0, 2.5, 0] }
                        : { x: 0 }
                }
                transition={{
                  duration: prefersReducedMotion ? 0 : 0.55,
                  repeat:
                    !prefersReducedMotion &&
                    hoveredAction === 'skip' &&
                    pendingAction === null
                      ? Infinity
                      : 0,
                }}
              />
              <motion.path
                d="M10.5 4L17 10L10.5 16V4Z"
                fill="currentColor"
                animate={
                  prefersReducedMotion
                    ? { x: 0, opacity: 1 }
                    : pendingAction === 'skip'
                      ? { x: [0, 6, 0], opacity: [1, 0.5, 1] }
                      : hoveredAction === 'skip'
                        ? { x: [0, 2.5, 0] }
                        : { x: 0 }
                }
                transition={{
                  duration: prefersReducedMotion ? 0 : 0.55,
                  delay: prefersReducedMotion ? 0 : 0.08,
                  repeat:
                    !prefersReducedMotion &&
                    hoveredAction === 'skip' &&
                    pendingAction === null
                      ? Infinity
                      : 0,
                }}
              />
              <rect
                x="19"
                y="4"
                width="2.2"
                height="12"
                rx="1"
                fill="currentColor"
              />
            </svg>
          </motion.button>
          <button
            type="button"
            onClick={beginDecideLater}
            disabled={pendingAction !== null}
            aria-label="Decide later from the brief page"
            aria-busy={pendingAction === 'later'}
            className="decide-later-link relative isolate inline-flex cursor-pointer items-center rounded-md px-2 py-2 text-xs font-medium text-[#2F4538] disabled:cursor-wait"
          >
            {pendingAction === 'later' && (
              <span
                aria-hidden="true"
                className="decide-later-link__highlight"
              />
            )}
            <span className="decide-later-link__label">
              {'Decide later from the brief page'.split('').map((char, idx) => (
                <span
                  key={idx}
                  className={
                    pendingAction === 'later'
                      ? 'decide-later-link__character decide-later-link__character--animating'
                      : 'decide-later-link__character'
                  }
                  style={
                    pendingAction === 'later'
                      ? { animationDelay: `${Math.min(idx * 4, 60)}ms` }
                      : undefined
                  }
                >
                  {char}
                </span>
              ))}
            </span>
          </button>
        </div>
      </div>
      </main>
    </div>
  );
}
