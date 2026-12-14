'use client';

import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';

interface PercentageSelectorProps {
  options?: number[];
  value: number;
  onChange: (value: number) => void;
  label?: string;
}

export function PercentageSelector({
  options = [30, 45, 60],
  value,
  onChange,
  label = 'Intensity',
}: PercentageSelectorProps) {
  const [animTrigger, setAnimTrigger] = useState(0);
  const [displayValue, setDisplayValue] = useState(value);
  const prefersReducedMotion = useReducedMotion() ?? false;

  useEffect(() => {
    if (animTrigger === 0 || prefersReducedMotion) {
      return;
    }

    let frameId = 0;
    const duration = 520;
    const startTime = performance.now();

    const tick = (now: number) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(eased * value));

      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [value, animTrigger, prefersReducedMotion]);

  const shownValue = animTrigger === 0 || prefersReducedMotion ? value : displayValue;

  const handleSelect = (pct: number) => {
    setDisplayValue(prefersReducedMotion ? pct : 0);
    setAnimTrigger((key) => key + 1);
    onChange(pct);
  };

  const motionTransition = {
    duration: prefersReducedMotion ? 0 : 0.52,
    ease: [0.16, 1, 0.3, 1] as const,
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between text-xs font-semibold text-[#3C594E]">
        <span>{label}</span>
        <span className="inline-block min-w-[4ch] text-right tabular-nums text-[#0B3B2E]">
          {shownValue}%
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2.5" role="radiogroup" aria-label={label}>
        {options.map((pct) => {
          const isSelected = value === pct;

          return (
            <button
              key={pct}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => handleSelect(pct)}
              className={`relative min-w-[66px] cursor-pointer overflow-hidden rounded-xl border px-4 py-2 text-sm font-semibold tabular-nums transition-colors duration-200 ${
                isSelected
                  ? 'border-[#1A4733] text-white'
                  : 'border-[#C9C3B0] bg-[#FAF8F2] text-[#0B3B2E] hover:border-[#1A4733]/60 hover:bg-white'
              }`}
            >
              {isSelected && (
                <motion.span
                  key={`${pct}-${animTrigger}`}
                  aria-hidden="true"
                  initial={animTrigger > 0 ? { scaleX: 0 } : false}
                  animate={{ scaleX: 1 }}
                  transition={motionTransition}
                  style={{ transformOrigin: 'left center' }}
                  className="absolute inset-0 bg-[#1A4733]"
                />
              )}

              {isSelected && (
                <motion.span
                  key={`bar-${pct}-${animTrigger}`}
                  aria-hidden="true"
                  initial={animTrigger > 0 ? { scaleX: 0 } : false}
                  animate={{ scaleX: pct / 100 }}
                  transition={motionTransition}
                  style={{ transformOrigin: 'left center' }}
                  className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#A7D7C5]"
                />
              )}

              <span className="relative z-10 inline-block min-w-[4ch]">
                {isSelected ? `${shownValue}%` : `${pct}%`}
              </span>
            </button>
          );
        })}
      </div>

      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E2DDD0]" aria-hidden="true">
        <motion.div
          key={`track-${value}-${animTrigger}`}
          initial={animTrigger > 0 ? { scaleX: 0 } : false}
          animate={{ scaleX: value / 100 }}
          transition={motionTransition}
          style={{ transformOrigin: 'left center' }}
          className="h-full w-full rounded-full bg-[#1A4733]"
        />
      </div>
    </div>
  );
}
