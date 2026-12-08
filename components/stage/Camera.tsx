'use client';

import { Button } from '@/components/ui/Button';


import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { gentleSpring, motionDuration } from '@/lib/motion';
import type { RegionId } from '@/lib/schemas';
import { cameraTransform, overviewTransform, type CameraRect } from '@/lib/preview/camera';
import { MiniPage } from './MiniPage';

type CameraPhase = 'overview' | 'zooming' | 'live';

interface CameraProps {
  region: RegionId;
  seenZoom: boolean;
  onComplete: () => void;
  explainer: string;
  children: ReactNode;
}

interface RegionBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function Camera({ region, seenZoom, onComplete, explainer, children }: CameraProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const regionsRef = useRef<Partial<Record<RegionId, HTMLDivElement | null>>>({});
  const timerRef = useRef<number | null>(null);
  const phaseRef = useRef<CameraPhase>('overview');
  const measureRef = useRef<() => void>(() => undefined);
  const reducedMotion = useReducedMotion() ?? false;
  const [phase, setPhase] = useState<CameraPhase>(reducedMotion ? 'live' : 'overview');
  const [transform, setTransform] = useState({ x: 0, y: 0, scale: 1 });
  const [targetBox, setTargetBox] = useState<RegionBox | null>(null);
  const duration = reducedMotion ? 0 : seenZoom ? motionDuration.base : motionDuration.slow;
  const [returning, setReturning] = useState(false);
  const [skipInstant, setSkipInstant] = useState(false);

  const registerRegion = useCallback((id: RegionId, node: HTMLDivElement | null) => {
    regionsRef.current[id] = node;
  }, []);

  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    const page = pageRef.current;
    const target = regionsRef.current[region];
    if (!viewport || !page || !target) return;

    const measure = () => {
      const viewportRect = viewport.getBoundingClientRect();
      const pageRect = page.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      if (!viewportRect.width || !viewportRect.height || !page.offsetWidth || !page.offsetHeight) return;
      const matrix = page.parentElement ? getComputedStyle(page.parentElement).transform : 'none';
      const matrixValues = matrix.match(/^matrix\(([^)]+)\)$/)?.[1]?.split(',').map(Number);
      const pageScale = matrixValues?.[0] || 1;
      const viewportSize: CameraRect = { x: 0, y: 0, width: viewportRect.width, height: viewportRect.height };
      const pageSize: CameraRect = { x: 0, y: 0, width: page.offsetWidth, height: page.offsetHeight };
      const localTarget: CameraRect = {
        x: (targetRect.left - pageRect.left) / pageScale,
        y: (targetRect.top - pageRect.top) / pageScale,
        width: targetRect.width / pageScale,
        height: targetRect.height / pageScale,
      };
      setTargetBox({ x: localTarget.x, y: localTarget.y, width: localTarget.width, height: localTarget.height });
      setTransform(phaseRef.current === 'overview'
        ? overviewTransform(viewportSize, pageSize)
        : cameraTransform(viewportSize, localTarget));
    };

    measureRef.current = measure;
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(viewport);
    observer?.observe(page);
    observer?.observe(target);
    window.addEventListener('resize', measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [region]);

  useLayoutEffect(() => {
    phaseRef.current = phase;
    measureRef.current();
  }, [phase]);

  useEffect(() => {
    if (reducedMotion) {
      timerRef.current = window.setTimeout(() => {
        phaseRef.current = 'live';
        setPhase('live');
        onComplete();
      }, 0);
    } else {
      timerRef.current = window.setTimeout(() => {
        phaseRef.current = 'zooming';
        setPhase('zooming');
      }, 300);
    }
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, [onComplete, reducedMotion]);

  const finishZoom = () => {
    if (skipInstant) {
      setSkipInstant(false);
    } else if (returning && phase === 'overview') {
      setReturning(false);
    } else if (phase === 'zooming') {
      phaseRef.current = 'live';
      setPhase('live');
      onComplete();
    }
  };

  useEffect(() => {
    if (phase !== 'zooming') return;
    const complete = window.setTimeout(() => {
      if (phaseRef.current !== 'zooming') return;
      phaseRef.current = 'live';
      setPhase('live');
      onComplete();
    }, duration * 1000 + 150);
    return () => window.clearTimeout(complete);
  }, [phase, duration, onComplete]);

  const skipIntro = () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setReturning(false);
    setSkipInstant(true);
    phaseRef.current = 'live';
    setPhase('live');
    setTransform((current) => {
      const viewport = viewportRef.current?.getBoundingClientRect();
      if (!viewport || !targetBox) return current;
      return cameraTransform({ x: 0, y: 0, width: viewport.width, height: viewport.height }, targetBox);
    });
    onComplete();
  };

  const backToPage = () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setReturning(true);
    phaseRef.current = 'overview';
    setPhase('overview');
    const viewport = viewportRef.current?.getBoundingClientRect();
    const page = pageRef.current;
    if (viewport && page) {
      setTransform(overviewTransform(
        { x: 0, y: 0, width: viewport.width, height: viewport.height },
        { x: 0, y: 0, width: page.offsetWidth, height: page.offsetHeight },
      ));
    }
  };

  return (
    <section className="space-y-3" aria-label="Page camera preview" data-camera-phase={phase}>
      <p className="text-xs text-neutral-700">Typical layout, for orientation. This is not your site.</p>
      <div ref={viewportRef} className="relative h-[clamp(280px,46vh,480px)] overflow-hidden rounded-2xl border border-neutral-300 bg-neutral-200 shadow-inner">
        <motion.div
          className="pointer-events-none absolute left-0 top-0 origin-top-left" aria-hidden="true"
          animate={transform}
          transition={reducedMotion || skipInstant || (phase === 'overview' && !returning)
            ? { duration: 0 }
            : gentleSpring}
          onAnimationComplete={finishZoom}
        >
          <div ref={pageRef}>
            <MiniPage targetRegion={region} registerRegion={registerRegion} />
          </div>
        </motion.div>
        {/* The camera is decorative. The live surface is not scaled or clipped
            to the old region bounds: dropdowns, form fields and cart controls
            remain reachable at normal size on narrow stages. */}
        <motion.div
          className="absolute inset-0 overflow-y-auto overscroll-contain bg-neutral-50"
          initial={false}
          animate={{ opacity: phase === 'live' ? 1 : 0, y: reducedMotion || phase === 'live' ? 0 : 8 }}
          transition={{ duration: reducedMotion ? 0 : motionDuration.base }}
          style={{ pointerEvents: phase === 'live' ? 'auto' : 'none' }}
          aria-label="Live option example"
          aria-hidden={phase !== 'live'}
          inert={phase !== 'live'}
        >
          <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-neutral-200 bg-white px-3 py-2">
            <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-neutral-600">
              <span className="size-1.5 rounded-full bg-neutral-700" aria-hidden="true" /> Interactive example
            </span>
            <span className="text-[10px] text-neutral-500">Illustration only</span>
          </div>
          <div className="p-3 sm:p-4">{children}</div>
        </motion.div>
      </div>
      <div className="flex flex-wrap gap-2">
        {phase !== 'overview' && (
          <Button type="button" onClick={backToPage} className="rounded-lg border border-neutral-400 bg-white px-3 py-2 text-xs font-medium text-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14352A]">
            Back to full page
          </Button>
        )}
        {phase !== 'live' && (
          <Button type="button" onClick={skipIntro} className="rounded-lg border border-neutral-400 bg-white px-3 py-2 text-xs font-medium text-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14352A]">
            Skip intro
          </Button>
        )}
      </div>
      {phase === 'live' && (
        <motion.p initial={reducedMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: reducedMotion ? 0 : motionDuration.base }} className="text-sm text-neutral-800">
          {explainer}
        </motion.p>
      )}
    </section>
  );
}
