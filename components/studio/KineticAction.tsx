'use client';

import {
  useEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type MouseEvent,
} from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

export type KineticKind = 'exit' | 'delete' | 'save' | 'copy';
type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-forest text-cream hover:bg-forestDeep border border-forest',
  secondary:
    'bg-cream text-forestDeep border border-forest/25 hover:border-forest hover:bg-creamSoft/60',
  ghost:
    'bg-transparent text-forestDeep border border-transparent hover:bg-forest/5',
  danger:
    'bg-[#B8432F] text-cream border border-[#B8432F] hover:bg-[#993524]',
};

interface KineticActionButtonProps
  extends Omit<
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
  > {
  kind: KineticKind;
  label: string;
  compactLabel?: string;
  variant?: ButtonVariant;
  actionDelayMs?: number;
  feedbackLabel?: string;
  role?: string;
  'aria-label'?: string;
  'aria-expanded'?: boolean | 'true' | 'false';
  'aria-pressed'?: boolean | 'true' | 'false';
  'data-tour'?: string;
  'data-tour-target'?: string;
}

export function KineticActionButton({
  kind,
  label,
  compactLabel,
  variant = 'secondary',
  actionDelayMs = 0,
  feedbackLabel,
  className = '',
  disabled = false,
  onClick,
  onMouseEnter,
  onMouseLeave,
  role,
  'aria-label': ariaLabel,
  'aria-expanded': ariaExpanded,
  'aria-pressed': ariaPressed,
  'data-tour': dataTour,
  'data-tour-target': dataTourTarget,
}: KineticActionButtonProps) {
  const prefersReduced = useReducedMotion() ?? false;
  const [hovered, setHovered] = useState(false);
  const [phase, setPhase] = useState<'idle' | 'burst' | 'done'>('idle');
  const [burstSeq, setBurstSeq] = useState(0);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => timers.forEach(clearTimeout);
  }, []);

  const schedule = (ms: number, fn: () => void) => {
    const id = setTimeout(fn, ms);
    timersRef.current.push(id);
  };

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (disabled) return;
    const isTestEnv =
      typeof process !== 'undefined' && process.env.NODE_ENV === 'test';
    const effectiveDelay = prefersReduced || isTestEnv ? 0 : actionDelayMs;

    if (prefersReduced) {
      if (kind === 'save' || kind === 'copy') {
        setPhase('done');
        schedule(1500, () => setPhase('idle'));
      }
    } else {
      setBurstSeq((sequence) => sequence + 1);
      setPhase('burst');
      if (kind === 'save' || kind === 'copy') {
        schedule(360, () => setPhase('done'));
        schedule(1500, () => setPhase('idle'));
      } else {
        schedule(460, () => setPhase('idle'));
      }
    }

    if (effectiveDelay > 0 && onClick) {
      schedule(effectiveDelay, () => onClick(event));
    } else {
      onClick?.(event);
    }
  };

  const shownText =
    phase === 'done'
      ? feedbackLabel ??
        (kind === 'save' ? 'Saved!' : kind === 'copy' ? 'Copied!' : label)
      : label;
  const chars = Array.from(shownText);
  const compactChars = compactLabel ? Array.from(compactLabel) : null;

  const renderChars = (list: string[], keyPrefix: string) =>
    list.map((char, index) => {
      const display = char === ' ' ? '\u00A0' : char;
      if (prefersReduced) {
        return <span key={`${keyPrefix}-${index}`}>{display}</span>;
      }
      if (kind === 'delete') {
        const pullX = -(index * 5.2 + 12);
        const arcY = index % 2 === 0 ? -11 : -7;
        return (
          <motion.span
            key={`${keyPrefix}-${burstSeq}-${index}`}
            className="inline-block will-change-transform"
            animate={
              phase === 'burst'
                ? {
                    x: [0, pullX * 0.35, pullX],
                    y: [0, arcY, 5],
                    rotate: [0, (index % 2 === 0 ? -1 : 1) * (36 + index * 14)],
                    scale: [1, 0.85, 0.08],
                    opacity: [1, 0.95, 0],
                  }
                : hovered
                  ? { x: -1.5, y: index % 2 === 0 ? -1 : 1, rotate: index % 2 === 0 ? -4 : 4 }
                  : { x: 0, y: 0, rotate: 0, scale: 1, opacity: 1 }
            }
            transition={{
              duration: phase === 'burst' ? 0.38 : 0.22,
              delay: phase === 'burst' ? index * 0.016 : index * 0.008,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            {display}
          </motion.span>
        );
      }
      if (kind === 'exit') {
        return (
          <motion.span
            key={`${keyPrefix}-${burstSeq}-${index}`}
            className="inline-block will-change-transform"
            animate={
              phase === 'burst'
                ? { x: [0, -6, -24 - index * 2], skewX: [0, -10, -18], opacity: [1, 0.9, 0] }
                : hovered
                  ? { x: -2.5 }
                  : { x: 0, skewX: 0, opacity: 1 }
            }
            transition={{ duration: phase === 'burst' ? 0.3 : 0.22, delay: index * 0.014 }}
          >
            {display}
          </motion.span>
        );
      }
      if (kind === 'save') {
        const flyX = -(index * 5.2 + 12);
        return (
          <motion.span
            key={`${keyPrefix}-${burstSeq}-${index}`}
            className="inline-block will-change-transform"
            animate={
              phase === 'burst'
                ? { x: [0, flyX * 0.4, flyX], y: [0, -14 - (index % 3) * 2, 4], scale: [1, 0.9, 0.1], opacity: [1, 1, 0] }
                : phase === 'done'
                  ? { y: [6, 0], opacity: [0, 1], scale: [0.85, 1] }
                  : hovered
                    ? { y: -1.5 }
                    : { x: 0, y: 0, scale: 1, opacity: 1 }
            }
            transition={{ duration: phase === 'burst' ? 0.34 : 0.24, delay: index * 0.015 }}
          >
            {display}
          </motion.span>
        );
      }
      return (
        <motion.span
          key={`${keyPrefix}-${burstSeq}-${index}`}
          className="inline-block will-change-transform"
          animate={
            phase === 'burst'
              ? { y: [0, -4, 0], rotateX: [0, 75, 0], scale: [1, 0.92, 1] }
              : phase === 'done'
                ? { y: [4, 0], opacity: [0, 1] }
                : hovered
                  ? { y: -1 }
                  : { y: 0, rotateX: 0, scale: 1, opacity: 1 }
          }
          transition={{ duration: 0.26, delay: index * 0.014 }}
        >
          {display}
        </motion.span>
      );
    });

  return (
    <motion.button
      type="button"
      disabled={disabled}
      whileTap={prefersReduced || disabled ? undefined : { scale: 0.96 }}
      onMouseEnter={(event) => {
        setHovered(true);
        onMouseEnter?.(event);
      }}
      onMouseLeave={(event) => {
        setHovered(false);
        onMouseLeave?.(event);
      }}
      onClick={handleClick}
      className={`group relative inline-flex min-h-10 items-center justify-center gap-2 overflow-visible rounded-xl px-3.5 py-2 text-xs font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest disabled:opacity-50 cursor-pointer ${VARIANT_CLASSES[variant]} ${className}`}
      role={role}
      aria-label={ariaLabel}
      aria-expanded={ariaExpanded}
      aria-pressed={ariaPressed}
      data-tour={dataTour}
      data-tour-target={dataTourTarget}
    >
      <span className="sr-only">{label}</span>
      <span aria-hidden="true" className="relative inline-flex items-center gap-2">
        <KineticIcon
          kind={kind}
          hovered={hovered}
          phase={phase}
          reduced={prefersReduced}
          burstSeq={burstSeq}
        />
        <span className={compactChars ? 'hidden sm:inline-flex items-center' : 'inline-flex items-center'}>
          {renderChars(chars, 'full')}
        </span>
        {compactChars ? (
          <span className="inline-flex items-center sm:hidden">
            {renderChars(compactChars, 'compact')}
          </span>
        ) : null}
        <AnimatePresence>
          {kind === 'copy' && phase === 'burst' && !prefersReduced ? (
            <motion.span
              initial={{ opacity: 0.85, x: 0, y: 0, scale: 1 }}
              animate={{ opacity: 0, x: 10, y: -16, scale: 1.06 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.42 }}
              className="pointer-events-none absolute left-6 top-0 whitespace-nowrap font-semibold"
            >
              {label}
            </motion.span>
          ) : null}
        </AnimatePresence>
      </span>
    </motion.button>
  );
}

function KineticIcon({
  kind,
  hovered,
  phase,
  reduced,
  burstSeq,
}: {
  kind: KineticKind;
  hovered: boolean;
  phase: 'idle' | 'burst' | 'done';
  reduced: boolean;
  burstSeq: number;
}) {
  if (kind === 'delete') {
    return (
      <span className="relative inline-flex h-4 w-4 shrink-0 items-center justify-center">
        <svg viewBox="0 0 24 24" className="h-4 w-4 overflow-visible" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <motion.g
            style={{ originX: '4px', originY: '6px' }}
            animate={reduced ? undefined : phase === 'burst' ? { rotate: [-38, -42, 6, 0], y: [-1, -2, 0, 0] } : hovered ? { rotate: -30, y: -1 } : { rotate: 0, y: 0 }}
            transition={{ duration: 0.44 }}
          >
            <path d="M3 6h18" />
            <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
          </motion.g>
          <motion.g animate={reduced ? undefined : phase === 'burst' ? { scaleY: [1, 1.12, 0.92, 1], scaleX: [1, 0.92, 1.08, 1] } : { scaleX: 1, scaleY: 1 }} transition={{ duration: 0.4, delay: 0.14 }}>
            <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
            <path d="M10 11v6" />
            <path d="M14 11v6" />
          </motion.g>
        </svg>
      </span>
    );
  }
  if (kind === 'save') {
    return (
      <span className="relative inline-flex h-4 w-4 shrink-0 items-center justify-center">
        <AnimatePresence>
          {phase === 'burst' && !reduced
            ? [0, 60, 120, 180, 240, 300].map((degree) => (
                <motion.span
                  key={`${burstSeq}-${degree}`}
                  initial={{ scale: 0, opacity: 0.9, x: 0, y: 0 }}
                  animate={{
                    scale: [0, 1, 0],
                    opacity: [0.9, 1, 0],
                    x: Math.cos((degree * Math.PI) / 180) * 12,
                    y: Math.sin((degree * Math.PI) / 180) * 12,
                  }}
                  transition={{ duration: 0.55, ease: 'easeOut' }}
                  className="absolute left-1/2 top-1/2 h-1 w-1 rounded-full bg-current"
                />
              ))
            : null}
        </AnimatePresence>
        <motion.svg
          viewBox="0 0 24 24"
          className="h-4 w-4 overflow-visible"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          animate={
            reduced
              ? undefined
              : phase === 'burst'
                ? { scale: [1, 0.72, 1.12, 1], rotate: [0, -16, 360] }
                : hovered
                  ? { scale: 1.08 }
                  : { scale: 1, rotate: 0 }
          }
          transition={{ duration: phase === 'burst' ? 0.7 : 0.3, ease: 'easeOut' }}
        >
          <path d="M12 2.75L14.3 4.35L17.05 4.1L17.85 6.75L20.3 8.05L19.7 10.75L21.25 13.05L19.45 15.15L19.55 17.9L16.85 18.6L15.4 20.95L12.75 20.15L10.35 21.55L8.35 19.65L5.6 19.6L5.05 16.9L2.75 15.35L3.65 12.75L2.35 10.3L4.35 8.4L4.55 5.65L7.25 5.2L8.9 2.95L11.5 3.95L12 2.75Z" />
          <motion.path
            d="m8.5 12.3 2.4 2.3 4.8-5"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={phase === 'done' ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.3, ease: 'easeOut' }}
          />
        </motion.svg>
      </span>
    );
  }
  if (kind === 'exit') {
    return (
      <span className="relative inline-flex h-4 w-4 shrink-0 items-center justify-center">
        <svg viewBox="0 0 24 24" className="h-4 w-4 overflow-visible" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <motion.path d="M15 3h4v18h-4" style={{ originX: '19px', originY: '12px' }} animate={reduced ? undefined : phase === 'burst' ? { scaleX: 0.25, opacity: 0.5 } : hovered ? { scaleX: 0.65 } : { scaleX: 1, opacity: 1 }} />
          <motion.g animate={reduced ? undefined : phase === 'burst' ? { x: [0, -10], opacity: [1, 0] } : hovered ? { x: -2.5 } : { x: 0, opacity: 1 }}>
            <path d="m12 16-4-4 4-4" />
            <path d="M8 12h9" />
          </motion.g>
        </svg>
      </span>
    );
  }
  return (
    <span className="relative inline-flex h-4 w-4 shrink-0 items-center justify-center">
      <svg viewBox="0 0 24 24" className="h-4 w-4 overflow-visible" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <motion.path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" animate={reduced ? undefined : phase === 'burst' ? { x: [-2, 3, 0], y: [-2, -4, 0] } : hovered ? { x: -1.5, y: -1.5 } : { x: 0, y: 0 }} />
        <motion.rect width="14" height="14" x="8" y="8" rx="2" ry="2" animate={reduced ? undefined : phase === 'burst' ? { scale: [1, 0.88, 1.06, 1], x: [0, 2, 0] } : hovered ? { x: 1.5, y: 1.5 } : { scale: 1, x: 0, y: 0 }} />
      </svg>
    </span>
  );
}
