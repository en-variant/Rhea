'use client';

import { useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { AnimatedButtonLabel } from '@/components/AnimatedButtonLabel';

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
        className="relative inline-flex cursor-pointer items-center justify-center gap-1.5 overflow-hidden rounded-2xl bg-[#1A4733] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-colors duration-200 hover:bg-[#133827] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A4733]"
      >
        <AnimatedButtonLabel
          idleText={`${primaryLabel}${secondaryLabel}`}
          activeText={primaryLabel}
          isActive={isActive}
        />
        <span
          aria-hidden="true"
          className={`relative z-10 inline-flex h-4 w-4 shrink-0 items-center justify-center overflow-hidden transition-opacity duration-200 motion-reduce:transition-none ${
            isActive ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={2.4} />
        </span>
      </motion.button>
    </div>
  );
}
