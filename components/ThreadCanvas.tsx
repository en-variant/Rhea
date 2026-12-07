'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';

interface ThreadPoint {
  x: number;
  y: number;
}

interface ThreadLayout {
  width: number;
  height: number;
  documentHeight: number;
  radius: number;
  tubularSegments: number;
  radialSegments: number;
  points: ThreadPoint[];
  signature: string;
}

interface ThreadAnchors {
  body: HTMLElement;
  hero: HTMLElement;
  title: HTMLElement;
  roles: HTMLElement;
  roleChoices: HTMLElement;
  roleButtons: [HTMLElement, HTMLElement];
  receipt: HTMLElement;
  receiptCard: HTMLElement;
  story: HTMLElement;
  storyTitle: HTMLElement;
  storyCards: HTMLElement[];
  liveReceipt: HTMLElement;
  endLink: HTMLElement;
  questions: HTMLElement;
  footer: HTMLElement;
}

interface ThreadGeometry {
  curve: THREE.CatmullRomCurve3;
  geometry: THREE.TubeGeometry;
  accentGeometry: THREE.BufferGeometry;
  along: Float32Array;
  basePositions: Float32Array;
  baseNormals: Float32Array;
}

const PIXELS_PER_WORLD_UNIT = 120;
const DESKTOP_RADIUS = 0.14;
const MOBILE_RADIUS = 0.085;
const DESKTOP_SEGMENTS = 500;
const DESKTOP_RADIAL_SEGMENTS = 32;
const MOBILE_SEGMENTS = 320;
const MOBILE_RADIAL_SEGMENTS = 20;
const FOREST = '#1F4D36';
const SAGE = '#7FA58A';
const CORAL = '#E5534B';
const LERP_SPEED = 0.08;
const WOBBLE_SPEED = 0.45;
const WOBBLE_AMOUNT = 0.003;

function getThreadAnchors(): ThreadAnchors | null {
  const body = document.body;
  const hero = document.getElementById('welcome');
  const title = document.getElementById('welcome-title');
  const roles = document.getElementById('choose-role');
  const roleChoices = document.querySelector<HTMLElement>('[data-role-choices]');
  const roleButtons = roleChoices?.querySelectorAll<HTMLElement>(':scope > button');
  const receipt = document.getElementById('receipt');
  const receiptCard = document.querySelector<HTMLElement>('[aria-label="Sample project receipt"]');
  const story = document.getElementById('how-it-works');
  const storyTitle = document.getElementById('how-title');
  const storyCards = Array.from(
    document.querySelectorAll<HTMLElement>('#how-it-works [data-story-step]'),
  );
  const liveReceipt = document.querySelector<HTMLElement>('[aria-label="Rhea live receipt"]');
  const endLink = document.querySelector<HTMLElement>('[data-thread-end]');
  const questions = document.getElementById('questions');
  const footer = document.getElementById('brand');

  if (
    !hero ||
    !title ||
    !roles ||
    !roleChoices ||
    !roleButtons ||
    roleButtons.length !== 2 ||
    !receipt ||
    !receiptCard ||
    !story ||
    !storyTitle ||
    storyCards.length !== 3 ||
    !liveReceipt ||
    !endLink ||
    !questions ||
    !footer
  ) {
    return null;
  }

  return {
    body,
    hero,
    title,
    roles,
    roleChoices,
    roleButtons: [roleButtons[0], roleButtons[1]],
    receipt,
    receiptCard,
    story,
    storyTitle,
    storyCards,
    liveReceipt,
    endLink,
    questions,
    footer,
  };
}

