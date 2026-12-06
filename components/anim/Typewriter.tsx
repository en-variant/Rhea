'use client';

import { useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

interface TypewriterProps {
  text: string;
  className?: string;
  speedMs?: number;
}

export function Typewriter({ text, className = '', speedMs = 18 }: TypewriterProps) {
  const prefersReduced = useReducedMotion();
  const [state, setState] = useState({ source: text, count: 0 });

  const visibleLength = prefersReduced
    ? text.length
    : state.source === text
    ? state.count
    : 0;

  useEffect(() => {
    if (prefersReduced || !text) return;

    let count = 0;
    const interval = setInterval(() => {
      count += 1;
      setState({ source: text, count });
      if (count >= text.length) {
        clearInterval(interval);
      }
    }, speedMs);

    return () => clearInterval(interval);
  }, [text, speedMs, prefersReduced]);

  const isTyping = !prefersReduced && visibleLength < text.length;

  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {text.slice(0, visibleLength)}
        {isTyping && (
          <span className="relative inline-block w-0 align-middle">
            <span className="inline-block w-[2px] h-[0.95em] bg-forest align-middle motion-safe:animate-pulse" />
          </span>
        )}
        {visibleLength < text.length && (
          <span className="invisible select-none">{text.slice(visibleLength)}</span>
        )}
      </span>
    </span>
  );
}
