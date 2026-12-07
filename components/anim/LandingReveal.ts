'use client';

import type { MotionProps } from 'framer-motion';

export type LandingRevealDirection = 'left' | 'right' | 'up' | 'down';

interface LandingRevealOptions {
  delay?: number;
  distance?: number;
  duration?: number;
}

export type LandingRevealProps = MotionProps & {
  'data-entrance': '';
};

const EASE_POWER3_OUT = [0.33, 1, 0.68, 1] as const;

export function getLandingRevealProps(
  direction: LandingRevealDirection,
  reducedMotion: boolean,
  loaderDone: boolean,
  { delay = 0, distance = 60, duration = 0.9 }: LandingRevealOptions = {},
): LandingRevealProps {
  const axis = direction === 'left' || direction === 'right' ? 'x' : 'y';
  const offset = direction === 'left' ? -distance
    : direction === 'right' ? distance
      : direction === 'down' ? -distance
        : distance;

  return {
    'data-entrance': '',
    initial: reducedMotion ? false : { opacity: 0, [axis]: offset },
    whileInView:
      reducedMotion || !loaderDone
        ? undefined
        : { opacity: 1, visibility: 'visible', [axis]: 0 },
    viewport: {
      once: true,
      amount: 0.01,
      margin: '0px 0px -20% 0px',
    },
    transition: {
      duration: reducedMotion ? 0 : duration,
      delay: reducedMotion ? 0 : delay,
      ease: EASE_POWER3_OUT,
    },
  };
}