function measureLayout(anchors: ThreadAnchors): ThreadLayout {
  const width = document.documentElement.clientWidth || window.innerWidth;
  const height = window.innerHeight;
  const scrollY = window.scrollY;
  const mobile = width < 768;
  const roleCardsStacked = width < 640;
  const radius = mobile ? MOBILE_RADIUS : DESKTOP_RADIUS;
  const tubularSegments = mobile ? MOBILE_SEGMENTS : DESKTOP_SEGMENTS;
  const radialSegments = mobile ? MOBILE_RADIAL_SEGMENTS : DESKTOP_RADIAL_SEGMENTS;
  const horizontalRange = { min: width * 0.1, max: width * 0.9 };
  const clampX = (x: number) => Math.min(horizontalRange.max, Math.max(horizontalRange.min, x));
  const documentY = (rect: DOMRect, offset = rect.height / 2) => scrollY + rect.top + offset;
  const points: ThreadPoint[] = [];

  const heroRect = anchors.hero.getBoundingClientRect();
  const titleRect = anchors.title.getBoundingClientRect();
  points.push(
    { x: clampX(titleRect.right + width * 0.035), y: documentY(heroRect, heroRect.height * 0.12) },
    { x: clampX(width * 0.84), y: documentY(titleRect, titleRect.height * 0.82) },
    { x: clampX(width * 0.17), y: documentY(heroRect, heroRect.height * 0.91) },
  );

  const rolesRect = anchors.roles.getBoundingClientRect();
  const choicesRect = anchors.roleChoices.getBoundingClientRect();
  const clientRect = anchors.roleButtons[0].getBoundingClientRect();
  const freelancerRect = anchors.roleButtons[1].getBoundingClientRect();
  const roleGapX = roleCardsStacked
    ? choicesRect.left + choicesRect.width * 0.5
    : (clientRect.right + freelancerRect.left) * 0.5;
  if (roleCardsStacked) {
    const gapY = (clientRect.bottom + freelancerRect.top) * 0.5;
    points.push(
      { x: clampX(width * 0.82), y: documentY(rolesRect, rolesRect.height * 0.16) },
      { x: clampX(roleGapX), y: scrollY + gapY - 8 },
      { x: clampX(roleGapX), y: scrollY + gapY + 8 },
      { x: clampX(width * 0.18), y: documentY(rolesRect, rolesRect.height * 0.94) },
    );
  } else {
    points.push(
      { x: clampX(width * 0.82), y: documentY(rolesRect, rolesRect.height * 0.16) },
      { x: clampX(roleGapX), y: documentY(choicesRect, choicesRect.height * 0.3) },
      { x: clampX(roleGapX), y: documentY(choicesRect, choicesRect.height * 0.7) },
      { x: clampX(width * 0.18), y: documentY(rolesRect, rolesRect.height * 0.94) },
    );
  }

  const receiptRect = anchors.receipt.getBoundingClientRect();
  const sampleRect = anchors.receiptCard.getBoundingClientRect();
  points.push(
    { x: clampX(sampleRect.right + width * 0.025), y: documentY(receiptRect, receiptRect.height * 0.3) },
    { x: clampX(sampleRect.left - width * 0.025), y: documentY(receiptRect, receiptRect.height * 0.82) },
  );

  const storyRect = anchors.story.getBoundingClientRect();
  const storyTitleRect = anchors.storyTitle.getBoundingClientRect();
  const storyCardsRect = anchors.storyCards.map((card) => card.getBoundingClientRect());
  const cardColumn = anchors.storyCards[0].parentElement?.getBoundingClientRect();
  const liveReceiptRect = anchors.liveReceipt.getBoundingClientRect();
  const besideCardsX = mobile
    ? clampX((cardColumn?.left ?? width * 0.1) + width * 0.035)
    : clampX((cardColumn?.right ?? width * 0.52) + Math.max(12, (liveReceiptRect.left - (cardColumn?.right ?? 0)) * 0.5));

  points.push({
    x: clampX(width * 0.82),
    y: documentY(storyRect, Math.min(storyRect.height * 0.16, storyTitleRect.bottom - storyRect.top + 18)),
  });
  for (const cardRect of storyCardsRect) {
    points.push({ x: besideCardsX, y: documentY(cardRect) });
  }
  points.push({
    x: clampX(liveReceiptRect.left + liveReceiptRect.width * 0.52),
    y: documentY(liveReceiptRect),
  });

  const endRect = anchors.endLink.getBoundingClientRect();
  points.push({ x: clampX(endRect.left + endRect.width * 0.5), y: documentY(endRect) });

  const questionsRect = anchors.questions.getBoundingClientRect();
  const footerRect = anchors.footer.getBoundingClientRect();
  const documentHeight = Math.max(
    document.documentElement.scrollHeight,
    anchors.body.scrollHeight,
    scrollY + questionsRect.bottom,
    scrollY + footerRect.bottom,
  );
  const signature = [
    width,
    height,
    documentHeight,
    radius,
    ...points.flatMap(({ x, y }) => [x.toFixed(1), y.toFixed(1)]),
  ].join(':');

  return {
    width,
    height,
    documentHeight,
    radius,
    tubularSegments,
    radialSegments,
    points,
    signature,
  };
}

