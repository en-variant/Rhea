"use client";

/**
 * StatusFlag: animated "To be confirmed" / "From your words" flag for the Review step.
 *
 *  kind="tbc"        coral/red flag. Idle: a soft pulse asks for attention.
 *                    Click: a "?" stamp wobbles in, a ripple goes out, a hand-drawn
 *                    squiggle underlines the label and a handwritten note opens.
 *  kind="confirmed"  green flag. Click: the check mark draws itself, sparks burst
 *                    out and a "this came from you" note opens.
 *
 * "Missing" is intentionally NOT handled here. Keep your existing Missing badge.
 *
 * Needs only react + framer-motion + Tailwind.
 * If the note is clipped by a parent with overflow-hidden, remove that overflow
 * or render the note through a portal.
 */

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useId, useRef, useState } from "react";

export type FlagKind = "tbc" | "confirmed";

type StatusFlagProps = {
  kind: FlagKind;
  /** Override the default label. */
  label?: string;
  /** Override the note that opens on click. */
  note?: string;
  /** Mark shown inside the red stamp. */
  mark?: "?" | "!";
  className?: string;
  onToggle?: (open: boolean) => void;
};

const HAND = "var(--font-caveat, Caveat), cursive";
const MONO = "var(--font-jetbrains-mono, 'JetBrains Mono'), monospace";

const THEME = {
  tbc: {
    label: "To be confirmed",
    note: "Not confirmed yet. Rhea could not find this in your words, so check it before it goes into the brief.",
    heading: "Needs your word",
    ink: "#B3321F",
    bg: "#FFE7E1",
    edge: "#FF6F59",
    glow: "rgba(255,111,89,0.40)",
  },
  confirmed: {
    label: "From your words",
    note: "Confirmed. This comes straight from what you wrote.",
    heading: "Locked in",
    ink: "#1F4D3A",
    bg: "#E2F1E7",
    edge: "#2F9E63",
    glow: "rgba(47,158,99,0.40)",
  },
} as const;

const SPARKS = 10;

export function StatusFlag({
  kind,
  label,
  note,
  mark = "?",
  className = "",
  onToggle,
}: StatusFlagProps) {
  const t = THEME[kind];
  const reduce = !!useReducedMotion();
  const [open, setOpen] = useState(false);
  const [burst, setBurst] = useState(0); // bump to replay the animations
  const rootRef = useRef<HTMLSpanElement>(null);
  const noteId = useId();

  function toggle() {
    const next = !open;
    setOpen(next);
    setBurst((b) => b + 1);
    onToggle?.(next);
  }

  // Close the note on outside click / Escape.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <span ref={rootRef} className={`relative inline-block ${className}`}>
      <motion.button
        type="button"
        data-status-flag={kind}
        aria-expanded={open}
        aria-controls={noteId}
        // Stop the click here so a parent card (hover/select handlers) cannot swallow it.
        onClick={(e) => {
          e.stopPropagation();
          toggle();
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") e.stopPropagation();
        }}
        whileHover={reduce ? undefined : { y: -1.5, rotate: kind === "tbc" ? -1.5 : 1.5 }}
        whileTap={reduce ? undefined : { scale: 0.93 }}
        className="pointer-events-auto relative z-10 inline-flex cursor-pointer items-center gap-2 rounded-full border py-1 pl-1.5 pr-3 text-[12px] font-semibold tracking-[0.02em] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        style={{
          background: t.bg,
          color: t.ink,
          borderColor: t.edge,
          outlineColor: t.edge,
          fontFamily: MONO,
          boxShadow: open ? `0 6px 18px ${t.glow}` : `0 1px 0 ${t.edge}`,
        }}
      >
        <span className="relative grid h-5 w-5 place-items-center">
          {kind === "tbc" && !reduce && !open && (
            <motion.span
              aria-hidden
              className="absolute inset-0 rounded-full"
              style={{ background: t.edge }}
              animate={{ scale: [1, 1.9], opacity: [0.45, 0] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }}
            />
          )}

          {kind === "tbc" ? (
            <MarkStamp key={`m${burst}`} mark={mark} color={t.edge} reduce={reduce} />
          ) : (
            <CheckDraw key={`c${burst}`} color={t.edge} reduce={reduce} />
          )}

          {burst > 0 && !reduce && <Burst key={`b${burst}`} color={t.edge} />}
        </span>

        <span className="relative">
          {label ?? t.label}
          {kind === "tbc" && (
            <svg
              aria-hidden
              viewBox="0 0 100 6"
              preserveAspectRatio="none"
              className="pointer-events-none absolute -bottom-1 left-0 h-1.5 w-full overflow-visible"
            >
              <motion.path
                key={`u${burst}`}
                d="M0 3 Q 6 0 12 3 T 24 3 T 36 3 T 48 3 T 60 3 T 72 3 T 84 3 T 100 3"
                fill="none"
                stroke={t.edge}
                strokeWidth={1.6}
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
                initial={{ pathLength: reduce ? 1 : 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.6, delay: 0.1, ease: "easeInOut" }}
              />
            </svg>
          )}
        </span>
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            id={noteId}
            role="status"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.92, rotate: -3 }}
            animate={
              reduce
                ? { opacity: 1 }
                : { opacity: 1, y: 0, scale: 1, rotate: kind === "tbc" ? -1.2 : 1 }
            }
            exit={{ opacity: 0, y: -4, scale: 0.96, transition: { duration: 0.15 } }}
            transition={{ type: "spring", stiffness: 420, damping: 24 }}
            className="absolute left-0 top-full z-30 mt-2 w-60 rounded-lg border-2 border-dashed px-3 py-2 text-[18px] leading-snug"
            style={{
              background: "#FFFBF0",
              borderColor: t.edge,
              color: "#2A2A24",
              fontFamily: HAND,
              transformOrigin: "top left",
              boxShadow: "3px 3px 0 0 rgba(31,77,58,0.18)",
            }}
          >
            <span
              className="mb-0.5 block text-[11px] font-semibold"
              style={{ color: t.ink, fontFamily: MONO }}
            >
              {t.heading}
            </span>
            {note ?? t.note}
          </motion.div>
        )}
      </AnimatePresence>
    </span>
  );
}

