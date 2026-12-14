'use client';

import { useState, type Ref } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';

interface PreviewToolbarButtonsProps {
  isFullScreen: boolean;
  onToggleFullScreen: () => void;
  fullScreenButtonRef?: Ref<HTMLButtonElement>;
  isTryMode: boolean;
  onToggleTryMode: () => void;
  onGoToWebsite: () => void;
}

export function PreviewToolbarButtons({
  isFullScreen,
  onToggleFullScreen,
  fullScreenButtonRef,
  isTryMode,
  onToggleTryMode,
  onGoToWebsite,
}: PreviewToolbarButtonsProps) {
  const [fullScreenHovered, setFullScreenHovered] = useState(false);
  const [tryHovered, setTryHovered] = useState(false);
  const prefersReducedMotion = useReducedMotion() ?? false;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <motion.button
        ref={fullScreenButtonRef}
        type="button"
        data-fullscreen-toggle="true"
        aria-label={isFullScreen ? 'Exit full screen' : 'Full screen'}
        onClick={onToggleFullScreen}
        onMouseEnter={() => setFullScreenHovered(true)}
        onMouseLeave={() => setFullScreenHovered(false)}
        whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
        className={`inline-flex min-h-10 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
          isFullScreen
            ? 'border-[#C54B2F] bg-[#FCEEE9] text-[#0B3B2E]'
            : 'border-forest/20 bg-cream text-forestDeep hover:border-[#1A4733] hover:bg-[#FAF8F2]'
        }`}
      >
        <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center overflow-hidden">
        <svg viewBox="0 0 18 18" className="h-3.5 w-3.5 overflow-visible" fill="none" aria-hidden="true">
          <motion.g
            animate={
              isFullScreen
                ? fullScreenHovered
                  ? { x: -1.8, y: 1.8 }
                  : { x: 0, y: 0 }
                : fullScreenHovered
                  ? { x: 2, y: -2 }
                  : { x: 0, y: 0 }
            }
            transition={{
              type: prefersReducedMotion ? 'tween' : 'spring',
              stiffness: 400,
              damping: 22,
              duration: prefersReducedMotion ? 0 : undefined,
            }}
          >
            <path
              d={
                isFullScreen
                  ? 'M14.5 3.5L10 8M10 8H13.5M10 8V4.5'
                  : 'M10.5 7.5L15 3M15 3H11.5M15 3V6.5'
              }
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </motion.g>
          <motion.g
            animate={
              isFullScreen
                ? fullScreenHovered
                  ? { x: 1.8, y: -1.8 }
                  : { x: 0, y: 0 }
                : fullScreenHovered
                  ? { x: -2, y: 2 }
                  : { x: 0, y: 0 }
            }
            transition={{
              type: prefersReducedMotion ? 'tween' : 'spring',
              stiffness: 400,
              damping: 22,
              duration: prefersReducedMotion ? 0 : undefined,
            }}
          >
            <path
              d={
                isFullScreen
                  ? 'M3.5 14.5L8 10M8 10H4.5M8 10V13.5'
                  : 'M7.5 10.5L3 15M3 15H6.5M3 15V11.5'
              }
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </motion.g>
        </svg>
        </span>
        <span>{isFullScreen ? 'Exit full screen' : 'Full screen'}</span>
      </motion.button>

      <motion.button
        type="button"
        aria-label={isTryMode ? 'Back to editing' : 'Try it'}
        onClick={onToggleTryMode}
        onMouseEnter={() => setTryHovered(true)}
        onMouseLeave={() => setTryHovered(false)}
        whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
        className={`inline-flex min-h-10 cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
          isTryMode
            ? 'border-[#1A4733] bg-[#1A4733] text-white'
            : 'border-[#E6A492] bg-[#FAF6EC] text-[#0B3B2E] hover:border-[#1A4733] hover:bg-white'
        }`}
      >
        <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center overflow-hidden" aria-hidden="true">
          <AnimatePresence mode="wait" initial={false}>
            {isTryMode ? (
              <motion.svg
                key="editing-pencil"
                viewBox="0 0 18 18"
                className="h-3.5 w-3.5"
                fill="none"
                initial={prefersReducedMotion ? false : { opacity: 0, rotate: -20, scale: 0.7 }}
                animate={{
                  opacity: 1,
                  rotate: tryHovered && !prefersReducedMotion ? [-6, 8, -4, 0] : 0,
                  scale: 1,
                }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, rotate: 16, scale: 0.7 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.24 }}
              >
                <path
                  d="M11.8 3.2L14.8 6.2L6.6 14.4L3 15L3.6 11.4L11.8 3.2Z"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
              </motion.svg>
            ) : (
              <motion.svg
                key="try-eye"
                viewBox="0 0 18 18"
                className="h-4 w-4"
                fill="none"
                initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.75 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.75 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
              >
                <motion.g
                  animate={
                    tryHovered && !prefersReducedMotion
                      ? { scaleY: [1, 0.15, 1] }
                      : { scaleY: 1 }
                  }
                  transition={{ duration: prefersReducedMotion ? 0 : 0.45 }}
                  style={{ transformOrigin: '9px 9px' }}
                >
                  <path
                    d="M1.8 9C3.6 5.6 6.2 4 9 4C11.8 4 14.4 5.6 16.2 9C14.4 12.4 11.8 14 9 14C6.2 14 3.6 12.4 1.8 9Z"
                    stroke="currentColor"
                    strokeWidth="1.6"
                  />
                  <motion.circle
                    cx="9"
                    cy="9"
                    r="2.2"
                    fill="currentColor"
                    animate={
                      tryHovered && !prefersReducedMotion
                        ? { x: [-1.4, 1.4, 0] }
                        : { x: 0 }
                    }
                    transition={{ duration: prefersReducedMotion ? 0 : 0.55 }}
                  />
                </motion.g>
              </motion.svg>
            )}
          </AnimatePresence>
        </span>
        <span className="min-w-0 overflow-hidden whitespace-nowrap">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={isTryMode ? 'editing-label' : 'try-label'}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 3 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -3 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.16 }}
              className="block"
            >
              {isTryMode ? 'Back to editing' : 'Try it'}
            </motion.span>
          </AnimatePresence>
        </span>
      </motion.button>

      <AnimatePresence initial={false}>
        {isFullScreen && (
          <motion.button
            key="go-to-website"
            type="button"
            initial={prefersReducedMotion ? false : { opacity: 0, x: 10, scale: 0.92 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: 8, scale: 0.92 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={onGoToWebsite}
            className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#0B3B2E] px-3.5 py-1.5 text-xs font-semibold text-[#F6F3EA] hover:bg-[#145240]"
          >
            <span className="min-w-0 overflow-hidden whitespace-nowrap">Go to website</span>
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
