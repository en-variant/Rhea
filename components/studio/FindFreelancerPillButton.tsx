'use client';

import { useEffect, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { useReducedMotion } from 'framer-motion';
import { AnimatedButtonLabel } from '@/components/AnimatedButtonLabel';

interface FindFreelancerPillButtonProps {
  onFindFreelancer: () => void;
  label?: string;
}

export function FindFreelancerPillButton({
  onFindFreelancer,
  label = 'Find a freelancer',
}: FindFreelancerPillButtonProps) {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const [searching, setSearching] = useState(false);
  const timeoutRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current);
    },
    [],
  );

  const handleClick = () => {
    if (searching) return;
    if (prefersReducedMotion) {
      onFindFreelancer();
      return;
    }

    setSearching(true);
    timeoutRef.current = window.setTimeout(() => {
      timeoutRef.current = null;
      setSearching(false);
      onFindFreelancer();
    }, 520);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={searching}
      aria-busy={searching}
      className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-2xl border px-5 py-2.5 text-sm font-medium whitespace-nowrap transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1A3C2B] disabled:cursor-wait ${
        searching
          ? 'border-[#1A3C2B] bg-[#E8EFE9] text-[#153022] ring-1 ring-[#1A3C2B]/30'
          : 'border-[#D8D3C6] bg-[#F3EDE0] text-[#153022] hover:border-[#1A3C2B]/40 hover:bg-[#ECE4D2]'
      }`}
    >
      <Search
        className={`h-4 w-4 shrink-0 ${
          searching
            ? 'animate-search-sweep text-[#1A3C2B]'
            : 'text-[#1A3C2B]/60'
        }`}
        aria-hidden="true"
      />
      <AnimatedButtonLabel
        idleText={label}
        activeText="Searching…"
        isActive={searching}
      />
    </button>
  );
}
