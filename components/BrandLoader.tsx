'use client';

import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

interface BrandLoaderProps {
  onComplete: () => void;
}

const LOADER_DURATION = 2200;
const PROGRESS_MESSAGES = [
  { threshold: 0, message: 'Opening your notebook' },
  { threshold: 35, message: 'Gathering project details' },
  { threshold: 70, message: 'Almost ready' },
  { threshold: 100, message: 'Ready' },
] as const;

const LIQUID_WAVE =
  'M 0 62 C 60 40 120 40 180 62 S 300 84 360 62 S 480 40 540 62 S 660 84 720 62 L 720 140 L 0 140 Z';

export function BrandLoader({ onComplete }: BrandLoaderProps) {
  const prefersReducedMotion = useReducedMotion();
  const [skipped, setSkipped] = useState(false);
  const [progress, setProgress] = useState(0);
  const intervalRef = useRef<number | null>(null);

  useEffect(() => {
    if (prefersReducedMotion) {
      onComplete();
      return;
    }

    const startedAt = performance.now();
    const intervalId = window.setInterval(() => {
      const elapsed = performance.now() - startedAt;
      const linearProgress = Math.min(elapsed / LOADER_DURATION, 1);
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

      if (linearProgress >= 1) {
        window.clearInterval(intervalId);
        intervalRef.current = null;
        onComplete();
      }
    }, 40);
    intervalRef.current = intervalId;

    return () => {
      if (intervalRef.current !== null) window.clearInterval(intervalRef.current);
    };
  }, [onComplete, prefersReducedMotion]);

  const animationComplete = skipped || progress === 100;
  const currentMessage = [...PROGRESS_MESSAGES]
    .reverse()
    .find((item) => progress >= item.threshold)?.message ?? PROGRESS_MESSAGES[0].message;

  return (
    <div className={`rhea-brand-loader fixed inset-0 z-[100] flex min-h-dvh items-center justify-center bg-cream px-5 ${animationComplete ? 'rhea-brand-loader--complete' : ''}`}>
      <div
        role="progressbar"
        aria-label="Loading Rhea Notebook"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
        aria-valuetext={`${currentMessage}: ${progress}%`}
        className="flex w-full max-w-4xl flex-col items-center"
      >
        <svg className="h-auto w-full" viewBox="0 0 720 140" aria-hidden="true">
          <defs>
            <clipPath id="rhea-loader-wordmark">
              <text
                x="360"
                y="100"
                textAnchor="middle"
                className="font-display"
                fontSize="82"
                fontWeight="600"
                letterSpacing="-2"
              >
                Rhea Notebook
              </text>
            </clipPath>
          </defs>
          <text
            x="360"
            y="100"
            textAnchor="middle"
            className="font-display"
            fill="none"
            stroke="#1F4D3A"
            strokeWidth="1.5"
            fontSize="82"
            fontWeight="600"
            letterSpacing="-2"
          >
            Rhea Notebook
          </text>
          <g clipPath="url(#rhea-loader-wordmark)">
            <g className="rhea-brand-liquid-rise">
              <rect width="720" height="140" fill="#1F4D3A" />
              <g className="rhea-brand-liquid-wave">
                <path d={LIQUID_WAVE} fill="#76A77A" />
                <path d={LIQUID_WAVE} fill="#76A77A" transform="translate(720 0)" />
              </g>
            </g>
          </g>
        </svg>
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
        {!animationComplete && (
          <button
            type="button"
            onClick={() => {
              if (intervalRef.current !== null) window.clearInterval(intervalRef.current);
              intervalRef.current = null;
              setProgress(100);
              setSkipped(true);
              onComplete();
            }}
            className="mt-8 rounded-full border border-forest/30 px-4 py-2 font-mono text-[10px] uppercase tracking-[0.14em] text-forest transition-colors hover:border-forest hover:bg-forest/5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest"
          >
            Skip animation
          </button>
        )}
      </div>
    </div>
  );
}
