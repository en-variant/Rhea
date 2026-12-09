'use client';

import { useEffect, type RefObject } from 'react';

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function seg(progress: number, start: number, end: number): number {
  if (end <= start) {
    throw new RangeError('Segment end must be greater than its start.');
  }

  return clamp((progress - start) / (end - start), 0, 1);
}

export function easeInOutCubic(progress: number): number {
  const t = clamp(progress, 0, 1);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export type ScrollProgressFrame = (
  progress: number,
  time: number,
  targetProgress: number,
) => void;

export function useSmoothedScrollProgress<T extends HTMLElement>(
  wrapperRef: RefObject<T | null>,
  onFrame: ScrollProgressFrame,
  paused = false,
): void {
  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    let targetProgress = 0;
    let currentProgress = 0;
    let animationFrame = 0;
    let targetReadFrame = 0;
    let isIntersecting = false;
    let isRunning = false;
    let hasStarted = false;

    const readProgress = () => {
      const scrollDistance = Math.max(
        1,
        wrapper.offsetHeight - window.innerHeight,
      );
      targetProgress = clamp(
        -wrapper.getBoundingClientRect().top / scrollDistance,
        0,
        1,
      );
    };

    const animate = (time: number) => {
      animationFrame = 0;
      if (!isRunning || paused || !isIntersecting || document.hidden) {
        stop();
        return;
      }

      const delta = targetProgress - currentProgress;
      currentProgress =
        Math.abs(delta) < 0.0005
          ? targetProgress
          : currentProgress + delta * 0.08;
      onFrame(currentProgress, time, targetProgress);

      if (currentProgress === targetProgress) {
        isRunning = false;
        return;
      }
      animationFrame = window.requestAnimationFrame(animate);
    };

    const start = () => {
      if (isRunning || !isIntersecting || paused || document.hidden) return;
      isRunning = true;
      readProgress();

      if (!hasStarted) {
        currentProgress = targetProgress;
        hasStarted = true;
        onFrame(currentProgress, performance.now(), targetProgress);
      }

      if (currentProgress === targetProgress) {
        isRunning = false;
        return;
      }
      if (typeof window.requestAnimationFrame === 'function') {
        animationFrame = window.requestAnimationFrame(animate);
      }
    };

    const stop = () => {
      isRunning = false;
      if (animationFrame) {
        window.cancelAnimationFrame(animationFrame);
        animationFrame = 0;
      }
    };

    const updateTarget = () => {
      if (!isIntersecting || paused || document.hidden || targetReadFrame) return;
      targetReadFrame = window.requestAnimationFrame(() => {
        targetReadFrame = 0;
        readProgress();
        start();
      });
    };

    const observer =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver(([entry]) => {
            isIntersecting = entry?.isIntersecting ?? false;
            if (isIntersecting) start();
            else stop();
          });

    if (observer) {
      observer.observe(wrapper);
    } else {
      isIntersecting = true;
      start();
    }

    const onVisibilityChange = () => {
      if (document.hidden) {
        stop();
      } else {
        readProgress();
        start();
      }
    };

    window.addEventListener('scroll', updateTarget, { passive: true });
    window.addEventListener('resize', updateTarget, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);

    const resizeObserver =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(updateTarget);
    resizeObserver?.observe(wrapper);

    return () => {
      stop();
      if (targetReadFrame) {
        window.cancelAnimationFrame(targetReadFrame);
      }
      observer?.disconnect();
      resizeObserver?.disconnect();
      window.removeEventListener('scroll', updateTarget);
      window.removeEventListener('resize', updateTarget);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [onFrame, paused, wrapperRef]);
}
