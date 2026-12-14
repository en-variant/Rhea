'use client';
import { useEffect, useRef } from 'react';
import { clipAncestors, visibleBox, type Box } from './geometry';

type Opts = {
  reduced: boolean;
  pad?: number;
  tau?: number;
  onFrame: (smoothed: Box) => void;
  onSettled?: (goal: Box) => void;
};

const dist = (a: Box, b: Box) =>
  Math.abs(a.x - b.x) +
  Math.abs(a.y - b.y) +
  Math.abs(a.w - b.w) +
  Math.abs(a.h - b.h);

export function useSpotlightTracker(selector: string | null, opts: Opts) {
  const o = useRef(opts);
  const cur = useRef<Box | null>(null);

  useEffect(() => {
    o.current = opts;
  });

  useEffect(() => {
    if (!selector) return;
    let el: Element | null = null;
    let clips: HTMLElement[] = [];
    let prev: Box | null = null;
    let reported: Box | null = null;
    let still = 0;
    let last = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!el || !el.isConnected) {
        el = document.querySelector(selector);
        if (!el) return;
        clips = clipAncestors(el);
      }
      const goal = visibleBox(el, clips, o.current.pad ?? 8);
      if (!goal) return;
      const dt = Math.min(now - last, 48);
      last = now;
      const k =
        o.current.reduced || !cur.current
          ? 1
          : 1 - Math.exp(-dt / (o.current.tau ?? 85));
      const c = cur.current;
      cur.current = c
        ? {
            x: c.x + (goal.x - c.x) * k,
            y: c.y + (goal.y - c.y) * k,
            w: c.w + (goal.w - c.w) * k,
            h: c.h + (goal.h - c.h) * k,
          }
        : goal;
      o.current.onFrame(cur.current);
      still = prev && dist(goal, prev) < 0.5 ? still + 1 : 0;
      prev = goal;
      if (still === 6 && (!reported || dist(goal, reported) > 24)) {
        reported = goal;
        o.current.onSettled?.(goal);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [selector]);
}
