"use client";

/**
 * BriefKit: paper-note building blocks for the Brief step.
 *
 *  <BriefCard>   a sheet of paper with a strip of tape, a handwritten margin note,
 *                and a title that gets an ink underline. Cards "land" on the desk once
 *                when the page opens (use `order` to stagger them). No hover or scroll
 *                effects, so the page stays calm.
 *  <BriefPoint>  one line inside a card with the same language as the Review step:
 *                  confirmed = green check, tbc = coral "?", missing = dashed gold ring.
 *
 * Needs only react + framer-motion + Tailwind. Does not use the .paper-card class on
 * purpose, because the global InteractiveEffects script treats that class as a button.
 */

import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";

const DISPLAY = "var(--font-fraunces, Fraunces), Georgia, serif";
const HAND = "var(--font-caveat, Caveat), cursive";
const MONO = "var(--font-jetbrains-mono, 'JetBrains Mono'), monospace";

export type BriefTone = "cream" | "forest" | "coral" | "gold";

const TONES: Record<
  BriefTone,
  { bg: string; ink: string; muted: string; edge: string; tape: string; grain: string }
> = {
  cream: {
    bg: "#FFFBF0",
    ink: "#1F2A24",
    muted: "#5C6B62",
    edge: "#E4D8BC",
    tape: "rgba(217,164,65,0.55)",
    grain: "rgba(0,0,0,0.035)",
  },
  forest: {
    bg: "#1F4D3A",
    ink: "#F7F1E3",
    muted: "#BFD3C6",
    edge: "#163829",
    tape: "rgba(255,111,89,0.80)",
    grain: "rgba(255,255,255,0.05)",
  },
  coral: {
    bg: "#FFE9E3",
    ink: "#3A1F1A",
    muted: "#8A4B3F",
    edge: "#F5C2B7",
    tape: "rgba(31,77,58,0.45)",
    grain: "rgba(0,0,0,0.03)",
  },
  gold: {
    bg: "#FBF0D2",
    ink: "#2F2A18",
    muted: "#7A6A35",
    edge: "#E8D39A",
    tape: "rgba(255,111,89,0.55)",
    grain: "rgba(0,0,0,0.03)",
  },
};

type BriefCardProps = {
  title: string;
  /** Handwritten margin note under the title, e.g. "this is what you told me". */
  note?: string;
  tone?: BriefTone;
  /** Resting rotation in degrees. Keep between -2 and 2. */
  tilt?: number;
  /** Landing order: 0 lands first, 1 next, and so on. */
  order?: number;
  className?: string;
  children: ReactNode;
};

export function BriefCard({
  title,
  note,
  tone = "cream",
  tilt = 0,
  order = 0,
  className = "",
  children,
}: BriefCardProps) {
  const reduce = !!useReducedMotion();
  const c = TONES[tone];
  const delay = order * 0.12;
  const lift = tilt >= 0 ? 3 : -3;

  return (
    <motion.section
      initial={
        reduce
          ? { opacity: 1, y: 0, rotate: tilt }
          : { opacity: 0, y: -28, rotate: tilt + lift, scale: 1.02 }
      }
      animate={{ opacity: 1, y: 0, rotate: tilt, scale: 1 }}
      transition={{ type: "spring", stiffness: 170, damping: 15, delay }}
      className={`relative rounded-[6px] border px-6 pb-6 pt-8 ${className}`}
      style={{
        background: c.bg,
        color: c.ink,
        borderColor: c.edge,
        backgroundImage: `radial-gradient(${c.grain} 1px, transparent 1px)`,
        backgroundSize: "6px 6px",
        boxShadow: `5px 6px 0 0 ${c.edge}`,
      }}
    >
      {/* tape */}
      <span
        aria-hidden
        className="absolute -top-3 left-8 h-6 w-20 -rotate-3"
        style={{
          background: c.tape,
          clipPath: "polygon(3% 0, 100% 6%, 97% 100%, 0 94%)",
        }}
      />

      <h3
        className="relative inline-block text-2xl font-semibold leading-tight"
        style={{ fontFamily: DISPLAY }}
      >
        {title}
        <svg
          aria-hidden
          viewBox="0 0 200 10"
          preserveAspectRatio="none"
          className="absolute -bottom-2 left-0 h-2.5 w-full overflow-visible"
        >
          <motion.path
            d="M2 6 C 40 1, 80 9, 120 4 S 180 3, 198 6"
            fill="none"
            stroke="#FF6F59"
            strokeWidth={2.5}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            initial={{ pathLength: reduce ? 1 : 0 }}
            animate={{ pathLength: 1 }}
            transition={{ delay: delay + 0.45, duration: 0.7, ease: "easeInOut" }}
          />
        </svg>
      </h3>

      {note && (
        <p
          className="mt-3 text-xl leading-tight"
          style={{ fontFamily: HAND, color: c.muted, transform: "rotate(-1.5deg)" }}
        >
          {note}
        </p>
      )}

      <div className="mt-4">{children}</div>

      {/* folded corner */}
      <span
        aria-hidden
        className="absolute bottom-0 right-0 h-5 w-5"
        style={{ background: `linear-gradient(135deg, transparent 50%, ${c.edge} 50%)` }}
      />
    </motion.section>
  );
}

