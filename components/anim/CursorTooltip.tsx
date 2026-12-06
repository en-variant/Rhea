'use client';

import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion';
import type { Item } from '@/lib/schemas';
import { StatusBadge } from '@/components/StatusBadge';

interface CursorTooltipProps {
  id?: string;
  item: Item | null;
  x: number;
  y: number;
}

const EDGE_MARGIN = 12;
const CURSOR_OFFSET = 14;

function computeClampedBounds(
  rawX: number,
  rawY: number,
  width: number,
  height: number
): { left: number; top: number; maxLeft: number; maxTop: number } {
  if (typeof window === 'undefined') {
    return {
      left: rawX + CURSOR_OFFSET,
      top: rawY + CURSOR_OFFSET,
      maxLeft: Number.POSITIVE_INFINITY,
      maxTop: Number.POSITIVE_INFINITY,
    };
  }

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const maxLeft = Math.max(EDGE_MARGIN, vw - width - EDGE_MARGIN);
  const maxTop = Math.max(EDGE_MARGIN, vh - height - EDGE_MARGIN);

  let left = rawX + CURSOR_OFFSET;
  if (left + width + EDGE_MARGIN > vw) {
    left = rawX - width - CURSOR_OFFSET;
  }
  left = Math.max(EDGE_MARGIN, Math.min(left, maxLeft));

  let top = rawY + CURSOR_OFFSET;
  if (top + height + EDGE_MARGIN > vh) {
    top = rawY - height - CURSOR_OFFSET;
  }
  top = Math.max(EDGE_MARGIN, Math.min(top, maxTop));

  return { left, top, maxLeft, maxTop };
}

export function CursorTooltip({ id, item, x, y }: CursorTooltipProps) {
  const prefersReduced = useReducedMotion();
  const tooltipRef = useRef<HTMLDivElement>(null);
  const lastItemIdRef = useRef<string | null>(null);
  const boundsRef = useRef({ maxLeft: Number.POSITIVE_INFINITY, maxTop: Number.POSITIVE_INFINITY });

  const mouseX = useMotionValue(x + CURSOR_OFFSET);
  const mouseY = useMotionValue(y + CURSOR_OFFSET);

  // Critically damped spring + per-frame output clamping prevent overshoot outside viewport
  const springX = useSpring(mouseX, { stiffness: 420, damping: 44 });
  const springY = useSpring(mouseY, { stiffness: 420, damping: 44 });

  const clampedLeft = useTransform(springX, (v) =>
    Math.max(EDGE_MARGIN, Math.min(v, boundsRef.current.maxLeft))
  );
  const clampedTop = useTransform(springY, (v) =>
    Math.max(EDGE_MARGIN, Math.min(v, boundsRef.current.maxTop))
  );

  const syncPosition = useCallback(
    (jumpImmediately: boolean) => {
      const el = tooltipRef.current;
      if (!el || !item) return;

      // Measure untransformed layout dimensions (immune to CSS/Framer scale transforms)
      const width = el.offsetWidth || 300;
      const height = el.offsetHeight || 140;
      const { left, top, maxLeft, maxTop } = computeClampedBounds(x, y, width, height);
      boundsRef.current = { maxLeft, maxTop };

      if (jumpImmediately || prefersReduced) {
        mouseX.jump(left);
        mouseY.jump(top);
        springX.jump(left);
        springY.jump(top);
      } else {
        mouseX.set(left);
        mouseY.set(top);
      }
    },
    [item, x, y, mouseX, mouseY, springX, springY, prefersReduced]
  );

  useLayoutEffect(() => {
    if (!item) {
      lastItemIdRef.current = null;
      return;
    }

    const isNewItem = lastItemIdRef.current !== item.id;
    lastItemIdRef.current = item.id;
    syncPosition(isNewItem);
  }, [item, syncPosition]);

  useEffect(() => {
    if (!item) return;
    const el = tooltipRef.current;
    if (!el) return;

    const handleResize = () => syncPosition(true);
    window.addEventListener('resize', handleResize);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => syncPosition(true));
      observer.observe(el);
    }

    return () => {
      window.removeEventListener('resize', handleResize);
      observer?.disconnect();
    };
  }, [item, syncPosition]);

  if (!item) return null;

  return (
    <motion.div
      id={id}
      ref={tooltipRef}
      role="tooltip"
      initial={prefersReduced ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: prefersReduced ? 0 : 0.14 }}
      style={{
        left: prefersReduced ? mouseX : clampedLeft,
        top: prefersReduced ? mouseY : clampedTop,
      }}
      className="pointer-events-none fixed z-50 w-max max-w-[min(20rem,calc(100vw-24px))] max-h-[calc(100vh-24px)] overflow-y-auto rounded-xl border border-forest/20 bg-cream p-3 shadow-lg"
    >
      <div className="flex items-center justify-between gap-2 mb-1">
        <span className="font-display text-sm font-semibold text-forestDeep">{item.topic}</span>
        <StatusBadge label={item.label} compact />
      </div>
      {item.quote && (
        <p className="font-mono text-xs text-forest bg-creamSoft px-2 py-1 rounded mb-1.5 break-words">
          &ldquo;{item.quote.text}&rdquo;
        </p>
      )}
      <p className="text-xs text-forestDeep/85 leading-snug">{item.reason}</p>
    </motion.div>
  );
}
