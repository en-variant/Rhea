'use client';

import { startTransition, useEffect, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import styles from './IntroOverlay.module.css';

const EXIT_MS = 1700;
const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const segment = (time: number, start: number, end: number) =>
  clamp01((time - start) / (end - start));
const easeInOutCubic = (value: number) =>
  value < 0.5 ? 4 * value * value * value : 1 - Math.pow(-2 * value + 2, 3) / 2;

interface SpiritController {
  start: () => void;
  stop: () => void;
  expand: (durationMs: number, onComplete?: () => void) => void;
  setBurst: (value: number) => void;
  setOrigin: (x: number, y: number) => void;
  setCanvasOpacity: (value: number) => void;
  readonly mode: string;
  dispose: () => void;
}

interface ExitRequest {
  target: string | null;
}

interface IntroOverlayProps {
  onComplete: () => void;
}

export default function IntroOverlay({ onComplete }: IntroOverlayProps) {
  const pathname = usePathname();
  const router = useRouter();
  const overlayRef = useRef<HTMLDivElement>(null);
  const stackRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const spiritRef = useRef<SpiritController | null>(null);
  const exitingRef = useRef(false);
  const pushedRef = useRef(false);
  const pointerRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (pathname === '/') {
      exitingRef.current = false;
      pushedRef.current = false;
      pointerRef.current = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    }
  }, [pathname]);

  useEffect(() => {
    if (pathname === '/') router.prefetch('/choose');
  }, [pathname, router]);

  useEffect(() => {
    if (pathname !== '/') return;

    let cancelled = false;
    let loading = true;
    let raf = 0;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const overlay = overlayRef.current;
    const stack = stackRef.current;
    const ring = ringRef.current;
    const previousBodyOverflow = document.body.style.overflow;
    let bodyScrollLocked = true;
    document.body.style.overflow = 'hidden';
    let queuedExit: ExitRequest | null = null;

    const pushPage = () => {
      if (pushedRef.current) return;
      pushedRef.current = true;
      spiritRef.current?.stop();
      if (bodyScrollLocked) {
        document.body.style.overflow = previousBodyOverflow;
        bodyScrollLocked = false;
      }
      startTransition(() => router.push('/choose'));
    };

    const beginExit = (target: string | null) => {
      const currentSpirit = spiritRef.current;
      const fullEffect = currentSpirit?.mode === 'full';
      const duration = reducedMotion ? 300 : fullEffect ? EXIT_MS : 400;
      const hasWipe = fullEffect && !reducedMotion;
      const { x, y } = pointerRef.current;
      const width = window.innerWidth;
      const height = window.innerHeight;
      const maxRadius = Math.hypot(
        Math.max(x, width - x),
        Math.max(y, height - y),
      ) * 1.15;
      const startedAt = performance.now();

      exitingRef.current = true;
      currentSpirit?.setOrigin(x, y);
      document.documentElement.classList.add('intro-exiting');
      overlay?.style.setProperty('--cx', `${x}px`);
      overlay?.style.setProperty('--cy', `${y}px`);

      const tick = (now: number) => {
        const progress = clamp01((now - startedAt) / duration);
        const burst = hasWipe ? easeInOutCubic(segment(progress, 0, 0.55)) : 0;
        const wipeProgress = hasWipe ? easeInOutCubic(segment(progress, 0.5, 1)) : 0;
        const radius = -40 + (maxRadius + 40) * wipeProgress;
        const feather = Math.max(0, radius * 0.18);
        currentSpirit?.setBurst(burst);

        if (hasWipe) {
          overlay?.style.setProperty('--r', `${radius}px`);
          overlay?.style.setProperty('--f', `${feather}px`);
          if (ring) ring.style.opacity = String(Math.sin(Math.PI * wipeProgress) * 0.8);
          currentSpirit?.setCanvasOpacity(1 - segment(progress, 0.6, 1));
        } else if (stack) {
          if (overlay) overlay.style.opacity = String(1 - progress);
        }

        if (progress >= 0.4 && !pushedRef.current) pushPage();
        if (progress < 1) {
          raf = requestAnimationFrame(tick);
          return;
        }

        currentSpirit?.dispose();
        spiritRef.current = null;
        document.documentElement.classList.remove('intro-exiting');
        window.dispatchEvent(
          new CustomEvent('rhea:intro-complete', { detail: { target } }),
        );
        onComplete();
      };

      raf = requestAnimationFrame(tick);
    };

    const trigger = (target: string | null = null) => {
      if (exitingRef.current || queuedExit) return;
      const request = { target };
      if (loading) {
        queuedExit = request;
        return;
      }
      beginExit(request.target);
    };

    const onWheel = (event: WheelEvent) => {
      if (exitingRef.current) {
        event.preventDefault();
        return;
      }
      if (event.deltaY > 8) {
        event.preventDefault();
        trigger();
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (['ArrowDown', 'PageDown', ' '].includes(event.key)) {
        event.preventDefault();
        trigger();
      }
    };
    let touchStartY: number | null = null;
    const onTouchStart = (event: TouchEvent) => {
      touchStartY = event.touches[0]?.clientY ?? null;
    };
    const onTouchMove = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (touch && touchStartY !== null && touchStartY - touch.clientY > 40) {
        trigger();
        touchStartY = null;
      }
    };
    const onPointerMove = (event: PointerEvent) => {
      pointerRef.current = { x: event.clientX, y: event.clientY };
    };
    const onCustomExit = (event: Event) => {
      const customEvent = event as CustomEvent<{ target?: string }>;
      trigger(customEvent.detail?.target ?? null);
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('rhea:exit-intro', onCustomExit);

    import('./spirit/index.js')
      .then(({ createSpirit }) => {
        if (cancelled || !stack) return;
        const spirit = createSpirit(stack);
        spiritRef.current = spirit;
        spirit.start();
        loading = false;
        if (queuedExit) {
          const target = queuedExit.target;
          queuedExit = null;
          beginExit(target);
        }
      })
      .catch(() => {
        if (cancelled) return;
        spiritRef.current?.dispose();
        spiritRef.current = null;
        loading = false;
        if (stack) {
          stack.dataset.spiritMode = 'css-smoke';
          stack.dataset.spiritFallbackReason = 'spirit-module-unavailable';
        }
        if (queuedExit) {
          const target = queuedExit.target;
          queuedExit = null;
          beginExit(target);
        }
      });

    return () => {
      cancelled = true;
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('rhea:exit-intro', onCustomExit);
      if (bodyScrollLocked) document.body.style.overflow = previousBodyOverflow;
      if (!exitingRef.current) {
        cancelAnimationFrame(raf);
        spiritRef.current?.dispose();
        spiritRef.current = null;
      }
    };
  }, [onComplete, pathname, router]);

  return (
    <div ref={overlayRef} className={styles.overlay} aria-hidden="true">
      <div ref={stackRef} className={styles.stack}>
        <canvas className={`${styles.canvas} ${styles.smoke} intro-smoke`} />
        <canvas className={`${styles.canvas} ${styles.spirit} intro-spirit`} />
      </div>
      <div ref={ringRef} className={styles.ring} />
    </div>
  );
}
