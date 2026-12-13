'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useReducedMotion } from 'framer-motion';

export type DeviceMode = 'desktop' | 'tablet' | 'mobile';

export const DEVICE_WIDTHS: Record<DeviceMode, number> = {
  desktop: 1100,
  tablet: 768,
  mobile: 390,
};

interface DeviceFrameProps {
  device: DeviceMode;
  children: ReactNode;
}

export function DeviceFrame({ device, children }: DeviceFrameProps) {
  const prefersReduced = useReducedMotion();
  const outerRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const targetWidth = DEVICE_WIDTHS[device];
  const [scale, setScale] = useState(1);
  const [innerHeight, setInnerHeight] = useState<number | null>(null);

  useEffect(() => {
    const outer = outerRef.current;
    if (!outer) return;

    const updateScale = () => {
      const available = outer.clientWidth;
      if (available > 0) {
        setScale(Math.min(1, available / targetWidth));
      }
    };

    updateScale();
    if (typeof ResizeObserver === 'undefined') return;

    const ro = new ResizeObserver(updateScale);
    ro.observe(outer);
    return () => ro.disconnect();
  }, [targetWidth]);

  useEffect(() => {
    const inner = innerRef.current;
    if (!inner || typeof ResizeObserver === 'undefined') return;

    const updateHeight = () => {
      setInnerHeight(inner.offsetHeight);
    };
    updateHeight();
    const ro = new ResizeObserver(updateHeight);
    ro.observe(inner);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const el = frameRef.current;
    if (!el || prefersReduced) return;
    el.dataset.resizing = 'true';
    const timer = window.setTimeout(() => {
      delete el.dataset.resizing;
    }, 420);
    return () => {
      window.clearTimeout(timer);
      delete el.dataset.resizing;
    };
  }, [device, prefersReduced]);

  const scaledHeight = innerHeight ? Math.ceil(innerHeight * scale) : undefined;

  return (
    <div
      ref={outerRef}
      className="w-full flex flex-col items-center overflow-x-hidden"
    >
      <div
        style={{
          width: Math.round(targetWidth * scale),
          height: scaledHeight,
          position: 'relative',
          transition: prefersReduced
            ? 'none'
            : 'width 360ms cubic-bezier(0.22, 1, 0.36, 1)',
          contain: 'layout paint',
        }}
      >
        <div
          ref={(el) => {
            innerRef.current = el;
            frameRef.current = el;
          }}
          data-testid="device-frame-inner"
          data-device-width={targetWidth}
          style={{
            width: targetWidth,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
            transition: prefersReduced
              ? 'none'
              : 'transform 360ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
          className="rounded-xl border border-forest/15 bg-white shadow-sm overflow-hidden motion-reduce:transition-none!"
        >
          {children}
        </div>
      </div>
    </div>
  );
}
