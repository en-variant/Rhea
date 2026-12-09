'use client';

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type SyntheticEvent,
} from 'react';
import * as THREE from 'three';
import { gsap } from 'gsap';
import { Flip } from 'gsap/Flip';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Image from 'next/image';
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
type RoleTransitionState = 'idle' | 'expanding' | 'modal-open' | 'closing';
type CloseRoleTransition = (onComplete?: () => void, animate?: boolean) => void;

interface SideRoleContent {
  intro: string;
  questions: { text: string; note: string }[];
}

interface ChooseYourSideProps {
  roleContent: Record<SideRole, SideRoleContent>;
  selectedRole: SideRole | null;
  onChooseRole: (role: SideRole, trigger: HTMLButtonElement) => void;
  onOpenSignIn: (trigger: HTMLButtonElement) => void;
  onRegisterRoleCloser?: (closeRole: CloseRoleTransition | null) => void;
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

interface ShowcaseImage {
  slug: string;
  url: string;
  device: 'desktop' | 'mobile';
  src: string;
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

function isShowcaseImage(value: unknown): value is ShowcaseImage {
  if (!value || typeof value !== 'object') return false;
  const image = value as Record<string, unknown>;
  return (
    typeof image.slug === 'string' &&
    typeof image.url === 'string' &&
    (image.device === 'desktop' || image.device === 'mobile') &&
    typeof image.src === 'string'
  );
}

function getShowcaseSource(
  images: ShowcaseImage[],
  index: number,
  device: ShowcaseImage['device'],
): string {
  const matchingImages = images.filter((image) => image.device === device);
  return matchingImages.length
    ? matchingImages[index % matchingImages.length].src
    : SCREENSHOT_CARDS[index % SCREENSHOT_CARDS.length];
}

function applyFallbackImage(
  event: SyntheticEvent<HTMLImageElement>,
  fallbackSource: string,
): void {
  const image = event.currentTarget;
  if (image.dataset.fallbackApplied === 'true') return;
  image.dataset.fallbackApplied = 'true';
  image.removeAttribute('srcset');
  image.src = fallbackSource;
}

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
  onRegisterRoleCloser,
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
  const roleTransitionRef = useRef<{
    state: RoleTransitionState;
    chosen: HTMLElement | null;
    other: HTMLElement | null;
    trigger: HTMLElement | null;
  }>({ state: 'idle', chosen: null, other: null, trigger: null });
  const roleFlipTweenRef = useRef<gsap.core.Tween | gsap.core.Timeline | null>(null);
  const roleResetSafetyRef = useRef<gsap.core.Tween | null>(null);
  const roleExpandSafetyRef = useRef<number | null>(null);
  const pausedScrollTriggersRef = useRef<ScrollTrigger[]>([]);
  const roleEntrancesPlayedRef = useRef(new Set<number>());
  const roleEntranceTweensRef = useRef<Array<gsap.core.Tween | gsap.core.Timeline>>([]);
  const fallbackPanelRefs = useRef<Array<HTMLDivElement | null>>([]);
  const floatingCardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const threeSceneRef = useRef<ThreeScene | null>(null);
  const threeSceneReadyRef = useRef(false);
  const loadShowcaseTexturesRef = useRef<(() => void) | null>(null);
  const loadRemainingShowcaseRef = useRef<(() => void) | null>(null);
  const [isOn, setIsOn] = useState(false);
  const [roleTransitionActive, setRoleTransitionActive] = useState(false);
  const [previewRoleCurrent, setPreviewRoleCurrent] =
    useState<SideRole | null>(null);
  const [collageVisible, setCollageVisible] = useState(true);
  const [showcaseImages, setShowcaseImages] = useState<ShowcaseImage[]>([]);
  const isOnRef = useRef(false);
  const reducedMotionRef = useRef(false);
  const modalWasOpenRef = useRef(false);
  const modalRestoreRef = useRef(false);
  const collageVisibleRef = useRef(true);
  const navigationBypassRef = useRef(false);
  const previousTargetProgressRef = useRef(0);
  const transitionActive = useWorkspaceTransitionActive();

  const pauseScrollTriggers = useCallback(() => {
    if (pausedScrollTriggersRef.current.length) return;
    pausedScrollTriggersRef.current = ScrollTrigger.getAll();
    pausedScrollTriggersRef.current.forEach((trigger) => trigger.disable(false));
  }, []);

