'use client';

import {
  useEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

export type SemanticActionKind =
  | 'try'
  | 'more'
  | 'more-vertical'
  | 'more-section'
  | 'more-looks'
  | 'suggest'
  | 'compare'
  | 'download'
  | 'move-up'
  | 'move-down'
  | 'rename'
  | 'add-page'
  | 'reset'
  | 'skip'
  | 'go'
  | 'back'
  | 'fix'
  | 'undo'
  | 'redo'
  | 'help';

type Variant = 'primary' | 'secondary' | 'ghost' | 'link' | 'coral' | 'cream';

const VARIANT_STYLES: Record<Variant, string> = {
  primary: 'border border-forest bg-forest text-cream hover:bg-forestDeep shadow-xs',
  secondary: 'border border-forest/25 bg-cream text-forestDeep hover:border-forest hover:bg-creamSoft/70',
  ghost: 'border border-transparent bg-transparent text-forestDeep hover:bg-forest/5',
  link: 'border border-transparent bg-transparent text-forest hover:text-forestDeep underline underline-offset-4',
  coral: 'border border-coral/50 bg-coral/10 text-forestDeep hover:border-coralInk hover:bg-coral/5',
  cream: 'border border-cream/30 bg-cream/10 text-cream hover:bg-cream/20',
};

type SafeButtonProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  | 'children'
  | 'onAnimationStart'
  | 'onAnimationEnd'
  | 'onAnimationIteration'
  | 'onDrag'
  | 'onDragEnd'
  | 'onDragEnter'
  | 'onDragLeave'
  | 'onDragOver'
  | 'onDragStart'
  | 'onDrop'
  | 'onTransitionEnd'
>;

export interface SemanticActionButtonProps extends SafeButtonProps {
  kind: SemanticActionKind;
  label?: ReactNode;
  variant?: Variant;
  active?: boolean;
  iconOnly?: boolean;
  trailing?: ReactNode;
  'data-tour'?: string;
  'data-tour-target'?: string;
}

export function SemanticIcon({
  kind,
  hovered,
  active,
  pulseSeq,
  reduced,
}: {
  kind: SemanticActionKind;
  hovered: boolean;
  active?: boolean;
  pulseSeq: number;
  reduced: boolean;
}) {
  const engaged = Boolean(hovered || active);

  if (kind === 'try') {
    return (
      <span className="relative inline-flex h-4 w-4 shrink-0 items-center justify-center" aria-hidden="true">
        {!reduced && (engaged || pulseSeq > 0) ? (
          <motion.span
            key={`try-ripple-${pulseSeq}-${engaged ? 1 : 0}`}
            initial={{ scale: 0.45, opacity: 0.7 }}
            animate={{ scale: 1.55, opacity: 0 }}
            transition={{ duration: 0.75, repeat: hovered ? Infinity : 0, repeatDelay: 0.35, ease: 'easeOut' }}
            className="pointer-events-none absolute inset-0 rounded-full border border-[#C54B2F]"
          />
        ) : null}
        <motion.svg
          viewBox="0 0 18 18"
          className="h-3.5 w-3.5 overflow-visible"
          fill="none"
          animate={reduced ? undefined : pulseSeq > 0 ? { scale: [1, 0.78, 1.12, 1], rotate: [0, -10, 4, 0] } : engaged ? { x: [0, 1.5, 0], y: [0, -1.5, 0], scale: 1.08 } : { x: 0, y: 0, scale: 1, rotate: 0 }}
          transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
        >
          <path d="M4.2 3.2L13.8 8.3L9.6 9.8L11.8 14L10.1 14.9L7.9 10.7L4.7 13.3L4.2 3.2Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" fill="currentColor" fillOpacity={engaged ? 0.22 : 0.1} />
        </motion.svg>
      </span>
    );
  }

  if (kind === 'more' || kind === 'more-vertical') {
    const vertical = kind === 'more-vertical';
    return (
      <svg viewBox={vertical ? '0 0 16 20' : '0 0 20 16'} className={vertical ? 'h-4 w-3.5 shrink-0 overflow-visible' : 'h-4 w-5 shrink-0 overflow-visible'} fill="currentColor" aria-hidden="true">
        {[5, 10, 15].map((position, index) => (
          <motion.circle
            key={position}
            cx={vertical ? 8 : position}
            cy={vertical ? position : 8}
            r={1.5}
            animate={reduced ? undefined : engaged ? vertical ? { cy: index === 0 ? 3 : index === 2 ? 17 : 10, scale: 1.15 } : { cx: index === 0 ? 3 : index === 2 ? 17 : 10, cy: index % 2 === 0 ? 6.2 : 9.8, scale: 1.18 } : vertical ? { cy: position, scale: 1 } : { cx: position, cy: 8, scale: 1 }}
            transition={{ type: reduced ? 'tween' : 'spring', stiffness: 420, damping: 20, delay: index * 0.03 }}
          />
        ))}
      </svg>
    );
  }

  if (kind === 'more-looks') {
    return (
      <svg viewBox="0 0 18 18" className="h-3.5 w-3.5 shrink-0 overflow-visible" fill="none" aria-hidden="true">
        {[{ x: 3, y: 3, dx: -1.4, dy: -1.4 }, { x: 10.5, y: 3, dx: 1.4, dy: -1.4 }, { x: 3, y: 10.5, dx: -1.4, dy: 1.4 }, { x: 10.5, y: 10.5, dx: 1.4, dy: 1.4 }].map((tile, index) => (
          <motion.rect key={index} x={tile.x} y={tile.y} width="4.5" height="4.5" rx="1.2" stroke="currentColor" strokeWidth="1.5" fill="currentColor" fillOpacity={engaged ? 0.2 : 0} animate={reduced ? undefined : engaged ? { x: tile.dx, y: tile.dy, scale: active ? 0.88 : 1.06 } : { x: 0, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 380, damping: 22, delay: index * 0.025 }} />
        ))}
      </svg>
    );
  }

  if (kind === 'suggest') {
    return (
      <motion.svg viewBox="0 0 18 18" className="h-3.5 w-3.5 shrink-0 overflow-visible" fill="none" aria-hidden="true" animate={reduced ? undefined : pulseSeq > 0 ? { rotate: [0, -18, 22, 0], scale: [1, 1.3, 1] } : engaged ? { rotate: [0, 12, -8, 0], scale: 1.12 } : { rotate: 0, scale: 1 }} transition={{ duration: 0.42 }}>
        <path d="M9 2.2L10.6 6.4L14.8 8L10.6 9.6L9 13.8L7.4 9.6L3.2 8L7.4 6.4L9 2.2Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" fill="currentColor" fillOpacity={engaged ? 0.25 : 0.08} />
        <motion.circle cx="14.5" cy="3.5" r="1.1" fill="var(--color-gold)" animate={reduced ? undefined : engaged ? { scale: [1, 1.5, 1], opacity: [0.6, 1, 0.7] } : { scale: 0.9, opacity: 0.55 }} />
      </motion.svg>
    );
  }

  if (kind === 'compare') {
    return (
      <svg viewBox="0 0 20 18" className="h-3.5 w-4 shrink-0 overflow-visible" fill="none" aria-hidden="true">
        <motion.rect x="2.5" y="3.5" width="6" height="11" rx="1.3" stroke="currentColor" strokeWidth="1.5" animate={reduced ? undefined : engaged ? { x: -1.6 } : { x: 0 }} />
        <motion.rect x="11.5" y="3.5" width="6" height="11" rx="1.3" stroke="currentColor" strokeWidth="1.5" fill="currentColor" fillOpacity={engaged ? 0.14 : 0} animate={reduced ? undefined : engaged ? { x: 1.6 } : { x: 0 }} />
        <motion.line x1="10" y1="2" x2="10" y2="16" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" animate={reduced ? undefined : engaged ? { scaleY: 1.15 } : { scaleY: 0.85 }} />
      </svg>
    );
  }

  if (kind === 'download') {
    return (
      <svg viewBox="0 0 18 18" className="h-3.5 w-3.5 shrink-0 overflow-visible" fill="none" aria-hidden="true">
        <motion.g animate={reduced ? undefined : pulseSeq > 0 ? { y: [0, 4, 0], opacity: [1, 0.65, 1] } : engaged ? { y: [0, 2.2, 0] } : { y: 0 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}>
          <path d="M9 3V11" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M6 8.5L9 11.5L12 8.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </motion.g>
        <motion.path d="M3.5 13V14.2C3.5 14.9 4.1 15.5 4.8 15.5H13.2C13.9 15.5 14.5 14.9 14.5 14.2V13" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" animate={reduced ? undefined : engaged ? { scaleX: 1.06 } : { scaleX: 1 }} />
        {pulseSeq > 0 && !reduced ? <motion.path d="M7.2 14.3L8.5 15.6L11.1 12.9" stroke="var(--color-gold)" strokeWidth="1.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} /> : null}
      </svg>
    );
  }

  if (kind === 'move-up' || kind === 'move-down') {
    const up = kind === 'move-up';
    return (
      <motion.svg viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0 overflow-visible" fill="none" aria-hidden="true" animate={reduced ? undefined : pulseSeq > 0 ? { y: up ? [0, -5, 0] : [0, 5, 0] } : engaged ? { y: up ? -2 : 2 } : { y: 0 }} transition={{ type: 'spring', stiffness: 450, damping: 18 }}>
        <path d={up ? 'M8 12.5V3.5M4.5 6.8L8 3.3L11.5 6.8' : 'M8 3.5V12.5M4.5 9.2L8 12.7L11.5 9.2'} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      </motion.svg>
    );
  }

  if (kind === 'reset') {
    return (
      <motion.svg viewBox="0 0 18 18" className="h-3.5 w-3.5 shrink-0 overflow-visible" fill="none" aria-hidden="true" style={{ transformOrigin: '9px 9px' }} animate={reduced ? undefined : pulseSeq > 0 ? { rotate: -360 * pulseSeq } : engaged ? { rotate: -38 } : { rotate: 0 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}>
        <path d="M4.2 6.8A5.5 5.5 0 1 1 5.2 13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M3.5 3.8V7.2H6.9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </motion.svg>
    );
  }

  if (kind === 'skip') {
    return (
      <svg viewBox="0 0 20 16" className="h-3.5 w-4 shrink-0 overflow-visible" fill="none" aria-hidden="true">
        <motion.path d="M3 4L8 8L3 12V4Z" fill="currentColor" animate={reduced ? undefined : engaged ? { x: [0, 2.5, 0] } : { x: 0 }} transition={{ duration: 0.55, repeat: hovered ? Infinity : 0 }} />
        <motion.path d="M9 4L14 8L9 12V4Z" fill="currentColor" animate={reduced ? undefined : engaged ? { x: [0, 2.5, 0] } : { x: 0 }} transition={{ duration: 0.55, delay: 0.08, repeat: hovered ? Infinity : 0 }} />
        <rect x="15.5" y="4" width="1.8" height="8" rx="0.9" fill="currentColor" />
      </svg>
    );
  }

  if (kind === 'fix') {
    return (
      <motion.svg viewBox="0 0 18 18" className="h-3.5 w-3.5 shrink-0 overflow-visible" fill="none" aria-hidden="true" animate={reduced ? undefined : pulseSeq > 0 ? { rotate: [0, -16, 12, 0], scale: [1, 1.22, 1] } : engaged ? { rotate: -10, scale: 1.08 } : { rotate: 0, scale: 1 }} transition={{ duration: 0.32 }}>
        <path d="M3.5 14.5L11.5 6.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        <path d="M12.5 2.5L13.3 4.7L15.5 5.5L13.3 6.3L12.5 8.5L11.7 6.3L9.5 5.5L11.7 4.7L12.5 2.5Z" fill="var(--color-gold)" />
        {pulseSeq > 0 && !reduced ? <motion.path d="M2.5 11.5L4.5 13.5L7 11" stroke="var(--color-forestDeep)" strokeWidth="1.4" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} /> : null}
      </motion.svg>
    );
  }

  if (kind === 'undo' || kind === 'redo') {
    const left = kind === 'undo';
    return (
      <motion.svg viewBox="0 0 18 18" className="h-4 w-4 shrink-0 overflow-visible" fill="none" aria-hidden="true" animate={reduced ? undefined : pulseSeq > 0 ? { rotate: left ? [0, -28, 0] : [0, 28, 0] } : engaged ? { x: left ? -1.5 : 1.5, rotate: left ? -10 : 10 } : { x: 0, rotate: 0 }}>
        <path d={left ? 'M6.5 6H4V3.5M4.2 5.8A5.5 5.5 0 1 1 5.5 13.5' : 'M11.5 6H14V3.5M13.8 5.8A5.5 5.5 0 1 0 12.5 13.5'} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </motion.svg>
    );
  }

  if (kind === 'help') {
    return (
      <motion.svg viewBox="0 0 18 18" className="h-4 w-4 shrink-0 overflow-visible" fill="none" aria-hidden="true" animate={reduced ? undefined : engaged ? { rotate: [0, -10, 10, 0], scale: 1.1 } : { rotate: 0, scale: 1 }} transition={{ duration: 0.4 }}>
        <circle cx="9" cy="9" r="6.5" stroke="currentColor" strokeWidth="1.5" />
        <path d="M7.2 7.2A2 2 0 1 1 10.5 8.8C9.8 9.3 9 9.7 9 10.6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="9" cy="13" r="0.85" fill="currentColor" />
      </motion.svg>
    );
  }

  if (kind === 'back') {
    return <motion.svg viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0 overflow-visible" fill="none" aria-hidden="true" animate={reduced ? undefined : engaged ? { x: -2.5 } : { x: 0 }}><path d="M12.5 8H3.5M7 4.5L3.5 8L7 11.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></motion.svg>;
  }

  return <motion.svg viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0 overflow-visible" fill="none" aria-hidden="true" animate={reduced ? undefined : engaged ? { x: 2.5 } : { x: 0 }}><path d="M3.5 8H12.5M9 4.5L12.5 8L9 11.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></motion.svg>;
}

export function SemanticActionButton({
  kind,
  label,
  variant = 'secondary',
  active = false,
  iconOnly = false,
  trailing,
  className = '',
  disabled = false,
  onClick,
  onMouseEnter,
  onMouseLeave,
  onFocus,
  onBlur,
  ...rest
}: SemanticActionButtonProps) {
  const reduced = useReducedMotion() ?? false;
  const [hovered, setHovered] = useState(false);
  const [pulseSeq, setPulseSeq] = useState(0);

  return (
    <motion.button
      type="button"
      disabled={disabled}
      whileHover={reduced || disabled ? undefined : { y: -1 }}
      whileTap={reduced || disabled ? undefined : { scale: 0.96 }}
      onMouseEnter={(event) => { setHovered(true); onMouseEnter?.(event); }}
      onMouseLeave={(event) => { setHovered(false); onMouseLeave?.(event); }}
      onFocus={(event) => { setHovered(true); onFocus?.(event); }}
      onBlur={(event) => { setHovered(false); onBlur?.(event); }}
      onClick={(event: MouseEvent<HTMLButtonElement>) => { if (disabled) return; setPulseSeq((sequence) => sequence + 1); onClick?.(event); }}
      className={`relative inline-flex items-center justify-center gap-1.5 overflow-hidden rounded-xl px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest focus-visible:ring-2 focus-visible:ring-forest disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer ${VARIANT_STYLES[variant]} ${iconOnly ? 'px-2.5' : ''} ${className}`}
      {...rest}
    >
      <span className="inline-flex shrink-0 items-center justify-center">
        <SemanticIcon kind={kind} hovered={hovered} active={active} pulseSeq={pulseSeq} reduced={reduced} />
      </span>
      {label ? <span className="min-w-0 overflow-hidden">{label}</span> : null}
      {trailing ? <span className="inline-flex shrink-0 items-center">{trailing}</span> : null}
    </motion.button>
  );
}

export function AnimatedCloseButton({
  onClose,
  label = 'Close',
  ariaLabel = 'Close',
  iconOnly = false,
  className = '',
  delayMs = 140,
}: {
  onClose: () => void;
  label?: string;
  ariaLabel?: string;
  iconOnly?: boolean;
  className?: string;
  delayMs?: number;
}) {
  const reduced = useReducedMotion() ?? false;
  const [hovered, setHovered] = useState(false);
  const [closing, setClosing] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);

  const handleClose = () => {
    const testEnv = typeof process !== 'undefined' && process.env.NODE_ENV === 'test';
    if (reduced || testEnv || delayMs <= 0) {
      onClose();
      return;
    }
    if (closing) return;
    setClosing(true);
    timerRef.current = setTimeout(() => { setClosing(false); onClose(); }, delayMs);
  };

  return (
    <motion.button
      type="button"
      aria-label={ariaLabel}
      onClick={handleClose}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      whileTap={reduced ? undefined : { scale: 0.92 }}
      animate={{ borderColor: closing || hovered ? 'coralInk' : 'coral/50', backgroundColor: closing ? 'coralInk' : hovered ? 'coral/10' : 'coral/5', color: closing ? '#FFFFFF' : 'forestDeep', scale: closing && !reduced ? 0.93 : 1 }}
      transition={{ duration: reduced ? 0 : 0.16 }}
      className={`inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C54B2F] ${className}`}
    >
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 overflow-visible" fill="none" aria-hidden="true">
        <motion.line x1="3.5" y1="3.5" x2="12.5" y2="12.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" animate={closing ? { rotate: -45, scaleX: 0.85 } : { rotate: hovered && !reduced ? 90 : 0, scaleX: 1 }} style={{ transformOrigin: '8px 8px' }} />
        <motion.line x1="12.5" y1="3.5" x2="3.5" y2="12.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" animate={closing ? { rotate: 45, opacity: 0.9 } : { rotate: hovered && !reduced ? 90 : 0, opacity: 1 }} style={{ transformOrigin: '8px 8px' }} />
      </svg>
      {!iconOnly ? <span>{label}</span> : null}
    </motion.button>
  );
}

export function AnimatedSectionMoreToggle({
  open,
  onToggle,
  label = 'More options',
}: {
  open: boolean;
  onToggle: () => void;
  label?: string;
}) {
  const reduced = useReducedMotion() ?? false;
  const [hovered, setHovered] = useState(false);
  const active = hovered || open;

  return (
    <motion.button type="button" aria-expanded={open} onClick={onToggle} onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)} className="flex w-full min-h-10 items-center justify-between text-xs font-medium text-forestDeep cursor-pointer">
      <span className="inline-flex items-center gap-2">
        <svg viewBox="0 0 20 18" className="h-4 w-4 overflow-visible" fill="none" aria-hidden="true">
          {[4.5, 9.5, 14.5].map((cy, index) => (
            <motion.g key={cy}>
              <line x1="2" y1={cy} x2="18" y2={cy} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              <motion.circle cy={cy} r="1.7" fill="cream" stroke="currentColor" strokeWidth="1.6" animate={{ cx: active ? [13, 6, 14][index] : [6.5, 12.5, 9][index] }} transition={{ type: reduced ? 'tween' : 'spring', stiffness: 380, damping: 22, delay: index * 0.03 }} />
            </motion.g>
          ))}
        </svg>
        <span>{label}</span>
      </span>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={open ? 'minus' : 'plus'} aria-hidden="true" initial={reduced ? false : { rotate: -90, opacity: 0, scale: 0.7 }} animate={{ rotate: 0, opacity: 1, scale: 1 }} exit={reduced ? undefined : { rotate: 90, opacity: 0, scale: 0.7 }} transition={{ duration: reduced ? 0 : 0.16 }} className="inline-flex h-5 w-5 items-center justify-center rounded-md border border-forest/20 bg-cream font-bold text-forestDeep">
          {open ? '−' : '+'}
        </motion.span>
      </AnimatePresence>
    </motion.button>
  );
}

export function AnimatedTryHint({
  visible,
  label = 'Try clicking',
  className = '',
}: {
  visible: boolean;
  label?: string;
  className?: string;
}) {
  const reduced = useReducedMotion() ?? false;
  if (!visible) return null;
  return (
    <motion.p initial={reduced ? false : { opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className={`mb-2 inline-flex items-center gap-2 rounded-full border border-forest/20 bg-coral/5 px-2.5 py-1 text-xs font-medium text-forestDeep ${className}`}>
      <span className="relative inline-flex h-3 w-3 items-center justify-center" aria-hidden="true">
        {!reduced ? <motion.span animate={{ scale: [0.8, 1.85], opacity: [0.65, 0] }} transition={{ duration: 1.4, repeat: Infinity, ease: 'easeOut' }} className="absolute inset-0 rounded-full bg-forest/40" /> : null}
        <motion.span animate={reduced ? undefined : { scale: [1, 0.78, 1] }} transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }} className="h-2 w-2 rounded-full bg-forest" />
      </span>
      {label}
    </motion.p>
  );
}
