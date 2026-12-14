'use client';

import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Trash2 } from 'lucide-react';
import { AnimatedButtonLabel } from '@/components/AnimatedButtonLabel';

export function DevClearStorageButton() {
  const [cleared, setCleared] = useState(false);
  const reloadTimerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (reloadTimerRef.current !== null) {
        window.clearTimeout(reloadTimerRef.current);
      }
    },
    [],
  );

  const handleClear = () => {
    if (cleared) return;
    setCleared(true);
    try {
      window.localStorage.clear();
      window.sessionStorage.clear();
    } catch {
      // Ignore storage errors
    }
    reloadTimerRef.current = window.setTimeout(() => {
      window.location.reload();
    }, 420);
  };

  return (
    <button
      type="button"
      onClick={handleClear}
      disabled={cleared}
      aria-busy={cleared || undefined}
      aria-label="Clear local storage"
      title="Clear localStorage & sessionStorage and reload"
      className="print:hidden fixed bottom-3 right-3 z-30 inline-flex items-center gap-1.5 rounded-full border border-cream/25 bg-forestDeep px-3 py-1.5 text-[11px] font-medium text-cream shadow-md hover:bg-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer"
    >
      <span className="relative flex h-4 w-4 shrink-0 items-center justify-center overflow-hidden">
        <motion.span
          animate={cleared ? { rotate: [0, -14, 7, 0], y: [0, -1, 0, 0] } : { rotate: 0, y: 0 }}
          transition={{ duration: 0.32, ease: 'easeOut' }}
          className="inline-flex items-center justify-center"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
        </motion.span>
      </span>
      <AnimatedButtonLabel
        idleText="Clear storage"
        activeText="Cleared!"
        isActive={cleared}
      />
    </button>
  );
}
