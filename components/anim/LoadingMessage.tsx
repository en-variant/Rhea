'use client';

import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

const loadingLines = [
  'Laying out the example…',
  'Getting the details in place…',
  'Making room for your preview…',
];

export function LoadingMessage() {
  const reducedMotion = useReducedMotion() ?? false;
  const [lineIndex, setLineIndex] = useState(0);

  useEffect(() => {
    if (reducedMotion) return;
    const timer = window.setInterval(() => {
      setLineIndex((index) => (index + 1) % loadingLines.length);
    }, 1800);
    return () => window.clearInterval(timer);
  }, [reducedMotion]);

  return (
    <div className="flex min-h-[18rem] items-center justify-center border border-neutral-300 bg-[#f7f5ef] p-6 text-sm text-neutral-700" aria-label="Loading example" aria-live="polite">
      <motion.div
        className="w-full max-w-xs space-y-3"
        animate={reducedMotion ? { opacity: 1 } : { opacity: [0.58, 1, 0.58] }}
        transition={reducedMotion ? { duration: 0 } : { duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
      >
        <div className="h-2 w-2/5 rounded-full bg-neutral-400" aria-hidden="true" />
        <div className="h-2 w-full rounded-full bg-neutral-300" aria-hidden="true" />
        <div className="h-2 w-4/5 rounded-full bg-neutral-300" aria-hidden="true" />
        <p>{loadingLines[lineIndex]}</p>
      </motion.div>
    </div>
  );
}
