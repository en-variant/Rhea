'use client';

import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { Logo } from '@/components/Logo';

interface BrandLoaderProps {
  onComplete: () => void;
}

const MIN_VISIBLE_MS = 1600;
const MAX_VISIBLE_MS = 3000;
const PROGRESS_MESSAGES = [
  { threshold: 0, message: 'Gathering project details' },
  { threshold: 70, message: 'Almost ready' },
  { threshold: 100, message: 'Ready' },
] as const;

export function BrandLoader({ onComplete }: BrandLoaderProps) {
  const prefersReducedMotion = useReducedMotion();
  const [progress, setProgress] = useState(0);
  const [fading, setFading] = useState(false);
  const intervalRef = useRef<number | null>(null);
  const fadeTimeoutRef = useRef<number | null>(null);
  const readinessTimeoutRef = useRef<number | null>(null);
  const minimumTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    const reducedMotion = prefersReducedMotion ?? false;
    const fadeDuration = reducedMotion ? 150 : 400;
    const startedAt = performance.now();
    let assetsReady = false;
    let completed = false;

    const finish = () => {
      if (completed) return;
      completed = true;
      if (intervalRef.current !== null) {
        window.clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      if (readinessTimeoutRef.current !== null) {
        window.clearTimeout(readinessTimeoutRef.current);
        readinessTimeoutRef.current = null;
      }
      if (minimumTimeoutRef.current !== null) {
        window.clearTimeout(minimumTimeoutRef.current);
        minimumTimeoutRef.current = null;
      }
      setProgress(100);
      setFading(true);
      fadeTimeoutRef.current = window.setTimeout(onComplete, fadeDuration);
    };

    const finishWhenReady = () => {
      if (assetsReady && performance.now() - startedAt >= MIN_VISIBLE_MS) finish();
    };

    const images = Array.from(
      document.querySelectorAll<HTMLImageElement>('img[data-hero-asset]'),
    );
    const readinessChecks: Promise<unknown>[] = [
      Promise.resolve(document.fonts?.ready),
      ...images.map((image) =>
        image.decode().then(
          () => undefined,
          (error: unknown) => {
            console.error('Unable to decode a landing hero image.', error);
          },
        ),
      ),
    ];
    void Promise.allSettled(readinessChecks).then((results) => {
      results.forEach((result) => {
        if (result.status === 'rejected') {
          console.error('A landing hero asset did not become ready.', result.reason);
        }
      });
      assetsReady = true;
      finishWhenReady();
    });

    minimumTimeoutRef.current = window.setTimeout(finishWhenReady, MIN_VISIBLE_MS);
    readinessTimeoutRef.current = window.setTimeout(
      () => {
        assetsReady = true;
        finishWhenReady();
      },
      Math.max(MIN_VISIBLE_MS, MAX_VISIBLE_MS - fadeDuration),
    );

    const intervalId = window.setInterval(() => {
      const elapsed = performance.now() - startedAt;
      const linearProgress = Math.min(
        elapsed / Math.max(1, MAX_VISIBLE_MS - fadeDuration),
        0.96,
      );
      const nextProgress = Math.round(
        linearProgress < 0.3
          ? linearProgress * 1.4 * 100
          : linearProgress < 0.45
            ? (0.42 + (linearProgress - 0.3) * 0.2) * 100
            : linearProgress < 0.8
              ? (0.45 + (linearProgress - 0.45) * 1.3) * 100
              : (0.905 + (linearProgress - 0.8) * 0.475) * 100,
      );
      setProgress(nextProgress);
      finishWhenReady();
    }, 40);
    intervalRef.current = intervalId;

    return () => {
      if (intervalRef.current !== null) window.clearInterval(intervalRef.current);
      if (fadeTimeoutRef.current !== null) window.clearTimeout(fadeTimeoutRef.current);
      if (readinessTimeoutRef.current !== null) {
        window.clearTimeout(readinessTimeoutRef.current);
      }
      if (minimumTimeoutRef.current !== null) {
        window.clearTimeout(minimumTimeoutRef.current);
      }
    };
  }, [onComplete, prefersReducedMotion]);

  const animationComplete = progress === 100 || fading;
  const currentMessage = [...PROGRESS_MESSAGES]
    .reverse()
    .find((item) => progress >= item.threshold)?.message ?? PROGRESS_MESSAGES[0].message;

  return (
    <div className={`rhea-brand-loader fixed inset-0 z-[100] flex min-h-dvh items-center justify-center bg-cream px-5 ${animationComplete ? 'rhea-brand-loader--complete' : ''} ${fading ? 'rhea-brand-loader--fading' : ''}`}>
      <div
        role="progressbar"
        aria-label="Loading Rhea Notebook"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
        aria-valuetext={`${currentMessage}: ${progress}%`}
        className="flex w-full max-w-4xl flex-col items-center"
      >
        <Logo variant="light" width={180} title="Rhea Notebook" className="rhea-brand-loader-logo" />
        <div className="mt-5 flex w-full max-w-3xl items-baseline justify-between gap-4 text-forest">
          <p aria-live="polite" className="font-mono text-[10px] uppercase tracking-[0.14em] sm:text-xs">
            {currentMessage}
          </p>
          <p className="font-display text-3xl font-semibold tabular-nums sm:text-4xl">
            {progress}
          </p>
        </div>
        <div aria-hidden="true" className="mt-3 h-px w-full max-w-3xl overflow-hidden bg-forest/15">
          <div className="h-full origin-left bg-forest" style={{ transform: `scaleX(${progress / 100})` }} />
        </div>
      </div>
    </div>
  );
}
