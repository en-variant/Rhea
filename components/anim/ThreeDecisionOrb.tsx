'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useWorkspaceTransitionActive } from '@/components/TransitionProvider';

interface ThreeDecisionOrbProps {
  /** Progress ratio between 0 and 1 */
  progress: number;
  size?: number;
}

export function ThreeDecisionOrb({ progress, size = 76 }: ThreeDecisionOrbProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef(progress);
  const renderStaticRef = useRef<(() => void) | null>(null);
  const loopControlRef = useRef<((paused: boolean) => void) | null>(null);
  const transitionActive = useWorkspaceTransitionActive();
  const transitionActiveRef = useRef(transitionActive);

  useEffect(() => {
    progressRef.current = progress;
    renderStaticRef.current?.();
  }, [progress]);

  useEffect(() => {
    transitionActiveRef.current = transitionActive;
    loopControlRef.current?.(transitionActive);
  }, [transitionActive]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const motionQuery =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let prefersReduced = motionQuery?.matches ?? false;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    } catch {
      return;
    }

    renderer.setSize(size, size);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 20);
    camera.position.z = 4.2;

    const coreGeo = new THREE.IcosahedronGeometry(1.05, 0);
    const coreMat = new THREE.MeshBasicMaterial({
      color: '#1F4D3A',
      wireframe: true,
      transparent: true,
      opacity: 0.78,
    });
    const core = new THREE.Mesh(coreGeo, coreMat);
    scene.add(core);

    const innerGeo = new THREE.OctahedronGeometry(0.58, 0);
    const innerMat = new THREE.MeshBasicMaterial({
      color: '#FF6F59',
      transparent: true,
      opacity: 0.72,
    });
    const inner = new THREE.Mesh(innerGeo, innerMat);
    scene.add(inner);

    const coralColor = new THREE.Color('#FF6F59');
    const goldColor = new THREE.Color('#D9A441');
    const forestColor = new THREE.Color('#1F4D3A');

    let rafId = 0;
    let visible = false;
    let paused = transitionActiveRef.current;
    let startTime = performance.now();

    const applyProgressState = () => {
      const p = Math.max(0, Math.min(1, progressRef.current));
      if (p < 0.5) {
        innerMat.color.lerpColors(coralColor, goldColor, p * 2);
      } else {
        innerMat.color.lerpColors(goldColor, forestColor, (p - 0.5) * 2);
      }
      const scale = 0.85 + p * 0.25;
      core.scale.setScalar(scale);
      return p;
    };

    const renderFrame = () => {
      rafId = 0;
      if (document.hidden || !visible || paused) return;
      const t = (performance.now() - startTime) / 1000;
      const p = applyProgressState();

      if (!prefersReduced) {
        core.rotation.y = t * (0.55 + p * 0.45);
        core.rotation.x = Math.sin(t * 0.6) * 0.3;
        inner.rotation.y = -t * 0.9;
        inner.rotation.z = t * 0.5;
      }

      renderer?.render(scene, camera);
      if (!prefersReduced) rafId = window.requestAnimationFrame(renderFrame);
    };

    const stopLoop = () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = 0;
    };
    const startLoop = () => {
      if (prefersReduced || document.hidden || !visible || paused || rafId) return;
      startTime = performance.now();
      rafId = window.requestAnimationFrame(renderFrame);
    };
    const renderReducedFrame = () => {
      if (prefersReduced && !document.hidden && visible && !paused) {
        applyProgressState();
        renderer?.render(scene, camera);
      }
    };
    const visibilityObserver =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver(([entry]) => {
            visible = entry?.isIntersecting ?? false;
            if (visible) {
              if (prefersReduced) renderReducedFrame();
              else startLoop();
            } else {
              stopLoop();
            }
          });
    visibilityObserver?.observe(host);
    if (!visibilityObserver) {
      visible = true;
      if (prefersReduced) renderReducedFrame();
      else startLoop();
    }

    renderStaticRef.current = () => {
      renderReducedFrame();
    };
    loopControlRef.current = (nextPaused) => {
      paused = nextPaused;
      if (paused) stopLoop();
      else if (prefersReduced) renderReducedFrame();
      else startLoop();
    };

    const onMotionChange = (e: MediaQueryListEvent) => {
      prefersReduced = e.matches;
      stopLoop();
      if (prefersReduced) {
        renderReducedFrame();
      } else {
        startLoop();
      }
    };
    motionQuery?.addEventListener('change', onMotionChange);

    const onVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else if (prefersReduced) {
        renderReducedFrame();
      } else {
        startLoop();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      stopLoop();
      visibilityObserver?.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      renderStaticRef.current = null;
      loopControlRef.current = null;
      motionQuery?.removeEventListener('change', onMotionChange);
      coreGeo.dispose();
      coreMat.dispose();
      innerGeo.dispose();
      innerMat.dispose();
      if (renderer) {
        renderer.dispose();
        renderer.forceContextLoss();
        if (renderer.domElement.parentNode === host) {
          host.removeChild(renderer.domElement);
        }
      }
    };
  }, [size]);

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      style={{ width: size, height: size }}
      className="shrink-0 flex items-center justify-center rounded-2xl bg-creamSoft/70 border border-forest/15"
    />
  );
}
