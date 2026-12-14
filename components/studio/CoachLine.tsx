'use client';

import { useEffect } from 'react';
import { Sparkles } from 'lucide-react';
import { COACH_DEFAULTS, type StudioStep } from '@/lib/studio/copy';
import { useDesignStore } from '@/lib/studio/store';

interface CoachLineProps {
  step: StudioStep;
}

export function CoachLine({ step }: CoachLineProps) {
  const coachMessage = useDesignStore((s) => s.ui.coachMessage);
  const setCoachMessage = useDesignStore((s) => s.setCoachMessage);

  useEffect(() => {
    if (!coachMessage) return;
    const timer = setTimeout(() => {
      setCoachMessage(null);
    }, 4000);
    return () => clearTimeout(timer);
  }, [coachMessage, setCoachMessage]);

  const text = coachMessage ?? COACH_DEFAULTS[step];

  return (
    <div
      aria-live="polite"
      className="flex h-10 shrink-0 items-center gap-2 border-b border-forest/15 bg-creamSoft/60 px-4 text-xs font-medium text-forestDeep"
    >
      <Sparkles className="h-3.5 w-3.5 shrink-0 text-forest" aria-hidden="true" />
      <span className="truncate">{text}</span>
    </div>
  );
}