function createTube(layout: ThreadLayout): ThreadGeometry {
  const curve = new THREE.CatmullRomCurve3(
    layout.points.map(({ x, y }) =>
      new THREE.Vector3(
        (x - layout.width * 0.5) / PIXELS_PER_WORLD_UNIT,
        (layout.height * 0.5 - y) / PIXELS_PER_WORLD_UNIT,
        0,
      ),
    ),
    false,
    'centripetal',
    0.5,
  );
  curve.arcLengthDivisions = layout.tubularSegments;
  const geometry = new THREE.TubeGeometry(
    curve,
    layout.tubularSegments,
    layout.radius,
    layout.radialSegments,
    false,
  );
  const uv = geometry.getAttribute('uv');
  const vertexCount = geometry.getAttribute('position').count;
  const colorData = new Float32Array(vertexCount * 3);
  const alongData = new Float32Array(vertexCount);
  const forest = new THREE.Color(FOREST);
  const sage = new THREE.Color(SAGE);
  const color = new THREE.Color();

  for (let index = 0; index < vertexCount; index++) {
    const along = uv.getX(index);
    color.copy(forest).lerp(sage, Math.min(1, along / 0.82));
    colorData[index * 3] = color.r;
    colorData[index * 3 + 1] = color.g;
    colorData[index * 3 + 2] = color.b;
    alongData[index] = along;
  }

  geometry.setAttribute('color', new THREE.BufferAttribute(colorData, 3));

  const positions = geometry.getAttribute('position');
  const normals = geometry.getAttribute('normal');

  return {
    curve,
    geometry,
    accentGeometry: geometry.clone(),
    along: alongData,
    basePositions: new Float32Array(positions.array),
    baseNormals: new Float32Array(normals.array),
  };
}

function svgPoint(point: THREE.Vector3, layout: ThreadLayout) {
  return {
    x: point.x * PIXELS_PER_WORLD_UNIT + layout.width * 0.5,
    y: layout.height * 0.5 - point.y * PIXELS_PER_WORLD_UNIT,
  };
}

