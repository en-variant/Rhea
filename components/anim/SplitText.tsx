'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { motionDuration, motionEase, useMotionOk } from '@/lib/motion';

interface SplitTextProps {
  text: string;
  className?: string;
  delay?: number;
  revealOnce?: boolean;
}

export function SplitText({ text, className = '', delay = 0, revealOnce = false }: SplitTextProps) {
  const motionOk = useMotionOk();
  const [shouldReveal, setShouldReveal] = useState(false);

  useEffect(() => {
    if (!motionOk || !revealOnce) return;
    const key = 'rhea:paste-headline-revealed';
    if (window.sessionStorage.getItem(key)) return;
    window.sessionStorage.setItem(key, 'true');
    const frame = window.requestAnimationFrame(() => setShouldReveal(true));
    return () => window.cancelAnimationFrame(frame);
  }, [motionOk, revealOnce]);

  const words = text.split(' ');
  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((word, index) => {
          const animate = shouldReveal && index < 4;
          return (
            <motion.span
              key={index}
              initial={animate ? { opacity: 0, y: 12 } : false}
              animate={{ opacity: 1, y: 0 }}
              transition={animate ? { duration: motionDuration.base, delay: delay + index * 0.06, ease: motionEase.standard } : { duration: 0 }}
              className="inline-block mr-[0.26em] last:mr-0"
            >
              {word}
            </motion.span>
          );
        })}
      </span>
    </span>
  );
}