/* ---------- pieces ---------- */

function MarkStamp({ mark, color, reduce }: { mark: string; color: string; reduce: boolean }) {
  return (
    <motion.span
      aria-hidden
      className="relative grid h-5 w-5 place-items-center rounded-full text-[12px] font-bold leading-none text-white"
      style={{ background: color, fontFamily: MONO }}
      initial={reduce ? false : { scale: 0.2, rotate: -40, opacity: 0 }}
      animate={
        reduce ? undefined : { scale: [0.2, 1.35, 0.95, 1], rotate: [-40, 14, -8, 0], opacity: 1 }
      }
      transition={{ duration: 0.6, ease: "easeOut" }}
    >
      {mark}
    </motion.span>
  );
}

function CheckDraw({ color, reduce }: { color: string; reduce: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="relative h-5 w-5" aria-hidden>
      <motion.circle
        cx="12"
        cy="12"
        r="10"
        fill={color}
        style={{ transformBox: "fill-box", transformOrigin: "center" }}
        initial={reduce ? false : { scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", stiffness: 380, damping: 18 }}
      />
      <motion.path
        d="M7 12.5l3.2 3.2L17 8.8"
        fill="none"
        stroke="#fff"
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={reduce ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ delay: 0.15, duration: 0.35, ease: "easeOut" }}
      />
    </svg>
  );
}

function Burst({ color }: { color: string }) {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0">
      <motion.span
        className="absolute inset-0 rounded-full border-2"
        style={{ borderColor: color }}
        initial={{ scale: 1, opacity: 0.7 }}
        animate={{ scale: 2.8, opacity: 0 }}
        transition={{ duration: 0.7, ease: "easeOut" }}
      />
      {Array.from({ length: SPARKS }).map((_, i) => {
        const a = (i / SPARKS) * Math.PI * 2;
        return (
          <motion.span
            key={i}
            className="absolute left-1/2 top-1/2 -ml-0.5 -mt-0.5 h-1 w-1 rounded-full"
            style={{ background: i % 2 ? color : "#D9A441" }}
            initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
            animate={{
              x: Math.cos(a) * 24,
              y: Math.sin(a) * 24,
              scale: [0, 1.2, 0],
              opacity: [1, 1, 0],
            }}
            transition={{ duration: 0.65, ease: "easeOut" }}
          />
        );
      })}
    </span>
  );
}
