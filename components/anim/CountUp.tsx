'use client';

import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { motionDuration, motionEase } from '@/lib/motion';

interface CountUpProps {
  value: number;
  id: string;
  durationMs?: number;
  className?: string;
}

function easeStandard(progress: number) {
  const [x1, y1, x2, y2] = motionEase.standard;
  const curve = (t: number, a: number, b: number) => 3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t ** 2 * b + t ** 3;
  let t = progress;
  for (let index = 0; index < 6; index += 1) {
    const x = curve(t, x1, x2);
    const derivative = 3 * (1 - t) ** 2 * x1 + 6 * (1 - t) * t * (x2 - x1) + 3 * t ** 2 * (1 - x2);
    if (Math.abs(derivative) < 0.001) break;
    t = Math.max(0, Math.min(1, t - (x - progress) / derivative));
  }
  return curve(t, y1, y2);
}

export function CountUp({ value, id, durationMs = motionDuration.slow * 1000, className = '' }: CountUpProps) {
  const prefersReduced = useReducedMotion();
  const [display, setDisplay] = useState(0);
  const displayRef = useRef(display);

  useEffect(() => {
    let rafId = 0;
    const storageKey = `rhea:count-up:${id}`;
    const wasShown = window.sessionStorage.getItem(storageKey) === 'true';

    if (prefersReduced || durationMs <= 0 || wasShown) {
      displayRef.current = value;
      rafId = requestAnimationFrame(() => setDisplay(value));
      return () => cancelAnimationFrame(rafId);
    }

    window.sessionStorage.setItem(storageKey, 'true');
    const from = displayRef.current;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const next = progress >= 1 ? value : Math.round(from + (value - from) * easeStandard(progress));
      displayRef.current = next;
      setDisplay(next);
      if (progress < 1) rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [id, value, durationMs, prefersReduced]);

  return <span className={`tabular-nums ${className}`}>{display}</span>;
}
