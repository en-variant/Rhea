import { useEffect, useRef, useState, type RefObject } from 'react';

export interface ZoomTransform {
  x: number;
  y: number;
  scale: number;
}

const initialTransform: ZoomTransform = { x: 0, y: 0, scale: 1 };

export function useZoom(
  containerRef: RefObject<HTMLElement | null>,
  targetRef: RefObject<HTMLElement | null>,
  active: boolean,
  durationMs: number,
  reducedMotion: boolean,
) {
  const [transform, setTransform] = useState(initialTransform);
  const transformRef = useRef(transform);

  useEffect(() => {
    transformRef.current = transform;
  }, [transform]);

  useEffect(() => {
    if (!active) return;

    const measure = () => {
      const container = containerRef.current;
      const target = targetRef.current;
      if (!container || !target) return;
      const containerRect = container.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      const current = transformRef.current;
      const width = targetRect.width / current.scale;
      const height = targetRect.height / current.scale;
      if (!containerRect.width || !containerRect.height || !width || !height) return;
      const left = (targetRect.left - containerRect.left - current.x) / current.scale;
      const top = (targetRect.top - containerRect.top - current.y) / current.scale;
      const scale = Math.min((containerRect.width / width) * 0.8, 4);
      const next = {
        x: containerRect.width / 2 - (left + width / 2) * scale,
        y: containerRect.height / 2 - (top + height / 2) * scale,
        scale,
      };
      setTransform((previous) => {
        if (Math.abs(previous.x - next.x) < 0.5 && Math.abs(previous.y - next.y) < 0.5 && Math.abs(previous.scale - next.scale) < 0.005) return previous;
        return next;
      });
    };

    const timer = reducedMotion ? null : window.setTimeout(measure, 250);
    if (reducedMotion) measure();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    if (containerRef.current) observer?.observe(containerRef.current);
    if (targetRef.current) observer?.observe(targetRef.current);
    window.addEventListener('resize', measure);
    return () => {
      if (timer !== null) window.clearTimeout(timer);
      observer?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [active, containerRef, durationMs, reducedMotion, targetRef]);

  return {
    transform,
    transition: reducedMotion
      ? { duration: 0 }
      : { duration: durationMs / 1000, ease: [0.22, 1, 0.36, 1] as const },
  };
}