  const resumeScrollTriggers = useCallback(() => {
    const triggers = pausedScrollTriggersRef.current;
    pausedScrollTriggersRef.current = [];
    if (!triggers.length) return;
    triggers.forEach((trigger) => trigger.enable(false, false));
    ScrollTrigger.refresh();
  }, []);

  useEffect(() => {
    let cancelled = false;
    void fetch('/showcase/manifest.json')
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`Showcase manifest request failed (${response.status}).`);
        }
        const payload: unknown = await response.json();
        if (!Array.isArray(payload)) {
          throw new Error('Showcase manifest must be a JSON array.');
        }
        const images = payload.filter(isShowcaseImage);
        if (!images.length) {
          throw new Error('Showcase manifest contains no usable images.');
        }
        if (!cancelled) setShowcaseImages(images);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        console.warn(
          'Using the existing Rhea screenshots because the showcase manifest could not be loaded.',
          error,
        );
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const hardResetRoleCards = useCallback(() => {
    const { chosen, other } = roleTransitionRef.current;
    const cards = [chosen, other].filter(
      (card): card is HTMLElement => card !== null,
    );
    roleFlipTweenRef.current?.kill();
    roleFlipTweenRef.current = null;
    if (roleExpandSafetyRef.current !== null) {
      window.clearTimeout(roleExpandSafetyRef.current);
      roleExpandSafetyRef.current = null;
    }
    roleResetSafetyRef.current?.kill();
    roleResetSafetyRef.current = null;
    roleEntranceTweensRef.current.forEach((tween) => tween.kill());
    roleEntranceTweensRef.current = [];
    gsap.killTweensOf(cards);
    cards.forEach((card) => {
      card.classList.remove('is-expanded', 'is-collapsed');
    });
    if (cards.length) gsap.set(cards, { clearProps: 'all' });
    cards.forEach((card) => revealStyle(card, 1, 0, 0));
    if (other) other.style.pointerEvents = '';
    cards.forEach((card) => {
      const surface = card.querySelector<HTMLElement>('[data-interactive-surface]');
      if (surface) gsap.set(surface, { clearProps: 'transform,opacity' });
    });
    roleTransitionRef.current = {
      state: 'idle',
      chosen: null,
      other: null,
      trigger: null,
    };
    setRoleTransitionActive(false);
    resumeScrollTriggers();
  }, [resumeScrollTriggers]);

  const closeRole = useCallback<CloseRoleTransition>((onComplete, animate = true) => {
    const transition = roleTransitionRef.current;
    if (transition.state === 'idle') {
      onComplete?.();
      return;
    }
    if (transition.state === 'closing') return;
    transition.state = 'closing';

    const { chosen, other } = transition;
    if (!animate || reducedMotionRef.current || !chosen || !other) {
      hardResetRoleCards();
      onComplete?.();
      return;
    }

    let completionScheduled = false;
    const complete = () => {
      if (completionScheduled || roleTransitionRef.current.state !== 'closing') return;
      completionScheduled = true;
      window.setTimeout(() => {
        if (roleTransitionRef.current.state !== 'closing') return;
        roleFlipTweenRef.current = null;
        hardResetRoleCards();
        onComplete?.();
      });
    };

    roleResetSafetyRef.current = gsap.delayedCall(1.2, complete);
    try {
      gsap.killTweensOf([chosen, other]);
      const snapshot = Flip.getState([chosen, other]);
      chosen.classList.remove('is-expanded');
      other.classList.remove('is-collapsed');
      gsap.set([chosen, other], { clearProps: 'all' });
      revealStyle(chosen, 1, 0, 0);
      revealStyle(other, 1, 0, 0);
      other.style.pointerEvents = '';
      gsap.set(other, { opacity: 0 });

      roleFlipTweenRef.current = Flip.from(snapshot, {
        duration: 0.6,
        ease: 'power3.inOut',
        absolute: true,
        onComplete: complete,
      });
      gsap.to(other, { opacity: 1, duration: 0.4, ease: 'power2.out', overwrite: 'auto' });
    } catch (error) {
      console.warn('Role card reset animation failed; restoring the role cards.', error);
      complete();
    }
  }, [hardResetRoleCards]);

  useEffect(() => {
    onRegisterRoleCloser?.(closeRole);
    return () => {
      closeRole(undefined, false);
      onRegisterRoleCloser?.(null);
    };
  }, [closeRole, onRegisterRoleCloser]);

