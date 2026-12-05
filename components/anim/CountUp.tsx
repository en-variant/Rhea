'use client';

import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

interface CountUpProps {
  value: number;
  durationMs?: number;
  className?: string;
}

export function CountUp({ value, durationMs = 450, className = '' }: CountUpProps) {
  const prefersReduced = useReducedMotion();
  const [display, setDisplay] = useState(() => (prefersReduced ? value : 0));
  const displayRef = useRef(display);

  useEffect(() => {
    let rafId = 0;

    if (prefersReduced || durationMs <= 0) {
      displayRef.current = value;
      rafId = requestAnimationFrame(() => {
        setDisplay(value);
      });
      return () => cancelAnimationFrame(rafId);
    }

    const from = displayRef.current;
    if (from === value) {
      return;
    }

    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = progress >= 1 ? value : Math.round(from + (value - from) * eased);
      displayRef.current = next;
      setDisplay(next);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, durationMs, prefersReduced]);

  const shownValue = prefersReduced || durationMs <= 0 ? value : display;

  return <span className={`tabular-nums ${className}`}>{shownValue}</span>;
}
