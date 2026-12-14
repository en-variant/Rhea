'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useDesignStore } from '@/lib/studio/store';
import { DesignTab } from './DesignTab';

interface AdvancedDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function AdvancedDrawer({ open, onClose }: AdvancedDrawerProps) {
  const setCoachMessage = useDesignStore((s) => s.setCoachMessage);
  const prefersReducedMotion = useReducedMotion() ?? false;
  const [isCloseHovered, setIsCloseHovered] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const closeTimerRef = useRef<number | null>(null);

  const triggerClose = useCallback(() => {
    if (isClosing) return;
    setIsClosing(true);
    closeTimerRef.current = window.setTimeout(onClose, 120);
  }, [isClosing, onClose]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        triggerClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, triggerClose]);

  useEffect(
    () => () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    },
    [],
  );

  if (!open) return null;

  return (
    <>
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.22 }}
        className="fixed inset-0 z-50 bg-forestDeep/25"
        data-testid="advanced-settings-backdrop"
        onClick={triggerClose}
      />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="Advanced settings"
        data-tour="advanced-panel"
        initial={prefersReducedMotion ? false : { x: '100%', opacity: 0.6 }}
        animate={{ x: 0, opacity: 1, scale: 1 }}
        exit={
          prefersReducedMotion
            ? { x: '100%', opacity: 0, scale: 0.97, transition: { duration: 0 } }
            : {
                x: '100%',
                opacity: 0,
                scale: 0.97,
                transition: { duration: 0.28, ease: [0.16, 1, 0.3, 1] },
              }
        }
        transition={{
          duration: prefersReducedMotion ? 0 : 0.28,
          ease: [0.16, 1, 0.3, 1],
        }}
        className="fixed inset-y-0 right-0 z-[51] flex w-full max-w-[420px] flex-col border-l border-forest/20 bg-cream text-forestDeep shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-forest/15 p-4">
          <div>
            <h2 className="font-display text-lg font-semibold">
              Advanced settings
            </h2>
            <p className="mt-0.5 text-xs text-forestDeep/75">
              Most people do not need this.
            </p>
          </div>
          <motion.button
            type="button"
            aria-label={isClosing ? 'Closing Advanced settings' : 'Close Advanced settings'}
            onClick={triggerClose}
            onMouseEnter={() => setIsCloseHovered(true)}
            onMouseLeave={() => setIsCloseHovered(false)}
            whileTap={prefersReducedMotion ? undefined : { scale: 0.93 }}
            animate={{
              borderColor: isClosing || isCloseHovered ? '#C54B2F' : '#E6A492',
              backgroundColor: isClosing
                ? '#C54B2F'
                : isCloseHovered
                  ? '#FCEEE9'
                  : '#FAF6EC',
              color: isClosing ? '#FFFFFF' : '#0B3B2E',
            }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.15 }}
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C54B2F]"
          >
            <svg viewBox="0 0 16 16" className="h-4 w-4 overflow-visible" fill="none" aria-hidden="true">
              <motion.line
                x1="3.5"
                y1="3.5"
                x2="12.5"
                y2="12.5"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                animate={
                  isClosing
                    ? { rotate: -45, scaleX: 0.85 }
                    : { rotate: isCloseHovered ? 90 : 0, scaleX: 1 }
                }
                transition={{
                  type: prefersReducedMotion ? 'tween' : 'spring',
                  stiffness: 420,
                  damping: 22,
                  duration: prefersReducedMotion ? 0 : undefined,
                }}
                style={{ transformOrigin: '8px 8px' }}
              />
              <motion.line
                x1="12.5"
                y1="3.5"
                x2="3.5"
                y2="12.5"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                animate={
                  isClosing
                    ? { rotate: 45, opacity: 0.9 }
                    : { rotate: isCloseHovered ? 90 : 0, opacity: 1 }
                }
                transition={{
                  type: prefersReducedMotion ? 'tween' : 'spring',
                  stiffness: 420,
                  damping: 22,
                  duration: prefersReducedMotion ? 0 : undefined,
                }}
                style={{ transformOrigin: '8px 8px' }}
              />
            </svg>
            <span>{isClosing ? 'Closing' : 'Close'}</span>
          </motion.button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <DesignTab
            staggerSections
            onAnnounce={(msg) => setCoachMessage(msg)}
          />
        </div>
      </motion.div>
    </>
  );
}
