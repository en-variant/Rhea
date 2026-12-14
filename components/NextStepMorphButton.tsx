'use client';

import { useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight } from 'lucide-react';

interface NextStepMorphButtonProps {
  primaryLabel?: string;
  secondaryLabel?: string;
  onClick: () => void;
}

export function NextStepMorphButton({
  primaryLabel = 'Next',
  secondaryLabel = ': choose pages and sections',
  onClick,
}: NextStepMorphButtonProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [lockedHitWidth, setLockedHitWidth] = useState<number | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const prefersReducedMotion = useReducedMotion() ?? false;
  const isActive = isHovered || isFocused;

  const lockRestingWidth = () => {
    if (!buttonRef.current) return;
    setLockedHitWidth((width) => width ?? buttonRef.current?.offsetWidth ?? null);
  };

  const handleMouseEnter = () => {
    lockRestingWidth();
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    if (!isFocused) setLockedHitWidth(null);
  };

  const handleFocus = () => {
    lockRestingWidth();
    setIsFocused(true);
  };

  const handleBlur = () => {
    setIsFocused(false);
    if (!isHovered) setLockedHitWidth(null);
  };

  return (
    <div
      className="inline-flex items-center justify-end"
      style={
        isActive && lockedHitWidth !== null
          ? { minWidth: lockedHitWidth }
          : undefined
      }
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <motion.button
        ref={buttonRef}
        type="button"
        layout={!prefersReducedMotion}
        aria-label={`${primaryLabel}${secondaryLabel}`}
        onClick={onClick}
        onFocus={handleFocus}
        onBlur={handleBlur}
        whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
        transition={{
          layout: { type: 'spring', stiffness: 420, damping: 30 },
        }}
        className="relative inline-flex cursor-pointer items-center justify-center overflow-hidden rounded-2xl bg-[#1A4733] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-colors duration-200 hover:bg-[#133827] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A4733]"
      >
        <motion.span layout="position" className="relative z-10 whitespace-nowrap bg-inherit pr-0.5">
          {primaryLabel}
        </motion.span>

        <motion.span
          aria-hidden={isActive}
          initial={false}
          animate={{
            width: isActive ? 0 : 'auto',
            opacity: isActive ? 0 : 1,
            x: isActive ? -16 : 0,
          }}
          transition={{
            duration: prefersReducedMotion ? 0 : 0.26,
            ease: [0.16, 1, 0.3, 1],
          }}
          className="relative z-0 inline-block overflow-hidden whitespace-nowrap"
        >
          {secondaryLabel}
        </motion.span>

        <motion.span
          aria-hidden="true"
          initial={false}
          animate={{
            width: isActive ? 24 : 0,
            opacity: isActive ? 1 : 0,
            x: isActive ? 0 : -14,
          }}
          transition={{
            duration: prefersReducedMotion ? 0 : 0.26,
            ease: [0.16, 1, 0.3, 1],
          }}
          className="relative z-10 inline-flex items-center justify-end overflow-hidden"
        >
          <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={2.4} />
        </motion.span>
      </motion.button>
    </div>
  );
}
