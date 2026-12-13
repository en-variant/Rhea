'use client';

import { CheckCircle2, CircleDashed, Waves } from 'lucide-react';
import type { Label } from '@/lib/schemas';

interface StatusBadgeProps {
  label: Label;
  compact?: boolean;
}

const CONFIG: Record<
  Label,
  {
    text: string;
    classes: string;
    Icon: typeof CheckCircle2;
  }
> = {
  confirmed: {
    text: 'Confirmed',
    classes: 'bg-forest/12 text-forest border-forest/30',
    Icon: CheckCircle2,
  },
  unclear: {
    text: 'Unclear',
    classes: 'bg-gold/20 text-forestDeep border-gold/50',
    Icon: Waves,
  },
  missing: {
    text: 'Missing',
    classes: 'bg-coral/15 text-forestDeep border-coral/45',
    Icon: CircleDashed,
  },
};

export function StatusBadge({ label, compact = false }: StatusBadgeProps) {
  const { text, classes, Icon } = CONFIG[label];

  return (
    <span
      data-status-badge=""
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap no-underline rounded-full border font-medium ${classes} ${
        compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-xs'
      }`}
    >
      <Icon className={compact ? 'w-3 h-3 shrink-0' : 'w-3.5 h-3.5 shrink-0'} aria-hidden="true" />
      <span className="whitespace-nowrap no-underline">{text}</span>
    </span>
  );
}