/* ------------------------------------------------------------------ */

export type PointKind = "confirmed" | "tbc" | "missing";

const POINT_LABEL: Record<PointKind, string> = {
  confirmed: "From your words",
  tbc: "To be confirmed",
  missing: "Missing",
};

type BriefPointProps = {
  kind?: PointKind;
  /** Show the small status text after the line. */
  showLabel?: boolean;
  /** Same `order` as the card it sits in, plus its position, e.g. order={card}+i*0.5 */
  order?: number;
  children: ReactNode;
};

export function BriefPoint({ kind = "confirmed", showLabel = false, order = 0, children }: BriefPointProps) {
  const reduce = !!useReducedMotion();
  const delay = order * 0.12 + 0.25;

  return (
    <motion.div
      className="flex items-start gap-3 py-1.5"
      initial={reduce ? false : { opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay, duration: 0.3, ease: "easeOut" }}
    >
      <PointIcon kind={kind} delay={delay + 0.1} reduce={reduce} />
      <p className="min-w-0 flex-1 text-[15px] leading-relaxed">
        {children}
        {showLabel && (
          <span
            className="ml-2 text-[12px]"
            style={{
              fontFamily: MONO,
              color: kind === "tbc" ? "#B3321F" : kind === "confirmed" ? "#2F7A57" : "#8A6A1C",
            }}
          >
            {POINT_LABEL[kind]}
          </span>
        )}
      </p>
    </motion.div>
  );
}

function PointIcon({ kind, delay, reduce }: { kind: PointKind; delay: number; reduce: boolean }) {
  if (kind === "confirmed") {
    return (
      <svg viewBox="0 0 24 24" className="mt-0.5 h-5 w-5 shrink-0" aria-hidden>
        <motion.circle
          cx="12"
          cy="12"
          r="10"
          fill="#2F9E63"
          style={{ transformBox: "fill-box", transformOrigin: "center" }}
          initial={reduce ? false : { scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay, type: "spring", stiffness: 380, damping: 16 }}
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
          transition={{ delay: delay + 0.15, duration: 0.3, ease: "easeOut" }}
        />
      </svg>
    );
  }

  if (kind === "tbc") {
    return (
      <motion.span
        aria-hidden
        className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-[12px] font-bold leading-none text-white"
        style={{ background: "#FF6F59", fontFamily: MONO }}
        initial={reduce ? false : { scale: 0.3, rotate: -30, opacity: 0 }}
        animate={reduce ? undefined : { scale: 1, rotate: [-30, 12, -6, 0], opacity: 1 }}
        transition={{ delay, duration: 0.5, ease: "easeOut" }}
      >
        ?
      </motion.span>
    );
  }

  return (
    <span
      aria-hidden
      className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 border-dashed text-[12px] leading-none"
      style={{ borderColor: "#D9A441", color: "#9A7420" }}
    >
      &ndash;
    </span>
  );
}
