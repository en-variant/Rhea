'use client';

import { startTransition, useEffect, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import styles from './IntroOverlay.module.css';

const EXIT_MS = 1500;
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
      const startButton = document.querySelector<HTMLButtonElement>(
        '.intro-content button',
      );
      if (startButton) {
        const bounds = startButton.getBoundingClientRect();
        pointerRef.current = {
          x: bounds.left + bounds.width / 2,
          y: bounds.top + bounds.height / 2,
        };
      } else {
        pointerRef.current = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
      }
    }
  }, [pathname]);

  useEffect(() => {
    if (pathname !== '/') return;
    const idleWindow = window as Window & {
      requestIdleCallback?: (
        callback: IdleRequestCallback,
        options?: IdleRequestOptions,
      ) => number;
      cancelIdleCallback?: (handle: number) => void;
    };
    let handle = 0;
    let idleScheduled = false;
    const prefetch = () => router.prefetch('/choose');
    const frame = window.requestAnimationFrame(() => {
      if (typeof idleWindow.requestIdleCallback === 'function') {
        idleScheduled = true;
        handle = idleWindow.requestIdleCallback(prefetch, { timeout: 800 });
      } else {
        handle = window.setTimeout(prefetch, 80);
      }
    });
    return () => {
      window.cancelAnimationFrame(frame);
      if (idleScheduled) idleWindow.cancelIdleCallback?.(handle);
      else if (handle) window.clearTimeout(handle);
    };
  }, [pathname, router]);

  useEffect(() => {
    if (pathname !== '/') return;

    let cancelled = false;
    let loading = true;
    let raf = 0;
    let idleHandle = 0;
    let idleScheduled = false;
    let fadeFrame = 0;
    const idleWindow = window as Window & {
      requestIdleCallback?: (
        callback: IdleRequestCallback,
        options?: IdleRequestOptions,
      ) => number;
      cancelIdleCallback?: (handle: number) => void;
    };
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
      if (bodyScrollLocked) {
        document.body.style.overflow = previousBodyOverflow;
        bodyScrollLocked = false;
      }
      startTransition(() => router.push('/choose'));
    };

    const beginExit = (target: string | null) => {
      const currentSpirit = spiritRef.current;
      const fullEffect = currentSpirit?.mode === 'full';
      const duration = reducedMotion ? 300 : EXIT_MS;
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
      if (ring) ring.style.willChange = 'opacity';
      overlay?.style.setProperty('--cx', `${x}px`);
      overlay?.style.setProperty('--cy', `${y}px`);

      const tick = (now: number) => {
        const progress = clamp01((now - startedAt) / duration);
        const burst = hasWipe ? easeInOutCubic(progress) : 0;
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

        currentSpirit?.setBurst(1);
        currentSpirit?.setCanvasOpacity(0);
        currentSpirit?.dispose();
        spiritRef.current = null;
        if (overlay) overlay.style.display = 'none';
        ring?.style.removeProperty('will-change');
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

    const initializeSpirit = () => {
      if (cancelled) return;
      import('./spirit/index.js')
        .then(({ createSpirit }) => {
          if (cancelled || !stack) return;
          const spirit = createSpirit(stack);
          spiritRef.current = spirit;
          spirit.setOrigin(pointerRef.current.x, pointerRef.current.y);
          spirit.start();
          fadeFrame = window.requestAnimationFrame(() => {
            fadeFrame = 0;
            if (!cancelled && !exitingRef.current) spirit.setCanvasOpacity(1);
          });
          loading = false;
          if (queuedExit) {
            const target = queuedExit.target;
            queuedExit = null;
            beginExit(target);
          }
        })
        .catch((error: unknown) => {
          if (cancelled) return;
          console.error('Unable to load the Spirit intro effect.', error);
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
    };
    raf = window.requestAnimationFrame(() => {
      raf = 0;
      if (typeof idleWindow.requestIdleCallback === 'function') {
        idleScheduled = true;
        idleHandle = idleWindow.requestIdleCallback(initializeSpirit, { timeout: 500 });
      } else {
        idleHandle = window.setTimeout(initializeSpirit, 50);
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
      if (raf && !exitingRef.current) window.cancelAnimationFrame(raf);
      if (fadeFrame) window.cancelAnimationFrame(fadeFrame);
      if (idleScheduled) idleWindow.cancelIdleCallback?.(idleHandle);
      else if (idleHandle) window.clearTimeout(idleHandle);
      if (!exitingRef.current) {
        spiritRef.current?.dispose();
        spiritRef.current = null;
      }
    };
  }, [onComplete, pathname, router]);

  return (
    <div
      ref={overlayRef}
      className={styles.overlay}
      data-testid="intro-overlay"
      aria-hidden="true"
    >
      <div ref={stackRef} className={styles.stack}>
        <canvas className={`${styles.canvas} ${styles.smoke} intro-smoke`} />
        <canvas className={`${styles.canvas} ${styles.spirit} intro-spirit`} />
      </div>
      <div ref={ringRef} className={styles.ring} />
    </div>
  );
}
