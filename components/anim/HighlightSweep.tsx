'use client';

import { motion } from 'framer-motion';
import type { Label } from '@/lib/schemas';
import { motionDuration, motionEase, useMotionOk } from '@/lib/motion';

interface HighlightSweepProps {
  text: string;
  id: string;
  controls: string;
  overlapping?: boolean;
  onActivate: () => void;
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
  id,
  controls,
  overlapping = false,
  onActivate,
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
  const motionOk = useMotionOk();
  const styles = HIGHLIGHT_CLASSES[label];

  return (
    <span
      id={id}
      tabIndex={0}
      role="button"
      aria-controls={controls}
      onClick={onActivate}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onActivate();
        }
      }}
      aria-label={ariaLabel}
      aria-describedby={ariaDescribedBy}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      onMouseMove={onMouseMove}
      onFocus={onFocus}
      onBlur={onBlur}
      className={`relative isolate inline box-decoration-clone rounded py-0.5 transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest ${styles.base} ${
        isActive ? styles.active : ''
      } ${overlapping ? 'decoration-double underline underline-offset-4' : ''} scroll-mt-40`}
    >
      {isActive && (
        motionOk ? (
        <motion.span
          aria-hidden="true"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: motionDuration.base, ease: motionEase.standard }}
          style={{ transformOrigin: 'left center' }}
          className={`pointer-events-none absolute inset-0 rounded z-0 ${styles.sweep}`}
        />
        ) : <span aria-hidden="true" className={`pointer-events-none absolute inset-0 rounded z-0 ${styles.sweep}`} />
      )}
      <span className="relative z-10">{text}</span>
    </span>
  );
}
