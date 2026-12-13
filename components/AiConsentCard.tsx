'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import Link from 'next/link';

interface AiConsentCardProps {
  onAskAi: () => void;
  onDecline: () => void;
  onReadPrivacy?: () => void;
}

const VOICE_BARS = [
  { id: 'b1', minH: 6, maxH: 13, delay: 0 },
  { id: 'b2', minH: 10, maxH: 22, delay: 0.14 },
  { id: 'b3', minH: 14, maxH: 28, delay: 0.28 },
  { id: 'b4', minH: 10, maxH: 21, delay: 0.42 },
  { id: 'b5', minH: 6, maxH: 13, delay: 0.56 },
] as const;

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
    timerRef.current = window.setTimeout(onAskAi, 240);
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
              {!prefersReducedMotion && (
                <motion.span
                  aria-hidden="true"
                  animate={{ scale: [1, 1.12, 1], opacity: [0.3, 0.55, 0.3] }}
                  transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
                  className="pointer-events-none absolute -inset-2 rounded-full bg-[radial-gradient(circle,rgba(217,164,65,0.28),rgba(255,111,89,0.14),rgba(31,77,58,0.12),transparent_72%)] blur-xs"
                />
              )}

              {clicked && !prefersReducedMotion && (
                <motion.span
                  aria-hidden="true"
                  initial={{ scale: 0.9, opacity: 0.75 }}
                  animate={{ scale: 1.7, opacity: 0 }}
                  transition={{ duration: 0.45, ease: 'easeOut' }}
                  className="pointer-events-none absolute inset-0 rounded-full border-2 border-[#D9A441]"
                />
              )}

              <div className="relative h-full w-full overflow-hidden rounded-full border border-[#F7F1E3]/30 bg-[#14352A] shadow-[0_10px_24px_-6px_rgba(20,53,42,0.45),inset_0_0_18px_rgba(10,28,22,0.75)] transition-transform duration-300 group-hover:scale-105">
                <motion.div
                  aria-hidden="true"
                  animate={prefersReducedMotion
                    ? undefined
                    : { rotate: [0, 360], scale: [1, 1.12, 0.96, 1] }}
                  transition={{
                    rotate: { duration: 11, repeat: Infinity, ease: 'linear' },
                    scale: { duration: 5.5, repeat: Infinity, ease: 'easeInOut' },
                  }}
                  className="absolute -inset-4 rounded-full bg-[radial-gradient(circle_at_30%_30%,rgba(68,143,108,0.85),transparent_55%),radial-gradient(circle_at_75%_70%,rgba(31,77,58,0.95),transparent_60%)] blur-sm"
                />

                <motion.div
                  aria-hidden="true"
                  animate={prefersReducedMotion
                    ? undefined
                    : { rotate: [360, 0], x: [-4, 6, -4], y: [4, -5, 4] }}
                  transition={{
                    rotate: { duration: 9, repeat: Infinity, ease: 'linear' },
                    x: { duration: 4.5, repeat: Infinity, ease: 'easeInOut' },
                    y: { duration: 5.2, repeat: Infinity, ease: 'easeInOut' },
                  }}
                  className="absolute -inset-3 rounded-full bg-[radial-gradient(circle_at_68%_28%,rgba(217,164,65,0.68),transparent_48%)] blur-xs mix-blend-screen"
                />

                <motion.div
                  aria-hidden="true"
                  animate={prefersReducedMotion
                    ? undefined
                    : { x: [5, -6, 5], y: [-4, 5, -4], scale: [0.95, 1.1, 0.95] }}
                  transition={{ duration: 6.2, repeat: Infinity, ease: 'easeInOut' }}
                  className="absolute -inset-2 rounded-full bg-[radial-gradient(circle_at_28%_72%,rgba(255,111,89,0.52),transparent_45%),radial-gradient(circle_at_45%_40%,rgba(247,241,227,0.22),transparent_42%)] blur-xs"
                />

                <motion.svg
                  viewBox="0 0 80 80"
                  fill="none"
                  aria-hidden="true"
                  animate={prefersReducedMotion ? undefined : { rotate: 360 }}
                  transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
                  className="pointer-events-none absolute inset-0 h-full w-full opacity-45 transition-opacity duration-300 group-hover:opacity-75"
                >
                  <ellipse
                    cx="40"
                    cy="40"
                    rx="30"
                    ry="13"
                    transform="rotate(-24 40 40)"
                    stroke="#F7F1E3"
                    strokeWidth="0.9"
                    strokeOpacity="0.45"
                  />
                  <ellipse
                    cx="40"
                    cy="40"
                    rx="30"
                    ry="13"
                    transform="rotate(34 40 40)"
                    stroke="#D9A441"
                    strokeWidth="0.9"
                    strokeOpacity="0.55"
                  />
                </motion.svg>

                <div
                  aria-hidden="true"
                  className="relative z-10 flex h-full w-full items-center justify-center gap-1"
                >
                  {VOICE_BARS.map((bar) => (
                    <motion.span
                      key={bar.id}
                      animate={prefersReducedMotion
                        ? { height: bar.minH + 4 }
                        : { height: [bar.minH, bar.maxH, bar.minH + 2, bar.minH] }}
                      transition={{
                        duration: 1.5,
                        delay: bar.delay,
                        repeat: prefersReducedMotion ? 0 : Infinity,
                        ease: 'easeInOut',
                      }}
                      className="w-[3px] rounded-full bg-[#F7F1E3]/90 shadow-[0_0_8px_rgba(247,241,227,0.45)] transition-colors duration-200 group-hover:bg-[#FFF9EB]"
                    />
                  ))}
                  <motion.span
                    aria-hidden="true"
                    animate={prefersReducedMotion ? undefined : { scale: [0.8, 1.15, 0.8], opacity: [0.7, 1, 0.7] }}
                    transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
                    className="absolute ml-10 mt-[-18px] h-1.5 w-1.5 rounded-full bg-[#D9A441]"
                  />
                </div>

                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-1 rounded-full bg-[radial-gradient(circle_at_30%_18%,rgba(247,241,227,0.36),transparent_48%)]"
                />
              </div>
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
