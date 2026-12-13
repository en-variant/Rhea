'use client';

import { useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

const SESSION_KEY = 'rhea-underline-drawn';

export function HandUnderline({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const prefersReduced = useReducedMotion() ?? false;
  const [drawn, setDrawn] = useState(true);

  useEffect(() => {
    if (prefersReduced) {
      return;
    }
    try {
      if (window.sessionStorage.getItem(SESSION_KEY) === '1') {
        return;
      }
      const id = requestAnimationFrame(() => {
        setDrawn(true);
        window.sessionStorage.setItem(SESSION_KEY, '1');
      });
      return () => cancelAnimationFrame(id);
    } catch {
      // Ignore storage failures
    }
  }, [prefersReduced]);

  return (
    <span className={`relative inline-block font-hand text-[1.12em] text-[#B8432F] ${className}`}>
      {children}
      <svg
        aria-hidden="true"
        viewBox="0 0 180 14"
        preserveAspectRatio="none"
        className="pointer-events-none absolute -bottom-1 left-0 h-2.5 w-full overflow-visible"
      >
        <path
          d="M 2 9 Q 45 2, 92 8 T 178 6"
          fill="none"
          stroke="#B8432F"
          strokeWidth="2.6"
          strokeLinecap="round"
          style={{
            strokeDasharray: 200,
            strokeDashoffset: drawn || prefersReduced ? 0 : 200,
            transition: prefersReduced
              ? 'none'
              : 'stroke-dashoffset 600ms cubic-bezier(0.33, 1, 0.68, 1)',
          }}
        />
      </svg>
    </span>
  );
}