  useEffect(() => {
    if (!roleTransitionActive) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (
        event.key !== 'Escape' ||
        roleTransitionRef.current.state !== 'expanding'
      ) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      hardResetRoleCards();
    };
    window.addEventListener('keydown', handleEscape, true);
    return () => window.removeEventListener('keydown', handleEscape, true);
  }, [hardResetRoleCards, roleTransitionActive]);

  useEffect(() => {
    const intro = introRef.current;
    if (!intro) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const context = gsap.context(() => {
      const eyebrow = intro.querySelector<HTMLElement>('[data-anim="section01-eyebrow"]');
      const words = intro.querySelectorAll<HTMLElement>('[data-anim="section01-heading-word"]');
      const subtext = intro.querySelector<HTMLElement>('[data-anim="section01-subtext"]');
      const timeline = gsap.timeline({ defaults: { ease: 'expo.out' } });

      if (eyebrow) {
        gsap.set(eyebrow, { letterSpacing: '0.18em', opacity: 0 });
        timeline.to(eyebrow, { letterSpacing: '0.12em', opacity: 1, duration: 0.55 }, 0);
      }
      if (words.length) {
        gsap.set(words, { yPercent: 115, opacity: 0, transformOrigin: '50% 100%' });
        timeline.to(words, { yPercent: 0, opacity: 1, duration: 0.75, stagger: 0.08, ease: 'power4.out' }, 0.12);
      }
      if (subtext) {
        timeline.fromTo(subtext, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.55, ease: 'power2.out' }, 0.58);
      }
      const scrollIcon = scrollHintRef.current?.querySelector('svg');
      if (scrollIcon) {
        gsap.to(scrollIcon, {
          y: 4,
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
          if (!material.map) {
            material.map = textures[index % textures.length];
            material.needsUpdate = true;
          }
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
        threeSceneReadyRef.current = true;
        loadShowcaseTexturesRef.current?.();
      }

      return () => {
        disposed = true;
        threeSceneReadyRef.current = false;
        loadRemainingShowcaseRef.current = null;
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

  useEffect(() => {
    const portraitImages = showcaseImages.filter((image) => image.device === 'mobile');
    if (!portraitImages.length) return;

    let disposed = false;
    let activeScene: ThreeScene | null = null;
    let initialLoadStarted = false;
    const loadedIndices = new Set<number>();
    const loadingIndices = new Set<number>();
    const failedIndices = new Set<number>();
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');

    const loadRange = (start: number, end: number) => {
      if (!activeScene || !threeSceneReadyRef.current) return;
      const scene = activeScene;
      const indices = Array.from({ length: Math.max(0, end - start) }, (_, offset) => start + offset)
        .filter((index) =>
          !loadedIndices.has(index) &&
          !loadingIndices.has(index) &&
          !failedIndices.has(index),
        );
      indices.forEach((index) => loadingIndices.add(index));
      void Promise.all(
        indices.map(async (index) => ({
          index,
          texture: await loadScreenshotTexture(loader, portraitImages[index].src),
        })),
      ).then((loaded) => {
        loaded.forEach(({ index, texture }) => {
          loadingIndices.delete(index);
          if (!texture) {
            failedIndices.add(index);
            console.warn(`Could not load showcase image ${portraitImages[index].src}; keeping its fallback panel.`);
            return;
          }
          if (disposed || threeSceneRef.current !== scene) {
            texture.dispose();
            return;
          }
          const anisotropy = Math.min(8, scene.renderer.capabilities.getMaxAnisotropy());
          texture.colorSpace = THREE.SRGBColorSpace;
          texture.generateMipmaps = true;
          texture.minFilter = THREE.LinearMipmapLinearFilter;
          texture.magFilter = THREE.LinearFilter;
          texture.anisotropy = anisotropy;
          scene.textures.push(texture);
          loadedIndices.add(index);
          scene.materials.forEach((material, panelIndex) => {
            if (panelIndex % portraitImages.length === index) {
              material.map = texture;
              material.needsUpdate = true;
            }
          });
        });
      });
    };

    const initialize = () => {
      const scene = threeSceneRef.current;
      if (!threeSceneReadyRef.current || !scene) return;
      activeScene = scene;
      if (!initialLoadStarted) {
        initialLoadStarted = true;
        loadRange(0, Math.min(3, portraitImages.length));
      }
      loadRemainingShowcaseRef.current = () => loadRange(3, portraitImages.length);
    };

    loadShowcaseTexturesRef.current = initialize;
    initialize();
    return () => {
      disposed = true;
      if (loadShowcaseTexturesRef.current === initialize) {
        loadShowcaseTexturesRef.current = null;
        loadRemainingShowcaseRef.current = null;
      }
    };
  }, [showcaseImages]);

  const updateScene = useCallback((
    progress: number,
    time: number,
    targetProgress = progress,
  ) => {
    const reducedMotion = reducedMotionRef.current;
    if (progress > 0.02) loadRemainingShowcaseRef.current?.();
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
        0,
      );
    });

    const ringProgress = seg(progress, 0.1, 0.8);
    const cardStart = reducedMotion ? 0.35 : 0.72;
    const dealEnter = keyboardOpen || restoreOptions || finalState
      ? 1
      : easeInOutCubic(seg(progress, cardStart, cardStart + (reducedMotion ? 0.1 : 0.12)));
    if (
      !reducedMotion &&
      roleTransitionRef.current.state === 'idle' &&
      dealEnter >= 0.98 &&
      !roleEntrancesPlayedRef.current.has(0)
    ) {
      const client = cardRefs.current[0];
      const freelancer = cardRefs.current[1];
      const parent = client?.parentElement;
      if (client && freelancer && parent) {
        roleEntrancesPlayedRef.current.add(0);
        const parentRect = parent.getBoundingClientRect();
        const midX = parentRect.left + parentRect.width / 2;
        const clientRect = client.getBoundingClientRect();
        const freelancerRect = freelancer.getBoundingClientRect();
        gsap.set(client, { transformPerspective: 900, x: midX - (clientRect.left + clientRect.width / 2), rotate: -4, zIndex: 2 });
        gsap.set(freelancer, { transformPerspective: 900, x: midX - (freelancerRect.left + freelancerRect.width / 2), rotate: 3, zIndex: 1 });
        const timeline = gsap.timeline();
        timeline
          .to(client, { x: 0, rotate: 0, duration: 0.95, ease: 'back.out(1.35)' })
          .to(freelancer, { x: 0, rotate: 0, duration: 0.95, ease: 'back.out(1.35)' }, '<0.08');
        const iconNodes = [
          ...client.querySelectorAll<SVGElement>('[data-anim="card-icon"] svg path, [data-anim="card-icon"] svg circle'),
          ...freelancer.querySelectorAll<SVGElement>('[data-anim="card-icon"] svg path, [data-anim="card-icon"] svg circle'),
        ];
        iconNodes.forEach((node) => {
          const length = 'getTotalLength' in node && typeof node.getTotalLength === 'function'
            ? node.getTotalLength()
            : 40;
          gsap.set(node, { strokeDasharray: length, strokeDashoffset: length });
        });
        timeline.to(iconNodes, { strokeDashoffset: 0, duration: 0.7, stagger: 0.05, ease: 'power2.out' }, '-=0.3');
        roleEntranceTweensRef.current.push(timeline);
      }
    }
    cardRefs.current.forEach((card, index) => {
      const start = cardStart + index * (reducedMotion ? 0.02 : 0.015);
      const enter = keyboardOpen || restoreOptions || finalState
        ? 1
        : easeInOutCubic(
            seg(progress, start, start + (reducedMotion ? 0.1 : 0.12)),
          );
      revealStyle(
        card,
        enter,
        0,
        0,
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
          updateThreeScene(
            threeScene,
            ringProgress,
            time,
            opacity,
          );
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
      const visiblePanelCount = window.innerWidth < 720 ? 6 : PANEL_COUNT;
      fallbackPanelRefs.current.forEach((panel, index) => {
        if (!panel) return;
        if (fallbackOpacity <= 0.001 || index >= visiblePanelCount) {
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

  useSmoothedScrollProgress(
    wrapperRef,
    handleScrollProgress,
    transitionActive || roleTransitionActive || modalOpen,
  );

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

  useEffect(() => {
    gsap.registerPlugin(Flip, ScrollTrigger);
  }, []);

  useEffect(() => {
    if (!previewRoleCurrent || reducedMotionRef.current) return;
    const card = cardRefs.current[previewRoleCurrent === 'client' ? 0 : 1];
    if (!card) return;
    const frame = window.requestAnimationFrame(() => {
      const note = card.querySelector<HTMLElement>('[data-anim="card-note"]');
      if (!note) return;
      const side = previewRoleCurrent === 'client' ? 'left' : 'right';
      gsap.set(note, { perspective: 700 });
      gsap.fromTo(
        note,
        {
          rotateY: side === 'left' ? -80 : 80,
          opacity: 0,
          transformOrigin: side === 'left' ? '0% 50%' : '100% 50%',
        },
        {
          rotateY: 0,
          opacity: 1,
          duration: 0.5,
          ease: 'power3.out',
          overwrite: 'auto',
        },
      );
      gsap.from(
        note.querySelectorAll<HTMLElement>('[data-anim="note-line"]'),
        {
          yPercent: 100,
          opacity: 0,
          duration: 0.35,
          stagger: 0.06,
          ease: 'power3.out',
          overwrite: 'auto',
        },
      );
      const arrow = card.querySelector<HTMLElement>('[data-anim="card-arrow"]');
      if (arrow) {
        gsap.to(arrow, { x: 8, duration: 0.3, ease: 'power2.out', overwrite: 'auto' });
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [previewRoleCurrent]);

  const runRoleChooseTransition = (
    role: SideRole,
    trigger: HTMLElement,
    onDone: () => void,
  ) => {
    const transition = roleTransitionRef.current;
    if (transition.state !== 'idle') return;
    if (reducedMotionRef.current || entering) {
      transition.state = 'modal-open';
      transition.trigger = trigger;
      onDone();
      return;
    }
    const chosen = cardRefs.current[role === 'client' ? 0 : 1];
    const other = cardRefs.current[role === 'client' ? 1 : 0];
    if (!chosen || !other) {
      transition.state = 'modal-open';
      transition.trigger = trigger;
      onDone();
      return;
    }
    roleEntranceTweensRef.current.forEach((tween) => tween.kill());
    roleEntranceTweensRef.current = [];
    roleEntrancesPlayedRef.current.add(0);
    gsap.killTweensOf([chosen, other]);
    roleFlipTweenRef.current?.kill();
    roleFlipTweenRef.current = null;
    gsap.set([chosen, other], { clearProps: 'transform,transformOrigin,zIndex' });
    const chosenRect = chosen.getBoundingClientRect();
    const otherRect = other.getBoundingClientRect();
    if (chosenRect.width <= 0 || chosenRect.height <= 0 || otherRect.width <= 0 || otherRect.height <= 0) {
      transition.state = 'modal-open';
      transition.trigger = trigger;
      onDone();
      return;
    }
    transition.state = 'expanding';
    transition.chosen = chosen;
    transition.other = other;
    transition.trigger = trigger;
    setRoleTransitionActive(true);
    pauseScrollTriggers();
    let completed = false;
    const complete = () => {
      if (completed || roleTransitionRef.current.state !== 'expanding') return;
      completed = true;
      if (roleExpandSafetyRef.current !== null) {
        window.clearTimeout(roleExpandSafetyRef.current);
        roleExpandSafetyRef.current = null;
      }
      roleTransitionRef.current.state = 'modal-open';
      roleFlipTweenRef.current?.kill();
      roleFlipTweenRef.current = null;
      onDone();
    };
    roleExpandSafetyRef.current = window.setTimeout(complete, 1500);
    try {
      const state = Flip.getState([chosen, other]);
      gsap.set(chosen, { position: 'absolute', inset: '0', zIndex: 5, width: '100%', height: '100%' });
      gsap.set(other, { width: '30%', opacity: 0.2 });
      roleFlipTweenRef.current = Flip.from(state, {
        duration: 0.9,
        ease: 'power3.inOut',
        absolute: true,
        onComplete: complete,
      });
      gsap.to(other, { opacity: 0, duration: 0.5, ease: 'power2.in', overwrite: 'auto' });
    } catch (error) {
      console.warn('Role card expansion animation failed; continuing to the next screen.', error);
      complete();
    }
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
        data-anim={isClient ? 'card-client' : 'card-freelancer'}
        ref={(element) => {
          cardRefs.current[index] = element;
        }}
        className={`${styles.card} ${isClient ? styles.cardClient : styles.cardFreelancer}`}
        data-interactive-card="role"
        data-role={role}
        data-interactive-selected={selectedRole === role ? 'true' : undefined}
      >
        <div className={styles.cardFace} data-interactive-surface>
          <button
            type="button"
            className={styles.cardButton}
            data-focus-style="card"
            aria-label={`Choose ${isClient ? 'Client' : 'Freelancer'}`}
            aria-pressed={selectedRole === role}
            disabled={entering}
            onClick={(event) => {
              const trigger = event.currentTarget;
              runRoleChooseTransition(role, trigger, () => {
                onChooseRole(role, trigger);
              });
            }}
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
            <span className={styles.iconTile} data-anim="card-icon">
              <Icon size={20} aria-hidden="true" />
            </span>
            <span className={styles.cardLabel}>{label}</span>
            <span className={styles.cardName}>{isClient ? 'Client' : 'Freelancer'}</span>
            <span className={styles.cardDescription}>{description}</span>
          </button>
          <button
            type="button"
            className={styles.cardLink}
            data-focus-style="card"
            aria-label={`Explore the ${role} experience`}
            disabled={entering}
            onClick={(event) => {
              const trigger = event.currentTarget;
              runRoleChooseTransition(role, trigger, () => onChooseRole(role, trigger));
            }}
            onMouseEnter={() => setPreviewRole(role)}
            onFocus={() => setPreviewRole(role)}
            onBlur={() => setPreviewRole(null)}
          >
            <span>Explore</span>
            <span data-anim="card-arrow" aria-hidden="true">→</span>
          </button>
          {previewRoleCurrent === role && selectedRole !== role && (
            <aside
              className={styles.preview}
              data-anim="card-note"
              role="region"
              aria-label={`${isClient ? 'Client' : 'Freelancer'} role preview`}
              aria-live="polite"
              aria-atomic="true"
            >
              <p className={styles.previewLabel} data-anim="note-line">{label}</p>
              <p className={styles.previewQuestion} data-anim="note-line">{question.text}</p>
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
          {Array.from({ length: PANEL_COUNT }, (_, index) => {
            const fallbackSource = SCREENSHOT_CARDS[index % SCREENSHOT_CARDS.length];
            return (
              <div
                key={index}
                ref={(element) => {
                  fallbackPanelRefs.current[index] = element;
                }}
                className={styles.fallbackPanel}
              >
                <Image
                  src={getShowcaseSource(showcaseImages, index, 'mobile')}
                  className={styles.showcaseImage}
                  alt=""
                  aria-hidden="true"
                  fill
                  sizes="(max-width: 719px) 25vw, 240px"
                  loading={index < 3 ? 'eager' : 'lazy'}
                  fetchPriority={index < 3 ? 'high' : undefined}
                  decoding="async"
                  unoptimized
                  onError={(event) => applyFallbackImage(event, fallbackSource)}
                />
              </div>
            );
          })}
        </div>
        {collageVisible && (
        <div className={styles.floatingCards} aria-hidden="true">
          {FLOATING_CARD_POSITIONS.map(([x, y], index) => {
            const fallbackSource = SCREENSHOT_CARDS[index % SCREENSHOT_CARDS.length];
            return (
              <div
                key={index}
                ref={(element) => {
                  floatingCardRefs.current[index] = element;
                }}
                className={styles.floatingCard}
                style={{ left: `${x}%`, top: `${y}%` }}
              >
                <Image
                  src={getShowcaseSource(showcaseImages, index, 'mobile')}
                  className={styles.showcaseImage}
                  alt=""
                  aria-hidden="true"
                  fill
                  sizes="(max-width: 719px) 17vw, 210px"
                  loading={index < 3 ? 'eager' : 'lazy'}
                  fetchPriority={index < 3 ? 'high' : undefined}
                  decoding="async"
                  unoptimized
                  onError={(event) => applyFallbackImage(event, fallbackSource)}
                />
              </div>
            );
          })}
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
          <p
            className={`${styles.introEyebrow} rhea-intro-reveal`}
            data-anim="section01-eyebrow"
          >
            01 / Choose your side
          </p>
          <h2
            className={`${styles.introTitle} rhea-intro-reveal`}
            id="role-title"
            data-anim="section01-heading"
            aria-label="Two sides. One shared understanding."
          >
            {'Two sides. One shared understanding.'.split(' ').map((word, index) => (
              <span className={styles.headingWordMask} key={`${word}-${index}`}>
                <span data-anim="section01-heading-word">{word}</span>
              </span>
            ))}
          </h2>
          <p
            className={`${styles.introDescription} rhea-intro-reveal`}
            data-anim="section01-subtext"
          >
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
        <span data-anim="section01-scroll-cue">Scroll down</span>
        <ChevronDown size={14} />
      </p>
    </section>
  );
}
