'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useWorkspaceTransitionActive } from '@/components/TransitionProvider';

interface ThreeBackdropProps {
  step: number;
}

export function ThreeBackdrop({ step }: ThreeBackdropProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stepRef = useRef(step);
  const renderStaticRef = useRef<(() => void) | null>(null);
  const loopControlRef = useRef<((paused: boolean) => void) | null>(null);
  const transitionActive = useWorkspaceTransitionActive();
  const transitionActiveRef = useRef(transitionActive);

  useEffect(() => {
    stepRef.current = step;
    renderStaticRef.current?.();
  }, [step]);

  useEffect(() => {
    transitionActiveRef.current = transitionActive;
    loopControlRef.current?.(transitionActive);
  }, [transitionActive]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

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

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.z = 12;

    // Subtle botanical / paper-ink particle cloud
    const particleCount = 90;
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const palette = [
      new THREE.Color('#1F4D3A'),
      new THREE.Color('#D9A441'),
      new THREE.Color('#FF6F59'),
    ];

    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 22;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 14;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 6;
      const c = palette[i % palette.length];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    particleGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const particleMat = new THREE.PointsMaterial({
      size: 0.13,
      vertexColors: true,
      transparent: true,
      opacity: 0.34,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    // Delicate wireframe rings anchored in the background
    const ringGeo = new THREE.TorusGeometry(3.4, 0.015, 12, 80);
    const ringMat = new THREE.MeshBasicMaterial({
      color: '#1F4D3A',
      transparent: true,
      opacity: 0.12,
    });
    const ringA = new THREE.Mesh(ringGeo, ringMat);
    ringA.position.set(4.6, 2.2, -2);
    scene.add(ringA);

    const ringBGeo = new THREE.TorusGeometry(2.3, 0.012, 12, 64);
    const ringBMat = new THREE.MeshBasicMaterial({
      color: '#FF6F59',
      transparent: true,
      opacity: 0.14,
    });
    const ringB = new THREE.Mesh(ringBGeo, ringBMat);
    ringB.position.set(-4.8, -2.5, -2.5);
    scene.add(ringB);

    const pointer = { x: 0, y: 0 };
    const onMouseMove = (e: MouseEvent) => {
      if (prefersReduced) return;
      pointer.x = (e.clientX / window.innerWidth - 0.5) * 0.6;
      pointer.y = (e.clientY / window.innerHeight - 0.5) * 0.6;
    };
    window.addEventListener('mousemove', onMouseMove, { passive: true });

    let rafId = 0;
    let visible = true;
    let paused = transitionActiveRef.current;
    let startTime = performance.now();
    let currentAngle = (stepRef.current - 1) * 0.4;

    const renderFrame = () => {
      rafId = 0;
      if (document.hidden || !visible || paused) return;
      const elapsed = (performance.now() - startTime) / 1000;
      const targetAngle = (stepRef.current - 1) * 0.4;

      if (prefersReduced) {
        currentAngle = targetAngle;
        ringA.rotation.x = 0.6 + currentAngle;
        ringB.rotation.y = currentAngle;
        renderer?.render(scene, camera);
        return;
      }

      currentAngle += (targetAngle - currentAngle) * 0.05;
      particles.rotation.y = elapsed * 0.03 + pointer.x * 0.2;
      particles.rotation.x = pointer.y * 0.15;
      ringA.rotation.x = 0.6 + Math.sin(elapsed * 0.35) * 0.15 + currentAngle;
      ringA.rotation.y = elapsed * 0.14;
      ringB.rotation.x = -0.4 + Math.cos(elapsed * 0.3) * 0.12;
      ringB.rotation.y = -elapsed * 0.12 + currentAngle;

      renderer?.render(scene, camera);
      rafId = requestAnimationFrame(renderFrame);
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
      if (prefersReduced && !document.hidden && visible && !paused) renderFrame();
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
    visibilityObserver?.observe(container);

    renderStaticRef.current = () => {
      renderReducedFrame();
    };
    loopControlRef.current = (nextPaused) => {
      paused = nextPaused;
      if (paused) stopLoop();
      else if (prefersReduced) renderReducedFrame();
      else startLoop();
    };

    const onResize = () => {
      if (!renderer || !container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (prefersReduced) {
        renderReducedFrame();
      }
    };
    window.addEventListener('resize', onResize);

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

    const onMotionChange = (e: MediaQueryListEvent) => {
      prefersReduced = e.matches;
      stopLoop();
      if (prefersReduced) {
        pointer.x = 0;
        pointer.y = 0;
        renderReducedFrame();
      } else {
        startLoop();
      }
    };
    motionQuery?.addEventListener('change', onMotionChange);

    if (prefersReduced) renderReducedFrame();
    else startLoop();

    return () => {
      stopLoop();
      visibilityObserver?.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      renderStaticRef.current = null;
      loopControlRef.current = null;
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('resize', onResize);
      motionQuery?.removeEventListener('change', onMotionChange);
      particleGeo.dispose();
      particleMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      ringBGeo.dispose();
      ringBMat.dispose();
      if (renderer) {
        renderer.dispose();
        renderer.forceContextLoss();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    />
  );
}
