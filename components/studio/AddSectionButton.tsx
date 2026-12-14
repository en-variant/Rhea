'use client';

import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';

interface AddSectionButtonProps {
  onAddSection: () => void;
  label?: string;
  containerClassName?: string;
}

export function AddSectionButton({
  onAddSection,
  label = '+ Add a section',
  containerClassName = '',
}: AddSectionButtonProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [clickSpinCount, setClickSpinCount] = useState(0);
  const prefersReducedMotion = useReducedMotion() ?? false;
  const visibleLabel = label.replace(/^\+\s*/, '');

  const handleClick = () => {
    setClickSpinCount((count) => count + 1);
    onAddSection();
  };

  return (
    <div
      className={`relative flex w-full items-center justify-center py-3 ${containerClassName}`}
    >
      <motion.span
        aria-hidden="true"
        initial={false}
        animate={{
          scaleX: isHovered ? 1 : 0.35,
          opacity: isHovered ? 0.85 : 0.3,
        }}
        transition={{
          duration: prefersReducedMotion ? 0 : 0.25,
          ease: [0.16, 1, 0.3, 1],
        }}
        className="pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-1/2 origin-center bg-gradient-to-r from-transparent via-forest/50 to-transparent"
      />

      <motion.button
        type="button"
        data-tour="add-section"
        aria-label={label}
        onClick={handleClick}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onFocus={() => setIsHovered(true)}
        onBlur={() => setIsHovered(false)}
        whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
        className="relative z-10 inline-flex min-h-11 items-center gap-2.5 overflow-hidden rounded-2xl border border-[#C9C3B0] bg-[#F5F1E4] px-5 py-2.5 text-sm font-semibold text-[#183C2D] shadow-xs transition-colors duration-200 hover:border-[#1A4733] hover:bg-white cursor-pointer"
      >
        <motion.span
          aria-hidden="true"
          animate={{
            rotate: prefersReducedMotion
              ? 0
              : clickSpinCount * 180 + (isHovered ? 90 : 0),
            scale: !prefersReducedMotion && isHovered ? 1.08 : 1,
          }}
          transition={{
            type: 'spring',
            stiffness: 360,
            damping: 20,
            duration: prefersReducedMotion ? 0 : undefined,
          }}
          className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#1A4733] text-white"
        >
          <svg
            viewBox="0 0 16 16"
            className="h-3.5 w-3.5"
            fill="none"
          >
            <path
              d="M8 3.2V12.8M3.2 8H12.8"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </motion.span>

        <span className="min-w-0 overflow-hidden whitespace-nowrap">{visibleLabel}</span>

        <span className="relative h-5 w-5 shrink-0 overflow-hidden" aria-hidden="true">
          <motion.span
            initial={false}
            animate={{
              opacity: isHovered ? 1 : 0,
              x: isHovered ? 0 : -4,
              scale: isHovered ? 1 : 0.85,
            }}
            transition={{
              duration: prefersReducedMotion ? 0 : 0.2,
              ease: 'easeOut',
            }}
            className="absolute inset-0 rounded-[3px] border border-[#1A4733]/55 bg-white/70"
          />
          <motion.span
            initial={false}
            animate={{
              opacity: isHovered ? 1 : 0,
              x: isHovered ? 0 : -4,
            }}
            transition={{
              duration: prefersReducedMotion ? 0 : 0.2,
              ease: 'easeOut',
            }}
            className="absolute left-1 top-[6px] h-[2px] w-3 rounded-full bg-[#1A4733]"
          />
          <motion.span
            initial={false}
            animate={{
              opacity: isHovered ? 0.75 : 0,
              x: isHovered ? 0 : -4,
            }}
            transition={{
              duration: prefersReducedMotion ? 0 : 0.2,
              ease: 'easeOut',
            }}
            className="absolute left-1 top-[11px] h-[2px] w-2 rounded-full bg-[#1A4733]"
          />
        </span>
      </motion.button>
    </div>
  );
}
