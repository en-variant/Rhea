'use client';

import { motion, useReducedMotion } from 'framer-motion';
import type { Label } from '@/lib/schemas';

interface HighlightSweepProps {
  text: string;
  label: Label;
  ariaLabel?: string;
  ariaDescribedBy?: string;
  isActive: boolean;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
  onMouseMove: (e: React.MouseEvent<HTMLSpanElement>) => void;
  onFocus: (e: React.FocusEvent<HTMLSpanElement>) => void;
  onBlur: () => void;
}

const HIGHLIGHT_CLASSES: Record<Label, { base: string; active: string; sweep: string }> = {
  confirmed: {
    base: 'bg-forest/15 border-b-2 border-solid border-forest text-forestDeep',
    active: 'bg-forest/30 ring-2 ring-forest/50',
    sweep: 'bg-forest/20',
  },
  unclear: {
    base: 'bg-gold/25 border-b-2 border-gold wavy-underline text-forestDeep',
    active: 'bg-gold/45 ring-2 ring-gold/70',
    sweep: 'bg-gold/30',
  },
  missing: {
    base: 'bg-coral/20 border-b-2 border-dashed border-coral text-forestDeep',
    active: 'bg-coral/35 ring-2 ring-coral/60',
    sweep: 'bg-coral/25',
  },
};

export function HighlightSweep({
  text,
  label,
  ariaLabel,
  ariaDescribedBy,
  isActive,
  onMouseEnter,
  onMouseLeave,
  onMouseMove,
  onFocus,
  onBlur,
}: HighlightSweepProps) {
  const prefersReduced = useReducedMotion();
  const styles = HIGHLIGHT_CLASSES[label];

  return (
    <span
      tabIndex={0}
      role="mark"
      aria-label={ariaLabel}
      aria-describedby={ariaDescribedBy}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      onMouseMove={onMouseMove}
      onFocus={onFocus}
      onBlur={onBlur}
      className={`relative isolate inline box-decoration-clone rounded px-1 py-0.5 transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest ${styles.base} ${
        isActive ? styles.active : ''
      }`}
    >
      {!prefersReduced && (
        <motion.span
          aria-hidden="true"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: isActive ? 1 : 0.92 }}
          transition={{ duration: 0.32, ease: 'easeOut' }}
          style={{ transformOrigin: 'left center' }}
          className={`pointer-events-none absolute inset-0 rounded z-0 ${styles.sweep}`}
        />
      )}
      <span className="relative z-10">{text}</span>
    </span>
  );
}
