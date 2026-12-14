'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import Link from 'next/link';

interface AiConsentCardProps {
  onAskAi: () => void;
  onDecline: () => void;
  onReadPrivacy?: () => void;
}

export function AiConsentCard({
  onAskAi,
  onDecline,
  onReadPrivacy,
}: AiConsentCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const [clicked, setClicked] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
  }, []);

  const handleAccept = () => {
    if (clicked) return;
    setClicked(true);
    if (prefersReducedMotion) {
      onAskAi();
      return;
    }
    timerRef.current = window.setTimeout(onAskAi, 260);
  };

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#14352A]/12 bg-[#EFE6D0]/60 px-6 py-5 shadow-xs">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-[radial-gradient(circle,rgba(217,164,65,0.16)_0%,rgba(31,77,58,0.06)_52%,transparent_74%)]"
      />

      <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="max-w-xl space-y-2">
          <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#1F4D3A]">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#D9A441]" />
            Optional AI Assist
          </div>

          <p className="text-sm leading-relaxed text-[#14352A]/90">
            Get a few extra questions about your business? If an AI service is configured,
            your request is sent with emails and phone numbers hidden. Otherwise, Rhea offers
            offline suggestions.
          </p>

          <div>
            {onReadPrivacy ? (
              <button
                type="button"
                onClick={onReadPrivacy}
                className="rounded-xs text-xs font-medium text-[#14352A]/80 underline decoration-[#14352A]/35 underline-offset-4 transition-colors hover:text-[#1F4D3A] hover:decoration-[#1F4D3A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4D3A]"
              >
                Read the AI privacy notice
              </button>
            ) : (
              <Link
                href="/privacy"
                className="rounded-xs text-xs font-medium text-[#14352A]/80 underline decoration-[#14352A]/35 underline-offset-4 transition-colors hover:text-[#1F4D3A] hover:decoration-[#1F4D3A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4D3A]"
              >
                Read the AI privacy notice
              </Link>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-5 self-start sm:self-center">
          <button
            type="button"
            onClick={onDecline}
            className="inline-flex h-9 shrink-0 items-center whitespace-nowrap self-center rounded-full border border-[#14352A]/15 bg-[#F7F1E3]/90 px-4 text-xs font-medium text-[#14352A]/80 transition-colors hover:border-[#14352A]/30 hover:bg-[#F7F1E3] hover:text-[#14352A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4D3A]"
          >
            No thanks
          </button>

          <motion.button
            type="button"
            onClick={handleAccept}
            disabled={clicked}
            aria-label="Use AI to generate extra questions"
            whileHover={prefersReducedMotion ? undefined : { y: -2 }}
            whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 360, damping: 24 }}
            className="group flex shrink-0 flex-col items-center gap-2 rounded-2xl p-1 disabled:cursor-wait focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4D3A] focus-visible:ring-offset-4 focus-visible:ring-offset-[#F7F1E3]"
          >
            <div className="relative flex h-[78px] w-[78px] items-center justify-center">
              {/* Soft warm halo */}
              {!prefersReducedMotion && (
                <motion.span
                  aria-hidden="true"
                  animate={{ scale: [1, 1.07, 1], opacity: [0.35, 0.58, 0.35] }}
                  transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
                  className="pointer-events-none absolute -inset-1.5 rounded-full bg-[radial-gradient(circle,rgba(217,164,65,0.26),rgba(31,77,58,0.12),transparent_72%)]"
                />
              )}

              {/* Click pulse ring */}
              {clicked && !prefersReducedMotion && (
                <motion.span
                  aria-hidden="true"
                  initial={{ scale: 0.9, opacity: 0.8 }}
                  animate={{ scale: 1.55, opacity: 0 }}
                  transition={{ duration: 0.4, ease: 'easeOut' }}
                  className="pointer-events-none absolute inset-0 rounded-full border-2 border-[#D9A441]"
                />
              )}

              {/* Warm circular editorial seal */}
              <motion.div
                whileHover={prefersReducedMotion ? undefined : { scale: 1.05 }}
                transition={{ type: 'spring', stiffness: 380, damping: 24 }}
                className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-full border border-[#D9A441]/45 bg-[#14352A] shadow-[0_10px_22px_-8px_rgba(20,53,42,0.45)]"
              >
                {/* Back stacked question card */}
                <motion.div
                  aria-hidden="true"
                  animate={
                    prefersReducedMotion
                      ? undefined
                      : clicked
                        ? { rotate: -14, x: -4, y: -3 }
                        : { rotate: [-6, -9, -6], x: [-2, -3, -2] }
                  }
                  whileHover={prefersReducedMotion ? undefined : { rotate: -12, x: -5, y: -4 }}
                  transition={
                    clicked
                      ? { duration: 0.24, ease: 'easeOut' }
                      : { duration: 4, repeat: Infinity, ease: 'easeInOut' }
                  }
                  className="absolute h-10 w-9 rounded-lg border border-[#F7F1E3]/25 bg-[#1F4D3A] shadow-xs"
                />

                {/* Front question card */}
                <motion.div
                  aria-hidden="true"
                  animate={
                    prefersReducedMotion
                      ? undefined
                      : clicked
                        ? { scale: [1, 1.12, 1.04], rotate: 4, y: -2 }
                        : { y: [0, -1.5, 0], rotate: [2, 4, 2] }
                  }
                  whileHover={prefersReducedMotion ? undefined : { y: -3, rotate: 7, scale: 1.03 }}
                  transition={
                    clicked
                      ? { duration: 0.26, ease: [0.22, 1, 0.36, 1] }
                      : { duration: 3.2, repeat: Infinity, ease: 'easeInOut' }
                  }
                  className="relative z-10 flex h-11 w-10 flex-col justify-between rounded-lg border border-[#D9A441]/55 bg-[#FBF8F1] p-1.5 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display text-xs font-bold leading-none text-[#1F4D3A]">?</span>
                    <motion.span
                      animate={
                        prefersReducedMotion
                          ? undefined
                          : { scale: [0.85, 1.25, 0.85], opacity: [0.7, 1, 0.7] }
                      }
                      transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                      className="text-[9px] leading-none text-[#D9A441]"
                    >
                      ✦
                    </motion.span>
                  </div>

                  <div className="space-y-1">
                    <motion.span
                      animate={
                        prefersReducedMotion
                          ? { scaleX: 1 }
                          : clicked
                            ? { scaleX: 1 }
                            : { scaleX: [0.45, 1, 1, 0.45] }
                      }
                      transition={{ duration: 2.6, repeat: prefersReducedMotion ? 0 : Infinity, ease: 'easeInOut' }}
                      className="block h-[2.5px] w-full origin-left rounded-full bg-[#14352A]/75"
                    />
                    <motion.span
                      animate={
                        prefersReducedMotion
                          ? { scaleX: 0.75 }
                          : clicked
                            ? { scaleX: 0.85 }
                            : { scaleX: [0.2, 0.8, 0.8, 0.2] }
                      }
                      transition={{ duration: 2.6, delay: 0.2, repeat: prefersReducedMotion ? 0 : Infinity, ease: 'easeInOut' }}
                      className="block h-[2.5px] w-full origin-left rounded-full bg-[#1F4D3A]/45"
                    />
                    <motion.span
                      animate={
                        prefersReducedMotion
                          ? { scaleX: 0.55 }
                          : clicked
                            ? { scaleX: 0.65 }
                            : { scaleX: [0.15, 0.55, 0.55, 0.15] }
                      }
                      transition={{ duration: 2.6, delay: 0.4, repeat: prefersReducedMotion ? 0 : Infinity, ease: 'easeInOut' }}
                      className="block h-[2.5px] w-full origin-left rounded-full bg-[#D9A441]/80"
                    />
                  </div>
                </motion.div>
              </motion.div>
            </div>

            <span className="font-mono text-xs font-semibold tracking-wide text-[#14352A] transition-colors group-hover:text-[#1F4D3A]">
              Use AI
            </span>
          </motion.button>
        </div>
      </div>
    </div>
  );
}
