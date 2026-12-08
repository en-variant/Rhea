'use client';

import { useReducedMotion } from 'framer-motion';

export const motionDuration = {
  instant: 0.1,
  fast: 0.15,
  base: 0.25,
  stepChange: 0.3,
  slow: 0.4,
} as const;

export const motionEase = {
  standard: [0.22, 1, 0.36, 1] as const,
  exit: [0.4, 0, 1, 1] as const,
};

export const gentleSpring = { type: 'spring' as const, stiffness: 300, damping: 30 };

export const motionVariants = {
  fadeUp: { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: { duration: motionDuration.base, ease: motionEase.standard } },
  fade: { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: motionDuration.base, ease: motionEase.standard } },
  slideInRight: { initial: { opacity: 0, x: 12 }, animate: { opacity: 1, x: 0 }, transition: { duration: motionDuration.base, ease: motionEase.standard } },
  stepChange: { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -12 }, transition: { duration: motionDuration.stepChange, ease: motionEase.standard } },
  stagger: { delayChildren: 0, staggerChildren: 0.06 },
} as const;

export function useMotionOk() {
  return !(useReducedMotion() ?? false);
}
