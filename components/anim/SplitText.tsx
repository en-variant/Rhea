'use client';

import { motion, useReducedMotion } from 'framer-motion';

interface SplitTextProps {
  text: string;
  className?: string;
  delay?: number;
}

export function SplitText({ text, className = '', delay = 0 }: SplitTextProps) {
  const prefersReduced = useReducedMotion();
  const words = text.split(' ');

  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((word, index) => (
          <motion.span
            key={`${index}-${word}`}
            initial={prefersReduced ? false : { opacity: 0, clipPath: 'inset(0 100% 0 0)' }}
            animate={{ opacity: 1, clipPath: 'inset(0 0 0 0)' }}
            transition={
              prefersReduced
                ? { duration: 0 }
                : {
                    duration: 0.35,
                    delay: delay + index * 0.045,
                    ease: [0.22, 1, 0.36, 1],
                  }
            }
            className="inline-block mr-[0.26em] last:mr-0"
          >
            {word}
          </motion.span>
        ))}
      </span>
    </span>
  );
}
