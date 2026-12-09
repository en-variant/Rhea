'use client';

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import * as THREE from 'three';
import { gsap } from 'gsap';
import Link from 'next/link';
import { ChevronDown, Paperclip, UserRound, UsersRound } from 'lucide-react';
import {
  clamp,
  easeInOutCubic,
  seg,
  useSmoothedScrollProgress,
} from '@/lib/scroll';
import { useWorkspaceTransitionActive } from '@/components/TransitionProvider';
import styles from './ChooseYourSide.module.css';

export type SideRole = 'client' | 'freelancer';

interface SideRoleContent {
  intro: string;
  questions: { text: string; note: string }[];
}

interface ChooseYourSideProps {
  roleContent: Record<SideRole, SideRoleContent>;
  selectedRole: SideRole | null;
  onChooseRole: (role: SideRole, trigger: HTMLButtonElement) => void;
  onOpenSignIn: (trigger: HTMLButtonElement) => void;
  modalOpen: boolean;
  onDemo: () => void;
  entering: boolean;
  demoLoading: boolean;
  demoError: string | null;
}

interface ThreeScene {
  camera: THREE.PerspectiveCamera;
  group: THREE.Group;
  materials: THREE.MeshBasicMaterial[];
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  textures: THREE.Texture[];
}

const PANEL_COUNT = 10;
const PANEL_ANGLE = 0.36;
const SCREENSHOT_CARDS = [
  '/shots/cards/c0.jpg',
  '/shots/cards/c4.jpg',
  '/shots/cards/c5.jpg',
  '/shots/cards/c7.jpg',
] as const;
const FLOATING_CARD_POSITIONS = [
  [1, 14],
  [2, 56],
  [85, 10],
  [86, 50],
] as const;

function loadScreenshotTexture(
  loader: THREE.TextureLoader,
  source: string,
): Promise<THREE.Texture | null> {
  return new Promise((resolve) => {
    loader.load(
      source,
      (texture) => resolve(texture),
      undefined,
      () => resolve(null),
    );
  });
}

function revealStyle(
  element: HTMLElement | null,
  opacity: number,
  y: number,
  rotate = 0,
): void {
  if (!element) return;
  element.style.setProperty('--reveal-opacity', String(clamp(opacity, 0, 1)));
  element.style.setProperty('--reveal-y', `${y}px`);
  element.style.setProperty('--reveal-rotate', `${rotate}deg`);
  element.style.setProperty(
    '--card-pointer-events',
    opacity > 0.98 ? 'auto' : 'none',
  );
}

function updateThreeScene(
  threeScene: ThreeScene,
  ringProgress: number,
  time: number,
  opacity: number,
): void {
  threeScene.group.rotation.y = ringProgress * Math.PI * 2 * 0.9;
  threeScene.group.position.y = (0.5 - ringProgress) * 14;
  threeScene.camera.position.z = 9 - Math.sin(ringProgress * Math.PI) * 2;
  threeScene.group.children.forEach((child, index) => {
    child.rotation.z = Math.sin(time * 0.0005 + index) * 0.02;
  });
  threeScene.materials.forEach((material) => {
    material.opacity = opacity;
  });
  threeScene.renderer.render(threeScene.scene, threeScene.camera);
}

function hideThreeScene(threeScene: ThreeScene | null): void {
  if (!threeScene) return;
  threeScene.materials.forEach((material) => {
    material.opacity = 0;
  });
  threeScene.renderer.domElement.style.visibility = 'hidden';
}

