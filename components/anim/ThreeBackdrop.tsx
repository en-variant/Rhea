'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface ThreeBackdropProps {
  step: number;
}

export function ThreeBackdrop({ step }: ThreeBackdropProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stepRef = useRef(step);

  useEffect(() => {
    stepRef.current = step;
  }, [step]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    } catch {
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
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
      pointer.x = (e.clientX / window.innerWidth - 0.5) * 0.6;
      pointer.y = (e.clientY / window.innerHeight - 0.5) * 0.6;
    };
    window.addEventListener('mousemove', onMouseMove, { passive: true });

    const onResize = () => {
      if (!renderer || !container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    const clock = new THREE.Clock();

    const renderFrame = () => {
      const elapsed = clock.getElapsedTime();
      const targetAngle = (stepRef.current - 1) * 0.4;

      if (!prefersReduced) {
        particles.rotation.y = elapsed * 0.03 + pointer.x * 0.2;
        particles.rotation.x = pointer.y * 0.15;
        ringA.rotation.x = 0.6 + Math.sin(elapsed * 0.35) * 0.15 + targetAngle;
        ringA.rotation.y = elapsed * 0.14;
        ringB.rotation.x = -0.4 + Math.cos(elapsed * 0.3) * 0.12;
        ringB.rotation.y = -elapsed * 0.12 + targetAngle;
      }

      renderer?.render(scene, camera);
      if (!prefersReduced) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('resize', onResize);
      particleGeo.dispose();
      particleMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      ringBGeo.dispose();
      ringBMat.dispose();
      if (renderer) {
        renderer.dispose();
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
