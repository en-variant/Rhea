'use client';

import { useEffect, useRef } from 'react';
import { CheckCircle2, CircleDashed, CircleHelp } from 'lucide-react';
import { gsap } from 'gsap';
import type { Label } from '@/lib/schemas';

interface StatusBadgeProps {
  label: Label;
  compact?: boolean;
  stampIn?: boolean;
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
    classes: 'bg-gold/20 text-forestDeep border-gold/50 wavy-underline',
    Icon: CircleHelp,
  },
  missing: {
    text: 'Missing',
    classes: 'bg-coral/15 text-forestDeep border-coral/45',
    Icon: CircleDashed,
  },
};

export function StatusBadge({ label, compact = false, stampIn = false }: StatusBadgeProps) {
  const { text, classes, Icon } = CONFIG[label];
  const iconRef = useRef<SVGSVGElement>(null);
  const badgeRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const icon = iconRef.current;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const context = gsap.context(() => {
      if (stampIn && badgeRef.current) {
        gsap.fromTo(
          badgeRef.current,
          { scale: 2.2, rotate: label === 'confirmed' ? -8 : label === 'unclear' ? 8 : -6, opacity: 0 },
          { scale: 1, rotate: 0, opacity: 1, duration: 0.45, ease: 'power4.out' },
        );
      }
      if (!icon) return;
      if (label === 'confirmed') {
        const strokes = Array.from(
          icon.querySelectorAll<SVGGeometryElement>('path, circle, polyline, line'),
        ).filter((stroke) => typeof stroke.getTotalLength === 'function');
        strokes.forEach((stroke) => {
          const length = stroke.getTotalLength();
          gsap.set(stroke, {
            strokeDasharray: length,
            strokeDashoffset: length,
          });
        });
        const timeline = gsap.timeline();
        timeline.fromTo(
          icon,
          { scale: 0.55, rotation: -32, autoAlpha: 0 },
          {
            scale: 1,
            rotation: 0,
            autoAlpha: 1,
            duration: 0.55,
            ease: 'back.out(1.7)',
          },
        ).to(
          strokes,
          {
            strokeDashoffset: 0,
            duration: 0.38,
            stagger: 0.08,
            ease: 'power2.out',
            clearProps: 'strokeDasharray,strokeDashoffset',
          },
          0.08,
        );
      } else if (label === 'unclear') {
        gsap.fromTo(
          icon,
          { scale: 0.72, autoAlpha: 0.65 },
          {
            scale: 1,
            autoAlpha: 1,
            duration: 0.5,
            ease: 'sine.inOut',
            repeat: 1,
            yoyo: true,
            clearProps: 'transform,opacity,visibility',
          },
        );
      } else {
        gsap.fromTo(
          icon,
          { scale: 0.45, rotation: -35, autoAlpha: 0 },
          {
            scale: 1,
            rotation: 0,
            autoAlpha: 1,
            duration: 0.6,
            ease: 'elastic.out(1, 0.45)',
          },
        );
      }
    }, icon ?? badgeRef.current ?? undefined);

    return () => context.revert();
  }, [label, stampIn]);

  return (
    <span
      ref={badgeRef}
      data-anim={stampIn ? 'status-pill' : undefined}
      data-status-badge={label}
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium ${classes} ${
        compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-xs'
      }`}
    >
      <Icon ref={iconRef} className={compact ? 'w-3 h-3 shrink-0' : 'w-3.5 h-3.5 shrink-0'} aria-hidden="true" />
      <span>{text}</span>
    </span>
  );
}
