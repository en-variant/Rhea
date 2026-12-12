'use client';

import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';

interface Ripple {
  id: number;
  x: number;
  y: number;
  diameter: number;
}

type RippleStyle = CSSProperties & {
  '--ripple-x': string;
  '--ripple-y': string;
  '--ripple-size': string;
};

const ACTIVATION_DELAY = 150;

function getRippleBounds(element: HTMLElement) {
  const bounds = element.getBoundingClientRect();
  const style = window.getComputedStyle(element);
  const leftBorder = Number.parseFloat(style.borderLeftWidth) || 0;
  const rightBorder = Number.parseFloat(style.borderRightWidth) || 0;
  const topBorder = Number.parseFloat(style.borderTopWidth) || 0;
  const bottomBorder = Number.parseFloat(style.borderBottomWidth) || 0;

  return {
    left: bounds.left + leftBorder,
    top: bounds.top + topBorder,
    width: bounds.width - leftBorder - rightBorder,
    height: bounds.height - topBorder - bottomBorder,
  };
}

export function useRipple() {
  const [ripples, setRipples] = useState<Ripple[]>([]);
  const nextId = useRef(0);
  const activationTimers = useRef(new Set<number>());
  const rippleTimers = useRef(new Map<number, number>());

  const removeRipple = useCallback((id: number) => {
    const timer = rippleTimers.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      rippleTimers.current.delete(id);
    }
    setRipples((current) => current.filter((ripple) => ripple.id !== id));
  }, []);

  const spawnRipple = useCallback((element: HTMLElement, x: number, y: number) => {
    const rect = element.getBoundingClientRect();
    const farthestX = Math.max(x, rect.width - x);
    const farthestY = Math.max(y, rect.height - y);
    const diameter = Math.hypot(farthestX, farthestY) * 2;
    const id = nextId.current++;
    const ripple = { id, x, y, diameter };

    setRipples((current) => [...current, ripple]);
    const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 150
      : 600;
    rippleTimers.current.set(id, window.setTimeout(() => removeRipple(id), duration));
  }, [removeRipple]);

  const onPointerDown = useCallback((event: PointerEvent<HTMLElement>) => {
    if (event.button > 0) return;

    const rect = getRippleBounds(event.currentTarget);
    spawnRipple(
      event.currentTarget,
      event.clientX - rect.left,
      event.clientY - rect.top,
    );
  }, [spawnRipple]);

  const onKeyDown = useCallback((event: KeyboardEvent<HTMLElement>) => {
    if (event.repeat || (event.key !== 'Enter' && event.key !== ' ')) return;

    const rect = getRippleBounds(event.currentTarget);
    spawnRipple(event.currentTarget, rect.width / 2, rect.height / 2);
  }, [spawnRipple]);

  const scheduleActivation = useCallback((action: () => void) => {
    const timer = window.setTimeout(() => {
      activationTimers.current.delete(timer);
      action();
    }, ACTIVATION_DELAY);
    activationTimers.current.add(timer);
  }, []);

  useEffect(() => () => {
    activationTimers.current.forEach((timer) => window.clearTimeout(timer));
    activationTimers.current.clear();
    rippleTimers.current.forEach((timer) => window.clearTimeout(timer));
    rippleTimers.current.clear();
  }, []);

  return {
    ripples,
    onPointerDown,
    onKeyDown,
    removeRipple,
    scheduleActivation,
    getRippleStyle: (ripple: Ripple): RippleStyle => ({
      '--ripple-x': `${ripple.x}px`,
      '--ripple-y': `${ripple.y}px`,
      '--ripple-size': `${ripple.diameter}px`,
    }),
  };
}
