'use client';

import { useEffect } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import type { Item } from '@/lib/schemas';
import { StatusBadge } from '@/components/StatusBadge';

interface CursorTooltipProps {
  item: Item | null;
  x: number;
  y: number;
}

export function CursorTooltip({ item, x, y }: CursorTooltipProps) {
  const prefersReduced = useReducedMotion();
  const mouseX = useMotionValue(x + 14);
  const mouseY = useMotionValue(y + 14);

  const springX = useSpring(mouseX, { stiffness: 360, damping: 30 });
  const springY = useSpring(mouseY, { stiffness: 360, damping: 30 });

  useEffect(() => {
    mouseX.set(x + 14);
    mouseY.set(y + 14);
  }, [x, y, mouseX, mouseY]);

  if (!item) return null;

  return (
    <motion.div
      role="tooltip"
      initial={prefersReduced ? false : { opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0 }}
      style={{
        left: prefersReduced ? x + 14 : springX,
        top: prefersReduced ? y + 14 : springY,
      }}
      className="pointer-events-none fixed z-50 max-w-xs rounded-xl border border-forest/20 bg-cream p-3 shadow-lg"
    >
      <div className="flex items-center justify-between gap-2 mb-1">
        <span className="font-display text-sm font-semibold text-forestDeep">{item.topic}</span>
        <StatusBadge label={item.label} compact />
      </div>
      {item.quote && (
        <p className="font-mono text-xs text-forest bg-creamSoft px-2 py-1 rounded mb-1.5">
          &ldquo;{item.quote.text}&rdquo;
        </p>
      )}
      <p className="text-xs text-forestDeep/80 leading-snug">{item.reason}</p>
    </motion.div>
  );
}
