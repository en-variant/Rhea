'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { gsap } from 'gsap';
import { CustomEase } from 'gsap/CustomEase';
import { CustomWiggle } from 'gsap/CustomWiggle';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { Logo } from '@/components/Logo';
import styles from './RadialTunnel.module.css';

interface RadialTunnelProps {
  onCover: () => Promise<void>;
  onComplete: () => void;
}

const SCRAP_COUNT = 14;
const INK_DOT_COUNT = 12;

export default function RadialTunnel({
  onCover,
  onComplete,
}: RadialTunnelProps) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    gsap.registerPlugin(CustomEase, CustomWiggle, MotionPathPlugin);
    CustomWiggle.create('rheaPaperScrap', { wiggles: 3, type: 'easeOut' });

    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = 'hidden';

    const rocket = host.querySelector<SVGSVGElement>('[data-transition-rocket]');
    const wipe = host.querySelector<HTMLElement>('[data-paper-wipe]');
    const brand = host.querySelector<HTMLElement>('[data-transition-brand]');
    const scraps = Array.from(host.querySelectorAll<HTMLElement>('[data-paper-scrap]'));
    const inkDots = Array.from(host.querySelectorAll<HTMLElement>('[data-ink-dot]'));
    const skipButton = host.querySelector<HTMLButtonElement>('[data-transition-skip]');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let disposed = false;
    let coverStarted = false;
    let visualCovered = false;
    let routeReady = false;
    let completed = false;
    let mainTimeline: gsap.core.Timeline | null = null;
    let revealTimeline: gsap.core.Timeline | null = null;

    const finishReveal = () => {
      if (disposed || completed) return;
      completed = true;
      onComplete();
    };

    const maybeReveal = () => {
      if (!routeReady || !visualCovered || disposed || completed || !wipe) return;
      revealTimeline?.kill();
      if (reducedMotion) {
        revealTimeline = gsap.timeline({ onComplete: finishReveal }).to(
          host,
          { autoAlpha: 0, duration: 0.15, ease: 'power1.out' },
        );
        return;
      }

      revealTimeline = gsap.timeline({ onComplete: finishReveal })
        .to(wipe, { yPercent: -100, duration: 0.38, ease: 'power2.inOut' })
        .to(host, { autoAlpha: 0, duration: 0.15, ease: 'power1.out' }, 0.22);
      if (brand) {
        revealTimeline.to(brand, { autoAlpha: 0, duration: 0.15, ease: 'power1.out' }, 0);
      }
    };

    const cover = () => {
      if (coverStarted || disposed) return;
      coverStarted = true;
      void Promise.resolve()
        .then(onCover)
        .catch((cause: unknown) => {
          console.warn('[transition] Workspace route could not be prepared.', cause);
        })
        .finally(() => {
          if (disposed) return;
          routeReady = true;
          maybeReveal();
        });
    };

    const skip = () => {
      if (disposed || completed || !wipe) return;
      mainTimeline?.kill();
      gsap.set(wipe, { yPercent: 0 });
      if (rocket) gsap.set(rocket, { autoAlpha: 0 });
      scraps.forEach((scrap) => gsap.set(scrap, { autoAlpha: 0 }));
      inkDots.forEach((dot) => gsap.set(dot, { autoAlpha: 0 }));
      visualCovered = true;
      cover();
      maybeReveal();
    };

    const context = gsap.context(() => {
      if (!wipe) return;
      gsap.set(wipe, { yPercent: reducedMotion ? 0 : 100, autoAlpha: 1 });

      if (reducedMotion) {
        gsap.set(host, { autoAlpha: 0 });
        if (brand) {
          gsap.set(brand, { autoAlpha: 0 });
          gsap.to(brand, { autoAlpha: 1, duration: 0.15, ease: 'power1.out' });
        }
        gsap.to(host, {
          autoAlpha: 1,
          duration: 0.15,
          ease: 'power1.out',
          onComplete: () => {
            visualCovered = true;
            cover();
            maybeReveal();
          },
        });
        return;
      }

      const width = window.innerWidth;
      const height = window.innerHeight;
      const rocketPath = [
        { x: width * 0.12, y: height * 0.74 },
        { x: width * 0.42, y: height * 0.68 },
        { x: width * 0.62, y: height * 0.32 },
        { x: width * 0.86, y: height * 0.12 },
      ];
      if (brand) gsap.set(brand, { autoAlpha: 0, scale: 0.95 });
      if (rocket) {
        gsap.set(rocket, {
          x: rocketPath[0].x,
          y: rocketPath[0].y,
          autoAlpha: 0,
          transformOrigin: '50% 50%',
        });
      }

      mainTimeline = gsap.timeline();

      if (rocket) {
        mainTimeline
          .to(rocket, { autoAlpha: 1, duration: 0.12, ease: 'power1.out' }, 0)
          .to(
            rocket,
            {
              motionPath: {
                path: rocketPath,
                curviness: 1.2,
                autoRotate: true,
              },
              duration: 0.95,
              ease: 'power2.inOut',
            },
            0,
          )
          .to(rocket, { autoAlpha: 0, duration: 0.12 }, 0.83);
      }

      inkDots.forEach((dot, index) => {
        const start = 0.12 + index * 0.035;
        mainTimeline?.fromTo(
          dot,
          {
            x: rocketPath[0].x,
            y: rocketPath[0].y,
            scale: 0.35,
            autoAlpha: 0,
          },
          {
            motionPath: {
              path: rocketPath,
              curviness: 1.2,
            },
            scale: 0.9,
            autoAlpha: 0.72,
            duration: 0.68,
            ease: 'power2.inOut',
          },
          start,
        );
        mainTimeline?.to(
          dot,
          { autoAlpha: 0, duration: 0.18, ease: 'power1.out' },
          start + 0.6,
        );
      });

      mainTimeline.to(
        wipe,
        { yPercent: 0, duration: 0.68, ease: 'power2.inOut' },
        0.2,
      );
      if (brand) {
        mainTimeline.to(
          brand,
          { autoAlpha: 1, scale: 1, duration: 0.3, ease: 'power2.out' },
          0.52,
        );
      }
      mainTimeline.call(cover, [], 0.78);
      mainTimeline.call(() => {
        visualCovered = true;
        maybeReveal();
      }, [], 0.95);

      scraps.forEach((scrap, index) => {
        const angle = (index / Math.max(1, scraps.length)) * Math.PI * 2;
        const distance = gsap.utils.random(48, 132);
        const rotation = gsap.utils.random(-110, 110);
        const launchTime = 0.73 + index * 0.012;
        mainTimeline?.fromTo(
          scrap,
          { autoAlpha: 0, x: 0, y: 0, rotation: 0, scale: 0.4 },
          {
            autoAlpha: 1,
            x: Math.cos(angle) * distance,
            y: Math.sin(angle) * distance,
            rotation,
            scale: gsap.utils.random(0.7, 1.15),
            duration: 0.72,
            ease: 'power2.out',
          },
          launchTime,
        );
        mainTimeline?.to(
          scrap,
          {
            rotation: rotation + 12,
            duration: 0.45,
            ease: 'rheaPaperScrap',
          },
          launchTime + 0.74,
        );
      });
    }, host);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        skip();
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      if (event.target !== skipButton) skip();
    };
    document.addEventListener('keydown', onKeyDown);
    host.addEventListener('pointerdown', onPointerDown);
    skipButton?.addEventListener('click', skip);

    return () => {
      disposed = true;
      mainTimeline?.kill();
      revealTimeline?.kill();
      context.revert();
      document.removeEventListener('keydown', onKeyDown);
      host.removeEventListener('pointerdown', onPointerDown);
      skipButton?.removeEventListener('click', skip);
      root.style.overflow = previousOverflow;
    };
  }, [onComplete, onCover]);

  return (
    <div
      ref={hostRef}
      className={styles.overlay}
      data-transition-overlay
    >
      <p className={styles.srOnly} role="status" aria-live="polite">
        Opening your Rhea workspace. Press Escape to skip the transition.
      </p>
      <div className={styles.paperWipe} data-paper-wipe aria-hidden="true" />
      <div className={styles.brand} data-transition-brand aria-hidden="true">
        <Logo variant="light" width={144} title="Rhea Notebook" />
      </div>
      <svg
        className={styles.rocket}
        data-transition-rocket
        viewBox="0 0 96 48"
        aria-hidden="true"
      >
        <path d="M88 24 61 5c-2-1-4 0-5 2l-5 10-19 1-13 6 13 6 19 1 5 10c1 2 3 3 5 2L88 24Z" fill="#14392c" />
        <path d="m67 17-5 7 5 7 10-7-10-7Z" fill="#e9b957" />
        <path d="M20 24 8 16l3 8-3 8 12-8Z" fill="#d9534f" />
        <path d="M19 24h-8" stroke="#d9534f" strokeWidth="2" strokeLinecap="round" />
        <circle cx="69" cy="24" r="2" fill="#fffdf6" />
      </svg>
      {Array.from({ length: SCRAP_COUNT }, (_, index) => (
        <span
          key={index}
          className={styles.paperScrap}
          data-paper-scrap
          style={{ '--scrap-index': index } as CSSProperties}
          aria-hidden="true"
        />
      ))}
      {Array.from({ length: INK_DOT_COUNT }, (_, index) => (
        <span
          key={`ink-${index}`}
          className={styles.inkDot}
          data-ink-dot
          aria-hidden="true"
        />
      ))}
      <button
        className={styles.skipButton}
        data-transition-skip
        type="button"
        aria-label="Skip workspace transition"
      >
        Skip transition
      </button>
    </div>
  );
}