function createPathData(curve: THREE.CatmullRomCurve3, layout: ThreadLayout) {
  return curve
    .getPoints(layout.tubularSegments)
    .map((point, index) => {
      const { x, y } = svgPoint(point, layout);
      return `${index === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(' ');
}

export default function ThreadCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.OrthographicCamera | null>(null);
  const tubeRef = useRef<THREE.Mesh | null>(null);
  const accentRef = useRef<THREE.Mesh | null>(null);
  const capRef = useRef<THREE.Mesh | null>(null);
  const layoutRef = useRef<ThreadLayout | null>(null);
  const geometryRef = useRef<ThreadGeometry | null>(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const [layout, setLayout] = useState<ThreadLayout | null>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const tube = useMemo(() => (layout ? createTube(layout) : null), [layout]);
  const radius = layout?.radius ?? null;
  const capGeometry = useMemo(
    () => radius === null ? null : new THREE.SphereGeometry(radius * 1.04, 32, 24),
    [radius],
  );

  const pathData = useMemo(
    () => (layout && tube ? createPathData(tube.curve, layout) : ''),
    [layout, tube],
  );
  const useSvg = prefersReducedMotion === true || webglUnavailable;
  const anchorsReady = layout !== null;

  useEffect(() => {
    layoutRef.current = layout;
  }, [layout]);

  useEffect(() => {
    geometryRef.current = tube;
  }, [tube]);

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event: MediaQueryListEvent) => setPrefersReducedMotion(event.matches);

    mediaQuery.addEventListener('change', onChange);
    return () => mediaQuery.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    let disposed = false;
    let debounceTimer = 0;
    const observed = new Set<Element>();
    let resizeObserver: ResizeObserver | null = null;

    const updateLayout = () => {
      if (disposed) return;
      const anchors = getThreadAnchors();
      if (!anchors) {
        setLayout((previous) => (previous === null ? previous : null));
        return;
      }

      const next = measureLayout(anchors);
      setLayout((previous) =>
        previous?.signature === next.signature ? previous : next,
      );
    };

    const scheduleLayout = () => {
      window.clearTimeout(debounceTimer);
      debounceTimer = window.setTimeout(updateLayout, 100);
    };

    const updateObservedElements = () => {
      if (!resizeObserver) return;
      const next = new Set<Element>([document.body]);
      const anchors = getThreadAnchors();
      if (anchors) {
        next.add(anchors.hero);
        next.add(anchors.title);
        next.add(anchors.roles);
        next.add(anchors.roleChoices);
        next.add(anchors.receipt);
        next.add(anchors.receiptCard);
        next.add(anchors.story);
        next.add(anchors.storyTitle);
        next.add(anchors.liveReceipt);
        next.add(anchors.endLink);
        next.add(anchors.questions);
        next.add(anchors.footer);
        anchors.roleButtons.forEach((element) => next.add(element));
        anchors.storyCards.forEach((element) => next.add(element));
      }

      for (const element of observed) {
        if (!next.has(element)) resizeObserver.unobserve(element);
      }
      for (const element of next) {
        if (!observed.has(element)) resizeObserver.observe(element);
      }
      observed.clear();
      next.forEach((element) => observed.add(element));
    };

    const onMutation = (records: MutationRecord[]) => {
      if (records.some((record) => !containerRef.current?.contains(record.target))) {
        updateObservedElements();
        scheduleLayout();
      }
    };

    resizeObserver = typeof ResizeObserver === 'undefined'
      ? null
      : new ResizeObserver(scheduleLayout);
    const mutationObserver = new MutationObserver(onMutation);
    mutationObserver.observe(document.body, { childList: true, subtree: true });

    window.addEventListener('resize', scheduleLayout);
    window.addEventListener('load', scheduleLayout);
    updateObservedElements();
    updateLayout();
    void document.fonts?.ready.then(scheduleLayout);

    return () => {
      disposed = true;
      window.clearTimeout(debounceTimer);
      resizeObserver?.disconnect();
      mutationObserver.disconnect();
      window.removeEventListener('resize', scheduleLayout);
      window.removeEventListener('load', scheduleLayout);
    };
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    const canvasHost = canvasHostRef.current;
    if (
      !container ||
      !canvasHost ||
      !anchorsReady ||
      prefersReducedMotion !== false ||
      webglUnavailable
    ) {
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'low-power',
      });
    } catch {
      const fallbackTimer = window.setTimeout(() => setWebglUnavailable(true), 0);
      return () => window.clearTimeout(fallbackTimer);
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.setAttribute('aria-hidden', 'true');
    renderer.domElement.setAttribute('tabindex', '-1');
    renderer.domElement.style.position = 'absolute';
    renderer.domElement.style.inset = '0';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.pointerEvents = 'none';
    canvasHost.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const layoutNow = layoutRef.current;
    const camera = new THREE.OrthographicCamera(
      -(layoutNow?.width ?? window.innerWidth) / (2 * PIXELS_PER_WORLD_UNIT),
      (layoutNow?.width ?? window.innerWidth) / (2 * PIXELS_PER_WORLD_UNIT),
      (layoutNow?.height ?? window.innerHeight) / (2 * PIXELS_PER_WORLD_UNIT),
      -(layoutNow?.height ?? window.innerHeight) / (2 * PIXELS_PER_WORLD_UNIT),
      0.1,
      80,
    );
    camera.position.z = 30;

    scene.add(new THREE.AmbientLight(0xfff8ec, 1.35));
    const keyLight = new THREE.DirectionalLight(0xfff4df, 2.4);
    keyLight.position.set(-5, 8, 12);
    scene.add(keyLight);

    const tubeMaterial = new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.25,
      metalness: 0.04,
      clearcoat: 1,
      clearcoatRoughness: 0.18,
    });
    const tubeMesh = new THREE.Mesh(new THREE.BufferGeometry(), tubeMaterial);
    tubeMesh.frustumCulled = false;
    scene.add(tubeMesh);
    const accentMaterial = new THREE.MeshPhysicalMaterial({
      color: CORAL,
      roughness: 0.2,
      metalness: 0.04,
      clearcoat: 1,
      clearcoatRoughness: 0.16,
    });
    const accent = new THREE.Mesh(new THREE.BufferGeometry(), accentMaterial);
    accent.frustumCulled = false;
    scene.add(accent);
    const capMaterial = new THREE.MeshPhysicalMaterial({
      color: CORAL,
      roughness: 0.2,
      metalness: 0.04,
      clearcoat: 1,
      clearcoatRoughness: 0.16,
    });
    const cap = new THREE.Mesh(new THREE.BufferGeometry(), capMaterial);
    cap.frustumCulled = false;
    scene.add(cap);

    rendererRef.current = renderer;
    sceneRef.current = scene;
    cameraRef.current = camera;
    tubeRef.current = tubeMesh;
    accentRef.current = accent;
    capRef.current = cap;

    const renderWidth = layoutNow?.width ?? window.innerWidth;
    const renderHeight = layoutNow?.height ?? window.innerHeight;
    renderer.setSize(renderWidth, renderHeight, false);

    let frameId = 0;
    let smoothProgress = 0;
    const startedAt = performance.now();
    const onPointerMove = (event: PointerEvent) => {
      pointerRef.current.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointerRef.current.y = -(event.clientY / window.innerHeight) * 2 + 1;
    };

    const renderFrame = (now: number) => {
      frameId = 0;
      if (document.hidden) return;

      const currentLayout = layoutRef.current;
      const currentGeometry = geometryRef.current;
      if (!currentLayout || !currentGeometry) {
        frameId = window.requestAnimationFrame(renderFrame);
        return;
      }

      const maxScroll = Math.max(1, currentLayout.documentHeight - currentLayout.height);
      const targetProgress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      smoothProgress += (targetProgress - smoothProgress) * LERP_SPEED;
      if (Math.abs(targetProgress - smoothProgress) < 0.001) {
        smoothProgress = targetProgress;
      }

      const geometry = currentGeometry.geometry;
      const accentGeometry = currentGeometry.accentGeometry;
      const radialSegments = currentLayout.radialSegments;
      const visibleSegments = Math.floor(smoothProgress * currentLayout.tubularSegments);
      const indicesPerSegment = radialSegments * 6;
      const accentSegmentCount = Math.max(1, Math.ceil(currentLayout.tubularSegments * 0.012));
      const accentStart = Math.max(0, visibleSegments - accentSegmentCount);
      geometry.setDrawRange(0, accentStart * indicesPerSegment);
      accentGeometry.setDrawRange(
        accentStart * indicesPerSegment,
        (visibleSegments - accentStart) * indicesPerSegment,
      );

      const position = geometry.getAttribute('position');
      const accentPosition = accentGeometry.getAttribute('position');
      const elapsed = (now - startedAt) / 1000;
      for (let index = 0; index < currentGeometry.along.length; index++) {
        const offset = Math.sin(currentGeometry.along[index] * 18 + elapsed * WOBBLE_SPEED) * WOBBLE_AMOUNT;
        const coordinate = index * 3;
        const x = currentGeometry.basePositions[coordinate] + currentGeometry.baseNormals[coordinate] * offset;
        const y = currentGeometry.basePositions[coordinate + 1] + currentGeometry.baseNormals[coordinate + 1] * offset;
        const z = currentGeometry.basePositions[coordinate + 2] + currentGeometry.baseNormals[coordinate + 2] * offset;
        position.setXYZ(index, x, y, z);
        accentPosition.setXYZ(index, x, y, z);
      }
      position.needsUpdate = true;
      accentPosition.needsUpdate = true;

      const point = currentGeometry.curve.getPointAt(smoothProgress);
      cap.visible = smoothProgress > 0.001;
      cap.position.copy(point);
      const pointer = pointerRef.current;
      const cameraX = pointer.x * 0.2;
      const cameraY = -window.scrollY / PIXELS_PER_WORLD_UNIT + pointer.y * 0.2;
      camera.position.set(cameraX, cameraY, 30);
      camera.lookAt(cameraX, cameraY, 0);
      renderer.render(scene, camera);
      frameId = window.requestAnimationFrame(renderFrame);
    };

    const startRenderLoop = () => {
      if (!frameId && !document.hidden) {
        frameId = window.requestAnimationFrame(renderFrame);
      }
    };
    const onVisibilityChange = () => {
      if (document.hidden) {
        window.cancelAnimationFrame(frameId);
        frameId = 0;
      } else {
        startRenderLoop();
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    startRenderLoop();

    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      renderer.dispose();
      renderer.domElement.remove();
      tubeMesh.geometry.dispose();
      tubeMaterial.dispose();
      accent.geometry.dispose();
      accentMaterial.dispose();
      cap.geometry.dispose();
      capMaterial.dispose();
      rendererRef.current = null;
      sceneRef.current = null;
      cameraRef.current = null;
      tubeRef.current = null;
      accentRef.current = null;
      capRef.current = null;
    };
  }, [anchorsReady, prefersReducedMotion, webglUnavailable]);

  useEffect(() => {
    const mesh = tubeRef.current;
    if (!mesh || !tube) return;

    const previousGeometry = mesh.geometry;
    mesh.geometry = tube.geometry;
    return () => {
      if (mesh.geometry === tube.geometry) {
        mesh.geometry = new THREE.BufferGeometry();
      }
      tube.geometry.dispose();
      previousGeometry.dispose();
    };
  }, [tube]);

  useEffect(() => {
    const mesh = accentRef.current;
    if (!mesh || !tube) return;

    const previousGeometry = mesh.geometry;
    mesh.geometry = tube.accentGeometry;
    return () => {
      if (mesh.geometry === tube.accentGeometry) {
        mesh.geometry = new THREE.BufferGeometry();
      }
      tube.accentGeometry.dispose();
      previousGeometry.dispose();
    };
  }, [tube]);

  useEffect(() => {
    const mesh = capRef.current;
    if (!mesh || !capGeometry) return;

    const previousGeometry = mesh.geometry;
    mesh.geometry = capGeometry;
    return () => {
      if (mesh.geometry === capGeometry) {
        mesh.geometry = new THREE.BufferGeometry();
      }
      capGeometry.dispose();
      previousGeometry.dispose();
    };
  }, [capGeometry]);

  const layoutWidth = layout?.width;
  const layoutHeight = layout?.height;
  useEffect(() => {
    const renderer = rendererRef.current;
    const camera = cameraRef.current;
    if (layoutWidth === undefined || layoutHeight === undefined || !renderer || !camera) return;

    const halfWidth = layoutWidth / (2 * PIXELS_PER_WORLD_UNIT);
    const halfHeight = layoutHeight / (2 * PIXELS_PER_WORLD_UNIT);
    camera.left = -halfWidth;
    camera.right = halfWidth;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(layoutWidth, layoutHeight, false);
  }, [layoutWidth, layoutHeight]);

  const containerStyle = {
    position: useSvg ? 'absolute' as const : 'fixed' as const,
    top: 0,
    left: 0,
    width: '100%',
    height: useSvg ? `${layout?.documentHeight ?? 0}px` : '100vh',
    display: anchorsReady ? 'block' : 'none',
    zIndex: 0,
    overflow: 'visible',
  };

  const firstPoint = tube && layout ? svgPoint(tube.curve.getPointAt(0), layout) : null;
  const lastPoint = tube && layout ? svgPoint(tube.curve.getPointAt(1), layout) : null;

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none"
      style={containerStyle}
    >
      {useSvg && layout && pathData && firstPoint && lastPoint ? (
        <svg
          aria-hidden="true"
          focusable="false"
          width={layout.width}
          height={layout.documentHeight}
          viewBox={`0 0 ${layout.width} ${layout.documentHeight}`}
          style={{ position: 'absolute', inset: '0 auto auto 0', pointerEvents: 'none' }}
        >
          <defs>
            <linearGradient
              id="rhea-thread-gradient"
              gradientUnits="userSpaceOnUse"
              x1={firstPoint.x}
              y1={firstPoint.y}
              x2={lastPoint.x}
              y2={lastPoint.y}
            >
              <stop offset="0%" stopColor={FOREST} />
              <stop offset="82%" stopColor={SAGE} />
              <stop offset="93%" stopColor={CORAL} />
              <stop offset="97%" stopColor={CORAL} />
              <stop offset="100%" stopColor={SAGE} />
            </linearGradient>
          </defs>
          <path
            d={pathData}
            fill="none"
            stroke="url(#rhea-thread-gradient)"
            strokeWidth={layout.radius * PIXELS_PER_WORLD_UNIT * 2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle
            cx={lastPoint.x}
            cy={lastPoint.y}
            r={layout.radius * PIXELS_PER_WORLD_UNIT}
            fill={CORAL}
          />
        </svg>
      ) : null}
      <div ref={canvasHostRef} className="absolute inset-0 pointer-events-none" />
    </div>
  );
}
