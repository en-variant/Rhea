'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { Logo } from '@/components/Logo';
import styles from './RadialTunnel.module.css';

interface RadialTunnelProps {
  onCover: () => Promise<void>;
  onComplete: () => void;
}

const IMAGES = Array.from(
  { length: 70 },
  (_, index) => `/shots/tiles/t${String(index).padStart(2, '0')}.jpg`,
);
const clamp = (value: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, value));
const smooth = (start: number, end: number, value: number) => {
  const progress = clamp((value - start) / (end - start));
  return progress * progress * (3 - 2 * progress);
};

function loadImage(source: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = source;
  });
}

function buildAtlas(images: HTMLImageElement[]): HTMLCanvasElement {
  const columns = 8;
  const rows = 8;
  const cellWidth = 256;
  const cellHeight = 160;
  const canvas = document.createElement('canvas');
  canvas.width = columns * cellWidth;
  canvas.height = rows * cellHeight;

  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('Could not create the screenshot atlas canvas.');
  }

  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);

  for (let index = 0; index < columns * rows; index += 1) {
    const image = images[index % images.length];
    const x = (index % columns) * cellWidth;
    const y = Math.floor(index / columns) * cellHeight;
    const scale = Math.max(
      cellWidth / image.naturalWidth,
      cellHeight / image.naturalHeight,
    );
    const width = image.naturalWidth * scale;
    const height = image.naturalHeight * scale;

    context.save();
    context.beginPath();
    context.rect(x, y, cellWidth, cellHeight);
    context.clip();
    context.drawImage(
      image,
      x + (cellWidth - width) / 2,
      y + (cellHeight - height) / 2,
      width,
      height,
    );
    context.restore();
  }

  return canvas;
}

