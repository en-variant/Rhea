'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight } from 'lucide-react';

interface ReviewHeaderActionsProps {
  onEditRequest: () => void;
  onAskQuestions: () => void;
  continueLabel?: string;
}

const QUESTION_SPARKS = [
  { id: 'q-left', x: -26, y: -34, rotate: -16, delay: 0.02, size: 'text-base', color: 'text-[#FF6F59]' },
  { id: 'q-center', x: 6, y: -44, rotate: 6, delay: 0.08, size: 'text-xl', color: 'text-[#D9A441]' },
  { id: 'q-right', x: 34, y: -32, rotate: 18, delay: 0.14, size: 'text-sm', color: 'text-[#14352A]' },
] as const;

export function ReviewHeaderActions({
  onEditRequest,
  onAskQuestions,
  continueLabel = 'Ask me the right questions',
}: ReviewHeaderActionsProps) {
  const prefersReducedMotion = useReducedMotion();
  const [pendingAction, setPendingAction] = useState<'back' | 'next' | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleBack = () => {
    if (pendingAction) return;
    if (prefersReducedMotion) {
      onEditRequest();
      return;
    }
    setPendingAction('back');
    timerRef.current = window.setTimeout(() => {
      setPendingAction(null);
      onEditRequest();
    }, 300);
  };

  const handleAsk = () => {
    if (pendingAction) return;
    if (prefersReducedMotion) {
      onAskQuestions();
      return;
    }
    setPendingAction('next');
    timerRef.current = window.setTimeout(() => {
      setPendingAction(null);
      onAskQuestions();
    }, 420);
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <motion.button
        type="button"
        aria-label="Edit request"
        onClick={handleBack}
        disabled={pendingAction !== null}
        data-interactive-motion-surface=""
        animate={
          pendingAction === 'back'
            ? { x: -12, scale: 0.96, opacity: 0.45 }
            : { x: 0, scale: 1, opacity: 1 }
        }
        whileHover={pendingAction || prefersReducedMotion ? undefined : { x: -2 }}
        whileTap={pendingAction || prefersReducedMotion ? undefined : { scale: 0.97 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        className="group relative inline-flex h-11 shrink-0 items-center gap-2 overflow-hidden whitespace-nowrap rounded-full border border-[#14352A]/18 bg-[#EFE6D0]/75 px-5 text-sm font-medium text-[#14352A] shadow-xs transition-colors hover:border-[#14352A]/35 hover:bg-[#EFE6D0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4D3A] disabled:cursor-default"
      >
        {pendingAction === 'back' && !prefersReducedMotion && (
          <motion.span
            aria-hidden="true"
            initial={{ x: '100%', opacity: 0.4 }}
            animate={{ x: '-100%', opacity: 0 }}
            transition={{ duration: 0.32, ease: 'easeInOut' }}
            className="pointer-events-none absolute inset-0 bg-gradient-to-l from-[#14352A]/12 via-[#14352A]/6 to-transparent"
          />
        )}

        <motion.span
          animate={
            pendingAction === 'back'
              ? { x: -18, opacity: 0 }
              : { x: 0, opacity: 1 }
          }
          transition={{ duration: 0.24, ease: 'easeIn' }}
          className="inline-flex items-center"
        >
          <ArrowLeft className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-1" />
        </motion.span>

        <motion.span
          animate={
            pendingAction === 'back'
              ? { x: -6, opacity: 0.7 }
              : { x: 0, opacity: 1 }
          }
          transition={{ duration: 0.24 }}
        >
          Edit request
        </motion.span>
      </motion.button>

      <div className="relative inline-flex overflow-visible">
        <AnimatePresence>
          {pendingAction === 'next' &&
            !prefersReducedMotion &&
            QUESTION_SPARKS.map((spark) => (
              <motion.span
                key={spark.id}
                aria-hidden="true"
                initial={{ opacity: 0, x: 0, y: 4, scale: 0.4, rotate: 0 }}
                animate={{
                  opacity: [0, 1, 1, 0],
                  x: spark.x,
                  y: spark.y,
                  scale: [0.4, 1.2, 1.05, 0.9],
                  rotate: spark.rotate,
                }}
                transition={{
                  duration: 0.44,
                  delay: spark.delay,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className={`pointer-events-none absolute right-8 top-0 z-20 select-none font-display font-bold italic ${spark.size} ${spark.color}`}
              >
                ?
              </motion.span>
            ))}
        </AnimatePresence>

        <motion.button
          type="button"
          aria-label={continueLabel}
          onClick={handleAsk}
          disabled={pendingAction !== null}
          data-interactive-motion-surface=""
          whileHover={pendingAction || prefersReducedMotion ? undefined : { y: -1 }}
          whileTap={pendingAction || prefersReducedMotion ? undefined : { scale: 0.97 }}
          transition={{ duration: 0.2 }}
          className="group relative inline-flex h-11 shrink-0 items-center gap-2.5 overflow-hidden whitespace-nowrap rounded-full bg-[#FF6F59] px-6 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#f26049] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4D3A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F7F1E3] disabled:cursor-default"
        >
          {pendingAction === 'next' && !prefersReducedMotion && (
            <motion.span
              aria-hidden="true"
              initial={{ scale: 0.2, opacity: 0.55 }}
              animate={{ scale: 3.2, opacity: 0 }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
              className="pointer-events-none absolute right-6 h-12 w-12 rounded-full bg-[#F7F1E3]/35"
            />
          )}

          <span className="relative z-10">{continueLabel}</span>

          <span className="relative z-10 inline-flex h-6 w-6 items-center justify-center">
            <AnimatePresence mode="wait" initial={false}>
              {pendingAction === 'next' ? (
                <motion.span
                  key="question-mark"
                  initial={
                    prefersReducedMotion
                      ? false
                      : { scale: 0.35, rotate: -35, opacity: 0 }
                  }
                  animate={{ scale: 1.1, rotate: 0, opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 18 }}
                  className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#F7F1E3] font-display text-sm font-bold text-[#FF6F59] shadow-xs"
                >
                  ?
                </motion.span>
              ) : (
                <motion.span
                  key="arrow-right"
                  initial={prefersReducedMotion ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ x: 8, opacity: 0, scale: 0.7 }}
                  transition={{ duration: 0.14 }}
                  className="inline-flex items-center justify-center"
                >
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </motion.span>
              )}
            </AnimatePresence>
          </span>
        </motion.button>
      </div>
    </div>
  );
}