export function ChooseYourSide({
  roleContent,
  selectedRole,
  onChooseRole,
  onOpenSignIn,
  modalOpen,
  onDemo,
  entering,
  demoLoading,
  demoError,
}: ChooseYourSideProps) {
  const wrapperRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const introRef = useRef<HTMLDivElement | null>(null);
  const optionsRef = useRef<HTMLDivElement | null>(null);
  const scrollHintRef = useRef<HTMLParagraphElement | null>(null);
  const titleWordsRef = useRef<Array<HTMLSpanElement | null>>([]);
  const cardRefs = useRef<Array<HTMLElement | null>>([]);
  const roleEntrancesPlayedRef = useRef(new Set<number>());
  const roleEntranceTweensRef = useRef<gsap.core.Tween[]>([]);
  const fallbackPanelRefs = useRef<Array<HTMLDivElement | null>>([]);
  const floatingCardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const threeSceneRef = useRef<ThreeScene | null>(null);
  const [isOn, setIsOn] = useState(false);
  const [previewRoleCurrent, setPreviewRoleCurrent] =
    useState<SideRole | null>(null);
  const [collageVisible, setCollageVisible] = useState(true);
  const isOnRef = useRef(false);
  const reducedMotionRef = useRef(false);
  const modalWasOpenRef = useRef(false);
  const modalRestoreRef = useRef(false);
  const collageVisibleRef = useRef(true);
  const navigationBypassRef = useRef(false);
  const previousTargetProgressRef = useRef(0);
  const transitionActive = useWorkspaceTransitionActive();

  useEffect(() => {
    const intro = introRef.current;
    if (!intro || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const context = gsap.context(() => {
      gsap.fromTo(
        intro.querySelectorAll<HTMLElement>('.rhea-intro-reveal'),
        { opacity: 0, y: 18, rotationX: -8, transformPerspective: 700 },
        {
          opacity: 1,
          y: 0,
          rotationX: 0,
          duration: 0.65,
          stagger: 0.12,
          ease: 'power2.out',
          clearProps: 'transform',
        },
      );
      const scrollIcon = scrollHintRef.current?.querySelector('svg');
      if (scrollIcon) {
        gsap.to(scrollIcon, {
          y: 3,
          duration: 0.7,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });
      }
    }, intro);
    return () => context.revert();
  }, []);

  useEffect(() => () => {
    roleEntranceTweensRef.current.forEach((tween) => tween.kill());
    roleEntranceTweensRef.current = [];
  }, []);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateReducedMotion = () => {
      reducedMotionRef.current = mediaQuery.matches;
      const stage = stageRef.current;
      stageRef.current?.setAttribute(
        'data-reduced-motion',
        String(mediaQuery.matches),
      );
      const canvas = stage?.querySelector('canvas');
      if (stage && canvas) {
        canvas.style.display =
          mediaQuery.matches || stage.dataset.webgl !== 'ready'
            ? 'none'
            : 'block';
      }
    };
    updateReducedMotion();
    mediaQuery.addEventListener('change', updateReducedMotion);
    return () => mediaQuery.removeEventListener('change', updateReducedMotion);
  }, []);

  useEffect(() => {
    let timeout = 0;
    let pulse: gsap.core.Tween | null = null;
    const options = optionsRef.current;
    const highlightOptions = () => {
      if (!options) return;
      if (timeout) window.clearTimeout(timeout);
      options.dataset.pathHighlight = 'true';
      pulse?.kill();
      if (!reducedMotionRef.current) {
        pulse = gsap.to(options, {
          scale: 1.015,
          duration: 0.3,
          repeat: 1,
          yoyo: true,
          ease: 'power1.inOut',
          onComplete: () => gsap.set(options, { clearProps: 'scale' }),
        });
      }
      timeout = window.setTimeout(() => {
        options.removeAttribute('data-path-highlight');
        timeout = 0;
      }, 600);
    };

    window.addEventListener('rhea:highlight-role-options', highlightOptions);
    return () => {
      window.removeEventListener('rhea:highlight-role-options', highlightOptions);
      if (timeout) window.clearTimeout(timeout);
      pulse?.kill();
      if (options) {
        gsap.set(options, { clearProps: 'scale' });
      }
    };
  }, []);

  useLayoutEffect(() => {
    if (modalOpen) {
      modalWasOpenRef.current = true;
      roleEntranceTweensRef.current.forEach((tween) => tween.kill());
      roleEntranceTweensRef.current = [];
      cardRefs.current.forEach((card) => {
        const surface = card?.querySelector<HTMLElement>('[data-interactive-surface]');
        if (surface) gsap.set(surface, { clearProps: 'transform,opacity' });
      });
      return;
    }
    if (!modalWasOpenRef.current) return;
    modalWasOpenRef.current = false;
    modalRestoreRef.current = true;

    if (optionsRef.current) {
      optionsRef.current.style.opacity = '1';
      optionsRef.current.style.visibility = 'visible';
      optionsRef.current.style.pointerEvents = 'auto';
    }
    introRef.current?.style.setProperty('opacity', '0');
    if (introRef.current) introRef.current.style.visibility = 'hidden';
    titleWordsRef.current.forEach((word) => revealStyle(word, 1, 0, 0));
    cardRefs.current.forEach((card) => {
      card?.style.setProperty('--reveal-opacity', '1');
      card?.style.setProperty('--reveal-y', '0px');
      card?.style.setProperty('--reveal-rotate', '0deg');
      card?.style.setProperty('--card-pointer-events', 'auto');
      const surface = card?.querySelector<HTMLElement>('[data-interactive-surface]');
      if (surface) {
        gsap.killTweensOf(surface);
        gsap.set(surface, { clearProps: 'transform,opacity' });
      }
    });

    const clearRestore = () => {
      modalRestoreRef.current = false;
    };
    window.addEventListener('scroll', clearRestore, { passive: true, once: true });
    return () => window.removeEventListener('scroll', clearRestore);
  }, [modalOpen]);

  useEffect(() => {
    let disposed = false;
    let renderer: THREE.WebGLRenderer | null = null;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      stageRef.current?.setAttribute('data-webgl', 'unavailable');
      return () => {
        disposed = true;
      };
    }

    const scene = new THREE.Scene();
    const group = new THREE.Group();
    const materials: THREE.MeshBasicMaterial[] = [];
    const textures: THREE.Texture[] = [];
    const geometry = new THREE.CylinderGeometry(
      4,
      4,
      2.6,
      32,
      1,
      true,
      0,
      PANEL_ANGLE,
    );
    const camera = new THREE.PerspectiveCamera(
      50,
      window.innerWidth / Math.max(1, window.innerHeight),
      0.1,
      100,
    );
    camera.position.z = 9;
    group.rotation.x = -0.21;
    scene.background = null;
    scene.fog = new THREE.Fog('#f5f0e1', 12, 28);
    scene.add(group);

    const setUnavailable = () => {
      if (!disposed) {
        stageRef.current?.setAttribute('data-webgl', 'unavailable');
        if (renderer) renderer.domElement.style.display = 'none';
      }
    };
    const hasWebGL =
      typeof window.WebGLRenderingContext !== 'undefined' ||
      typeof window.WebGL2RenderingContext !== 'undefined';

    if (!hasWebGL || !stageRef.current) {
      setUnavailable();
      geometry.dispose();
      return () => {
        disposed = true;
      };
    }

    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(window.innerWidth, window.innerHeight, false);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.setClearColor(0x000000, 0);
      renderer.domElement.className = styles.canvas;
      renderer.domElement.setAttribute('aria-hidden', 'true');
      stageRef.current.appendChild(renderer.domElement);

      for (let i = 0; i < PANEL_COUNT; i += 1) {
        const material = new THREE.MeshBasicMaterial({
          map: null,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0,
          depthWrite: false,
        });
        const panel = new THREE.Mesh(geometry, material);
        panel.rotation.y = (i / PANEL_COUNT) * Math.PI * 2;
        panel.position.y = ((i % 3) - 1) * 2.6;
        panel.userData.panelIndex = i;
        group.add(panel);
        materials.push(material);
      }

      threeSceneRef.current = {
        camera,
        group,
        materials,
        renderer,
        scene,
        textures,
      };

      const anisotropy = Math.min(
        8,
        renderer.capabilities.getMaxAnisotropy(),
      );
      const loader = new THREE.TextureLoader();
      loader.setCrossOrigin('anonymous');
      void Promise.all(
        SCREENSHOT_CARDS.map((source) =>
          loadScreenshotTexture(loader, source),
        ),
      ).then((loaded) => {
        const screenshots = loaded.filter(
          (texture): texture is THREE.Texture => texture !== null,
        );
        if (disposed) {
          screenshots.forEach((texture) => texture.dispose());
          return;
        }
        if (!screenshots.length) {
          setUnavailable();
          return;
        }

        screenshots.forEach((texture) => {
          texture.colorSpace = THREE.SRGBColorSpace;
          texture.generateMipmaps = true;
          texture.minFilter = THREE.LinearMipmapLinearFilter;
          texture.magFilter = THREE.LinearFilter;
          texture.anisotropy = anisotropy;
          textures.push(texture);
        });
        materials.forEach((material, index) => {
          material.map = textures[index % textures.length];
          material.needsUpdate = true;
        });
      });

      const resize = () => {
        if (!renderer) return;
        const width = window.innerWidth;
        const height = Math.max(1, window.innerHeight);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        renderer.setSize(width, height, false);
        const mobileScale = width < 720 ? 0.86 : 1;
        const ringRadius = Math.min(width * 0.28, 380) + 120;
        group.scale.setScalar((ringRadius / 500) * mobileScale);
      };

      resize();
      window.addEventListener('resize', resize, { passive: true });
      if (!disposed) {
        stageRef.current?.setAttribute('data-webgl', 'ready');
        if (renderer && !reducedMotionRef.current) {
          renderer.domElement.style.display = 'block';
        }
      }

      return () => {
        disposed = true;
        window.removeEventListener('resize', resize);
        threeSceneRef.current = null;
        geometry.dispose();
        materials.forEach((material) => material.dispose());
        textures.forEach((texture) => texture.dispose());
        renderer?.dispose();
        renderer?.forceContextLoss();
        renderer?.domElement.remove();
      };
    } catch (error) {
      console.warn(
        'ChooseYourSide is using its CSS fallback because WebGL setup failed.',
        error,
      );
      setUnavailable();
      geometry.dispose();
      materials.forEach((material) => material.dispose());
      textures.forEach((texture) => texture.dispose());
      renderer?.dispose();
      renderer?.forceContextLoss();
      renderer?.domElement.remove();
      return () => {
        disposed = true;
      };
    }
  }, []);

  const updateScene = useCallback((
    progress: number,
    time: number,
    targetProgress = progress,
  ) => {
    const reducedMotion = reducedMotionRef.current;
    const finalState = progress >= 0.98 || modalRestoreRef.current;
    const keyboardOpen =
      stageRef.current?.dataset.keyboardOpen === 'true';
    const restoreOptions = modalRestoreRef.current;
    const sceneAOpacity = keyboardOpen || restoreOptions
      ? 0
      :
      1 -
      easeInOutCubic(
        seg(progress, reducedMotion ? 0 : 0.22, reducedMotion ? 0.2 : 0.42),
      );
    const sceneBOpacity = keyboardOpen || restoreOptions || finalState
      ? 1
      : easeInOutCubic(
          seg(progress, reducedMotion ? 0.2 : 0.55, reducedMotion ? 0.4 : 0.72),
        );
    const introProgress = easeInOutCubic(
      seg(progress, 0, reducedMotion ? 0.2 : 0.22),
    );
    const intro = introRef.current;
    if (intro) {
      intro.style.opacity = String(sceneAOpacity);
      intro.style.visibility =
        sceneAOpacity < 0.01 ? 'hidden' : 'visible';
      intro.style.pointerEvents = 'none';
      intro.style.setProperty(
        '--intro-transform',
        reducedMotion
          ? 'none'
          : `perspective(1000px) translateZ(${-300 * introProgress}px) scale(${1 - introProgress * 0.08})`,
      );
    }

    const options = optionsRef.current;
    if (options) {
      options.style.opacity = String(sceneBOpacity);
      options.style.visibility = 'visible';
      options.style.pointerEvents =
        keyboardOpen || restoreOptions || finalState || (sceneBOpacity > 0.98 && progress > 0.8)
          ? 'auto'
          : 'none';
    }
    if (scrollHintRef.current) {
      scrollHintRef.current.dataset.hidden = String(targetProgress > 0.015);
    }

    const active = progress > 0.8;
    if (active !== isOnRef.current) {
      isOnRef.current = active;
      setIsOn(active);
    }
    stageRef.current?.setAttribute('data-on', String(active));

    const titleStart = reducedMotion ? 0.2 : 0.59;
    titleWordsRef.current.forEach((word, index) => {
      const reveal = easeInOutCubic(
        seg(progress, titleStart + index * 0.035, titleStart + 0.1 + index * 0.035),
      );
      const visibleReveal = keyboardOpen || restoreOptions || finalState ? 1 : reveal;
      revealStyle(
        word,
        visibleReveal,
        (1 - visibleReveal) * 30,
      );
    });

    const ringProgress = seg(progress, 0.1, 0.8);
    const cardStart = reducedMotion ? 0.35 : 0.72;
    cardRefs.current.forEach((card, index) => {
      const start = cardStart + index * (reducedMotion ? 0.02 : 0.015);
      const enter = keyboardOpen || restoreOptions || finalState
        ? 1
        : easeInOutCubic(
            seg(progress, start, start + (reducedMotion ? 0.1 : 0.12)),
          );
      if (
        enter >= 0.98 &&
        !reducedMotion &&
        !roleEntrancesPlayedRef.current.has(index)
      ) {
        const surface = card?.querySelector<HTMLElement>('[data-interactive-surface]');
        const bounds = surface?.getBoundingClientRect();
        if (surface && bounds && bounds.width > 0 && bounds.height > 0) {
          roleEntrancesPlayedRef.current.add(index);
          const isClient = card?.dataset.role === 'client';
          const tween = gsap.fromTo(
            surface,
            isClient
              ? { x: -120, y: 12, rotationY: 25, rotationX: 4, transformPerspective: 900, opacity: 0 }
              : { x: 120, y: -12, rotationY: -25, rotationX: -4, transformPerspective: 900, opacity: 0 },
            {
              x: 0,
              y: 0,
              rotationY: 0,
              rotationX: 0,
              opacity: 1,
              scale: 1,
              duration: 1,
              delay: isClient ? 0 : 0.14,
              ease: 'power4.out',
              clearProps: 'transform',
            },
          );
          roleEntranceTweensRef.current.push(tween);
        }
      }
      revealStyle(
        card,
        enter,
        (1 - enter) * 60,
        (1 - enter) * 18,
      );
    });

    const floatingOpacity = reducedMotion
      ? 0
      : seg(progress, 0.04, 0.2) * (1 - seg(progress, 0.4, 0.52));
    const showCollage = !reducedMotion && progress < 0.52;
    if (showCollage !== collageVisibleRef.current) {
      collageVisibleRef.current = showCollage;
      setCollageVisible(showCollage);
    }
    floatingCardRefs.current.forEach((card, index) => {
      if (!card) return;
      const phase = time / 1000 + index * 1.3;
      card.style.opacity = String(floatingOpacity * 0.95);
      card.style.visibility =
        floatingOpacity < 0.01 ? 'hidden' : 'visible';
      card.style.transform =
        `translate3d(${Math.sin(phase * 0.6) * 18}px,${Math.cos(phase * 0.5) * 22}px,${Math.sin(phase * 0.4) * 120}px)` +
        ` rotateX(${12 + Math.sin(phase) * 10}deg) rotateY(${-24 + Math.cos(phase * 0.7) * 18}deg) rotateZ(${Math.sin(phase * 0.5) * 8}deg)`;
    });

    if (reducedMotion) {
      hideThreeScene(threeSceneRef.current);
    } else {
      const fadeIn = seg(progress, 0.1, 0.25);
      const fadeOut = seg(progress, 0.62, 0.8);
      const opacity = Math.min(fadeIn, 1 - fadeOut);
      const threeScene = threeSceneRef.current;
      if (threeScene) {
        if (opacity > 0.001) {
          threeScene.renderer.domElement.style.visibility = 'visible';
          updateThreeScene(threeScene, ringProgress, time, opacity);
        } else {
          hideThreeScene(threeScene);
        }
      }

      const ringRadius =
        Math.min(window.innerWidth * 0.28, 380) + 120;
      const worldToPixels =
        window.innerHeight /
        (2 * 9 * Math.tan(THREE.MathUtils.degToRad(50 / 2)));
      const fallbackOpacity = Math.min(fadeIn, 1 - fadeOut);
      fallbackPanelRefs.current.forEach((panel, index) => {
        if (!panel) return;
        if (fallbackOpacity <= 0.001) {
          panel.style.opacity = '0';
          panel.style.visibility = 'hidden';
          return;
        }
        const angle =
          (index / PANEL_COUNT) * Math.PI * 2 +
          ringProgress * Math.PI * 2 * 0.9;
        const y =
          -(((index % 3) - 1) * 2.6 + (0.5 - ringProgress) * 14) *
          worldToPixels;
        panel.style.opacity = String(fallbackOpacity);
        panel.style.transform =
          `translate(-50%, -50%) rotateY(${angle}rad) translateY(${y}px) ` +
          `translateZ(${ringRadius}px) rotateX(-12deg) rotateZ(${Math.sin(time * 0.0005 + index) * 1.2}deg)`;
        panel.style.visibility = 'visible';
      });
    }
  }, []);

  const handleScrollProgress = useCallback(
    (progress: number, time: number, targetProgress: number) => {
      if (
        navigationBypassRef.current &&
        targetProgress < previousTargetProgressRef.current - 0.0005
      ) {
        navigationBypassRef.current = false;
      }
      previousTargetProgressRef.current = targetProgress;
      if (navigationBypassRef.current) {
        updateScene(1, time, 1);
        return;
      }
      updateScene(progress, time, targetProgress);
    },
    [updateScene],
  );

  useEffect(() => {
    const skipRoleReveal = () => {
      const wrapper = wrapperRef.current;
      if (wrapper) {
        const scrollDistance = Math.max(
          1,
          wrapper.offsetHeight - window.innerHeight,
        );
        previousTargetProgressRef.current = clamp(
          -wrapper.getBoundingClientRect().top / scrollDistance,
          0,
          1,
        );
      }
      navigationBypassRef.current = true;
      updateScene(1, performance.now(), 1);
    };
    const resetPreview = () => setPreviewRoleCurrent(null);
    window.addEventListener('rhea:skip-role-reveal', skipRoleReveal);
    window.addEventListener('blur', resetPreview);
    window.addEventListener('pointercancel', resetPreview);
    window.addEventListener('rhea:interactive-reset', resetPreview);
    return () => {
      window.removeEventListener('rhea:skip-role-reveal', skipRoleReveal);
      window.removeEventListener('blur', resetPreview);
      window.removeEventListener('pointercancel', resetPreview);
      window.removeEventListener('rhea:interactive-reset', resetPreview);
    };
  }, [updateScene]);

  useSmoothedScrollProgress(wrapperRef, handleScrollProgress, transitionActive);

  const updateKeyboardVisibility = useCallback(
    (keyboardOpen: boolean) => {
      stageRef.current?.setAttribute(
        'data-keyboard-open',
        String(keyboardOpen),
      );
      const wrapper = wrapperRef.current;
      if (!wrapper) return;
      const scrollDistance = Math.max(
        1,
        wrapper.offsetHeight - window.innerHeight,
      );
      const progress = clamp(
        -wrapper.getBoundingClientRect().top / scrollDistance,
        0,
        1,
      );
      updateScene(progress, performance.now());
    },
    [updateScene],
  );

  const setPreviewRole = (role: SideRole | null) => {
    setPreviewRoleCurrent(role);
  };
  const renderCard = (
    role: SideRole,
    label: string,
    description: string,
    index: number,
  ) => {
    const isClient = role === 'client';
    const Icon = isClient ? UserRound : UsersRound;
    const question = roleContent[role].questions[0];
    return (
      <article
        key={role}
        ref={(element) => {
          cardRefs.current[index] = element;
        }}
        className={`${styles.card} ${isClient ? styles.cardClient : styles.cardFreelancer}`}
        data-interactive-card="role"
        data-interactive-tilt
        data-role={role}
        data-interactive-selected={selectedRole === role ? 'true' : undefined}
        onMouseMove={(event) => {
          if (reducedMotionRef.current) return;
          const surface = event.currentTarget.querySelector<HTMLElement>('[data-interactive-surface]');
          if (!surface) return;
          const bounds = event.currentTarget.getBoundingClientRect();
          const px = (event.clientX - bounds.left) / bounds.width - 0.5;
          const py = (event.clientY - bounds.top) / bounds.height - 0.5;
          gsap.to(surface, {
            rotationY: px * 10,
            rotationX: -py * 10,
            transformPerspective: 900,
            duration: 0.4,
            ease: 'power2.out',
            overwrite: 'auto',
          });
        }}
        onMouseLeave={(event) => {
          if (reducedMotionRef.current) return;
          const surface = event.currentTarget.querySelector<HTMLElement>('[data-interactive-surface]');
          if (!surface) return;
          gsap.to(surface, {
            rotationY: 0,
            rotationX: 0,
            duration: 0.7,
            ease: 'elastic.out(1, 0.6)',
            overwrite: 'auto',
          });
        }}
      >
        <div className={styles.cardFace} data-interactive-surface>
          <button
            type="button"
            className={styles.cardButton}
            data-focus-style="card"
            aria-label={`Choose ${isClient ? 'Client' : 'Freelancer'}`}
            aria-pressed={selectedRole === role}
            disabled={entering}
            onClick={(event) => onChooseRole(role, event.currentTarget)}
            onMouseEnter={() => {
              setPreviewRole(role);
            }}
            onFocus={() => {
              setPreviewRole(role);
            }}
            onBlur={(event) => {
              if (!event.currentTarget.closest('article')?.contains(event.relatedTarget)) {
                setPreviewRole(null);
              }
            }}
          >
            <span className={styles.iconTile}>
              <Icon size={20} aria-hidden="true" />
            </span>
            <span className={styles.cardLabel}>{label}</span>
            <span className={styles.cardName}>{isClient ? 'Client' : 'Freelancer'}</span>
            <span className={styles.cardDescription}>{description}</span>
          </button>
          {isClient ? (
            <Link
              className={styles.cardLink}
              data-focus-style="card"
              href="/client"
              prefetch={false}
              aria-label="Explore the client experience"
              aria-disabled={entering}
              tabIndex={entering ? -1 : undefined}
              onClick={(event) => {
                if (entering) event.preventDefault();
              }}
              onMouseEnter={() => setPreviewRole(role)}
              onFocus={() => setPreviewRole(role)}
              onBlur={() => setPreviewRole(null)}
            >
              Explore
            </Link>
          ) : (
            <button
              type="button"
              className={styles.cardLink}
              data-focus-style="card"
              aria-label="Explore the freelancer experience"
              disabled={entering}
              onClick={(event) => onChooseRole(role, event.currentTarget)}
              onMouseEnter={() => setPreviewRole(role)}
              onFocus={() => setPreviewRole(role)}
              onBlur={() => setPreviewRole(null)}
            >
              Explore
            </button>
          )}
          {previewRoleCurrent === role && selectedRole !== role && (
            <aside
              className={styles.preview}
              role="region"
              aria-label={`${isClient ? 'Client' : 'Freelancer'} role preview`}
              aria-live="polite"
              aria-atomic="true"
            >
              <p className={styles.previewLabel}>{label}</p>
              <p className={styles.previewQuestion}>{question.text}</p>
            </aside>
          )}
        </div>
      </article>
    );
  };

  const words = ['Who', 'are', 'you', 'today?'];

  return (
    <section
      ref={wrapperRef}
      id="choose-role"
      className={styles.wrapper}
      aria-label="Choose your side"
    >
      <div
        ref={stageRef}
        className={styles.stage}
        data-on={String(isOn)}
        data-webgl="unavailable"
        data-reduced-motion="false"
      >
        <div className={styles.fallbackRing} aria-hidden="true">
          {Array.from({ length: PANEL_COUNT }, (_, index) => (
            <div
              key={index}
              ref={(element) => {
                fallbackPanelRefs.current[index] = element;
              }}
              className={styles.fallbackPanel}
              style={
                {
                  backgroundImage: `url(${SCREENSHOT_CARDS[index % SCREENSHOT_CARDS.length]})`,
                } as CSSProperties
              }
            />
          ))}
        </div>
        {collageVisible && (
        <div className={styles.floatingCards} aria-hidden="true">
          {FLOATING_CARD_POSITIONS.map(([x, y], index) => (
            <div
              key={index}
              ref={(element) => {
                floatingCardRefs.current[index] = element;
              }}
              className={styles.floatingCard}
              style={
                {
                  backgroundImage: `url(${SCREENSHOT_CARDS[index % SCREENSHOT_CARDS.length]})`,
                  left: `${x}%`,
                  top: `${y}%`,
                } as CSSProperties
              }
            />
          ))}
        </div>
        )}
        <div
          ref={introRef}
          className={styles.intro}
          style={
            {
              opacity: 1,
              visibility: 'visible',
              '--intro-blur': '0px',
              '--intro-transform': 'none',
            } as CSSProperties
          }
        >
          <p className={`${styles.introEyebrow} rhea-intro-reveal`}>01 / Choose your side</p>
          <h2 className={`${styles.introTitle} rhea-intro-reveal`} id="role-title">
            Two sides. One shared understanding.
          </h2>
          <p className={`${styles.introDescription} rhea-intro-reveal`}>
            Choose a perspective. Rhea brings both people back to the same clear
            project story.
          </p>
        </div>
        <div
          ref={optionsRef}
          className={styles.options}
          data-role-options
          style={{ opacity: 0, visibility: 'visible' }}
          onFocusCapture={() => {
            updateKeyboardVisibility(true);
          }}
          onBlurCapture={(event) => {
            if (
              !(event.relatedTarget instanceof Node) ||
              !event.currentTarget.contains(event.relatedTarget)
            ) {
              updateKeyboardVisibility(false);
            }
          }}
        >
          <h2 className={styles.optionsTitle} aria-label="Who are you today?">
            {words.map((word, index) => (
              <span
                key={word}
                ref={(element) => {
                  titleWordsRef.current[index] = element;
                }}
                aria-hidden="true"
                className={styles.titleWord}
                style={
                  {
                    '--reveal-opacity': 0,
                    '--reveal-y': '30px',
                    '--reveal-blur': '6px',
                  } as CSSProperties
                }
              >
                {word}
              </span>
            ))}
          </h2>
          <div
            className={styles.cards}
            data-role-choices
            data-selected={selectedRole ?? undefined}
            onMouseLeave={() => {
              setPreviewRole(null);
            }}
            onBlur={(event) => {
              if (
                !(event.relatedTarget instanceof Node) ||
                !event.currentTarget.contains(event.relatedTarget)
              ) {
                setPreviewRole(null);
              }
            }}
          >
            {renderCard(
              'client',
              'For the person with the idea',
              'Share what you need. See what is understood, and what still needs your voice.',
              0,
            )}
            {renderCard(
              'freelancer',
              'For the person doing the work',
              'Align on scope, timing, and client decisions before work begins.',
              1,
            )}
          </div>
          <div className={styles.actions}>
            <button
              type="button"
              className={styles.signInButton}
              data-magnetic
              data-focus-style="ink"
              onClick={(event) => onOpenSignIn(event.currentTarget)}
              disabled={entering}
            >
              Sign in
            </button>
            <button
              type="button"
              className={styles.demoButton}
              data-magnetic
              data-demo-button
              data-focus-style="gold"
              onClick={onDemo}
              disabled={entering || demoLoading}
            >
              <Paperclip data-paperclip size={15} aria-hidden="true" />
              {demoLoading ? 'Opening demo…' : 'Try the demo'}
            </button>
          </div>
          {demoError && (
            <p className={styles.demoError} role="alert">
              {demoError}
            </p>
          )}
        </div>
      </div>
      <p
        ref={scrollHintRef}
        className={styles.scrollHint}
        data-scroll-hint
        aria-hidden="true"
        data-hidden="false"
      >
        Scroll down <ChevronDown size={14} />
      </p>
    </section>
  );
}