function buildTunnelGeometry(radius: number): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const rings = 90;
  const sectors = 18;
  const subdivisions = 3;
  const ringHeight = 2.1;
  const atlasInsetU = 3 / (8 * 256);
  const atlasInsetV = 3 / (8 * 160);
  let seed = 7;
  let cell = 0;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };

  for (let ring = 0; ring < rings; ring += 1) {
    const near = -ring * ringHeight;
    const far = near - ringHeight;

    for (let sector = 0; sector < sectors; sector += 1) {
      cell = (cell + 1 + Math.floor(random() * 5)) % 64;
      const column = cell % 8;
      const row = Math.floor(cell / 8);
      const u0 = column / 8 + atlasInsetU;
      const u1 = (column + 1) / 8 - atlasInsetU;
      const v0 = 1 - (row + 1) / 8 + atlasInsetV;
      const v1 = 1 - row / 8 - atlasInsetV;
      const base = positions.length / 3;

      for (let step = 0; step <= subdivisions; step += 1) {
        const fraction = step / subdivisions;
        const angle = ((sector + fraction) / sectors) * Math.PI * 2;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;
        positions.push(x, y, near, x, y, far);
        uvs.push(
          u0 + (u1 - u0) * fraction,
          v0,
          u0 + (u1 - u0) * fraction,
          v1,
        );
      }

      for (let step = 0; step < subdivisions; step += 1) {
        const vertex = base + step * 2;
        indices.push(vertex, vertex + 1, vertex + 2, vertex + 1, vertex + 3, vertex + 2);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  return geometry;
}

export default function RadialTunnel({
  onCover,
  onComplete,
}: RadialTunnelProps) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = 'hidden';

    let disposed = false;
    let coverStarted = false;
    let transitionReady = false;
    let waitingForCover = false;
    let raf = 0;
    let renderer: THREE.WebGLRenderer | null = null;
    let geometry: THREE.BufferGeometry | null = null;
    let texture: THREE.CanvasTexture | null = null;
    let material: THREE.MeshBasicMaterial | null = null;
    let camera: THREE.PerspectiveCamera | null = null;
    let tunnel: THREE.Mesh | null = null;
    let scene: THREE.Scene | null = null;
    let startedAt = 0;
    let pendingFrame: FrameRequestCallback | null = null;

    const scheduleFrame = (callback: FrameRequestCallback) => {
      pendingFrame = callback;
      if (disposed || document.hidden || raf) return;
      raf = window.requestAnimationFrame((time) => {
        raf = 0;
        const nextFrame = pendingFrame;
        pendingFrame = null;
        nextFrame?.(time);
      });
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (raf) window.cancelAnimationFrame(raf);
        raf = 0;
      } else if (pendingFrame) {
        scheduleFrame(pendingFrame);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const cover = () => {
      if (disposed || coverStarted) return;
      coverStarted = true;
      void Promise.resolve()
        .then(onCover)
        .catch((cause: unknown) => {
          console.warn('[tunnel] Workspace transition could not complete.', cause);
        })
        .finally(() => {
          transitionReady = true;
        });
    };

    const finish = () => {
      if (!disposed) onComplete();
    };

    const fadeOut = (duration: number) => {
      const fadeStartedAt = performance.now();
      const fade = (now: number) => {
        if (disposed) return;
        const progress = clamp((now - fadeStartedAt) / duration);
        host.style.opacity = String(1 - smooth(0, 1, progress));
        if (progress < 1) {
          scheduleFrame(fade);
        } else {
          finish();
        }
      };
      scheduleFrame(fade);
    };

    const waitForCover = (duration: number) => {
      if (waitingForCover) return;
      waitingForCover = true;
      const frame = () => {
        if (disposed) return;
        if (transitionReady) {
          fadeOut(duration);
          return;
        }
        scheduleFrame(frame);
      };
      scheduleFrame(frame);
    };

    const failOpen = (cause: unknown) => {
      if (disposed) return;
      console.warn('[tunnel] Using the white transition fallback.', cause);
      host.dataset.fallback = 'true';
      host.style.opacity = '1';
      host.style.setProperty('--veil-opacity', '1');
      cover();
      waitForCover(450);
    };

    const resize = () => {
      if (!renderer || !camera) return;
      const width = window.innerWidth;
      const height = Math.max(1, window.innerHeight);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(width, height);
    };

    const startReducedMotion = () => {
      host.dataset.reducedMotion = 'true';
      host.style.opacity = '0';
      const reducedMotionStart = performance.now();

      const frame = (now: number) => {
        if (disposed) return;
        const progress = clamp((now - reducedMotionStart) / 600);
        const opacity = smooth(0, 0.5, progress);
        host.style.opacity = String(opacity);

        if (progress >= 0.5) cover();
        if (progress < 1) {
          scheduleFrame(frame);
        } else {
          waitForCover(200);
        }
      };

      scheduleFrame(frame);
    };

    const startTunnel = async () => {
      const loaded = (await Promise.all(IMAGES.map(loadImage))).filter(
        (image): image is HTMLImageElement => image !== null,
      );
      if (disposed) return;
      if (!loaded.length) {
        failOpen(new Error('No tunnel screenshots could be loaded.'));
        return;
      }

      try {
        const testCanvas = document.createElement('canvas');
        const webgl =
          testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
        if (!webgl) {
          failOpen(new Error('WebGL is unavailable in this browser.'));
          return;
        }

        renderer = new THREE.WebGLRenderer({
          antialias: true,
          powerPreference: 'high-performance',
        });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.setClearColor('#f7f1e3', 1);
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.domElement.className = styles.canvas;
        renderer.domElement.setAttribute('aria-hidden', 'true');
        host.prepend(renderer.domElement);

        scene = new THREE.Scene();
        scene.background = new THREE.Color('#f7f1e3');
        scene.fog = new THREE.Fog('#f7f1e3', 22, 125);
        camera = new THREE.PerspectiveCamera(
          62,
          window.innerWidth / Math.max(1, window.innerHeight),
          0.1,
          200,
        );
        camera.position.set(0, 0, 4);

        texture = new THREE.CanvasTexture(buildAtlas(loaded));
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.generateMipmaps = true;
        texture.minFilter = THREE.LinearMipmapLinearFilter;
        texture.magFilter = THREE.LinearFilter;
        texture.anisotropy = renderer.capabilities.getMaxAnisotropy();

        geometry = buildTunnelGeometry(9);
        material = new THREE.MeshBasicMaterial({
          map: texture,
          side: THREE.DoubleSide,
          fog: true,
        });
        tunnel = new THREE.Mesh(geometry, material);
        scene.add(tunnel);
        resize();
        window.addEventListener('resize', resize, { passive: true });

        startedAt = performance.now();
        const travel = 90 * 2.1 - 14;

        const frame = (now: number) => {
          if (disposed || !renderer || !camera || !tunnel || !scene) return;
          const progress = clamp((now - startedAt) / 2300);
          const eased = Math.pow(progress, 2.2);
          camera.position.set(0, 0, 4 - travel * eased);
          camera.fov = 62 + 38 * Math.pow(progress, 3);
          camera.updateProjectionMatrix();
          tunnel.rotation.z = 0.25 * progress + 1.4 * progress * progress;

          const veil = smooth(0.8, 0.97, progress);
          host.style.setProperty('--veil-opacity', String(veil));
          renderer.render(scene, camera);

          if (veil >= 1) cover();
          if (progress < 1) {
            scheduleFrame(frame);
          } else {
            cover();
            waitForCover(400);
          }
        };

        scheduleFrame(frame);
      } catch (cause) {
        failOpen(cause);
      }
    };

    const mediaQuery = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    );
    if (mediaQuery.matches) {
      startReducedMotion();
    } else {
      void startTunnel();
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      pendingFrame = null;
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      geometry?.dispose();
      texture?.dispose();
      material?.dispose();
      renderer?.dispose();
      renderer?.forceContextLoss();
      renderer?.domElement.remove();
      root.style.overflow = previousOverflow;
    };
  }, [onComplete, onCover]);

  return (
    <div
      ref={hostRef}
      className={styles.overlay}
      role="status"
      aria-label="Opening your Rhea workspace"
    >
      <Logo
        variant="light"
        width={180}
        title="Rhea Notebook"
        className={styles.brand}
      />
      <div className={styles.veil} aria-hidden="true" />
    </div>
  );
}
