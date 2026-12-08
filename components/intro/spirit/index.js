// Adapted from The Spirit by Edan Kwan, MIT
import * as THREE from 'three';
import { SPIRIT, getParticleQuality } from './settings.js';
import { SpiritLights } from './lights.js';
import { SpiritParticles } from './particles.js';
import { EffectComposer } from './postprocessing/effectComposer.js';
import { MotionBlur } from './postprocessing/motionBlur.js';
import { Smoke } from './smoke.js';
import { Simulator } from './simulator.js';

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function releaseRenderer(renderer) {
  if (!renderer) return;
  renderer.dispose();
  renderer.forceContextLoss();
}

function createRenderer(canvas, alpha = false, pixelRatioCap = 1.5) {
  const context = canvas.getContext('webgl2', {
    alpha,
    antialias: false,
    powerPreference: 'high-performance',
  });
  if (!context) throw new Error('WebGL 2 is unavailable.');

  const renderer = new THREE.WebGLRenderer({
    canvas,
    context,
    alpha,
    antialias: false,
    powerPreference: 'high-performance',
    premultipliedAlpha: false,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, pixelRatioCap));
  const { width, height } = getCanvasSize(canvas);
  renderer.setSize(width, height, false);
  renderer.setClearColor(SPIRIT.clearColor, alpha ? 0 : 1);
  return renderer;
}

function getCanvasSize(canvas) {
  const bounds = canvas.getBoundingClientRect();
  return {
    width: Math.max(1, Math.round(bounds.width || window.innerWidth)),
    height: Math.max(1, Math.round(bounds.height || window.innerHeight)),
  };
}

export function createSpirit(container) {
  const smokeCanvas = container.querySelector('.intro-smoke');
  const spiritCanvas = container.querySelector('.intro-spirit');
  if (!(smokeCanvas instanceof HTMLCanvasElement) || !(spiritCanvas instanceof HTMLCanvasElement)) {
    throw new Error('Spirit canvas elements are missing.');
  }

  let smokeRenderer = null;
  let spiritRenderer = null;
  let smoke = null;
  let camera = null;
  let scene = null;
  let simulator = null;
  let particles = null;
  let lights = null;
  let composer = null;
  let motionBlur = null;
  let quality = null;
  let rafId = 0;
  let expandRafId = 0;
  let running = false;
  let listenersAttached = false;
  let disposed = false;
  let elapsed = 0;
  let lastFrameTime = 0;
  let frameCount = 0;
  let frameTimeTotal = 0;
  let downgraded = false;
  let shaderFailed = false;
  let burst = 0;
  let pointerX = window.innerWidth / 2;
  let pointerY = window.innerHeight / 2;
  let lastPointerTime = performance.now();
  const pointerNdc = new THREE.Vector2();
  const raycaster = new THREE.Raycaster();
  const pointerPosition = new THREE.Vector3();
  const targetPosition = new THREE.Vector3();
  const burstOrigin = new THREE.Vector3();
  const planeNormal = new THREE.Vector3();
  const planeOrigin = new THREE.Vector3();
  const pointerPlane = new THREE.Plane();
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const isTouch = window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
  let spiritPixelRatioCap = isTouch ? 1 : 1.5;
  const state = {
    mode: 'css-smoke',
    fallbackReason: '',
    prefersReducedMotion: reducedMotionQuery.matches,
  };

  function recordFallback(reason) {
    state.mode = smokeRenderer ? 'smoke-only' : 'css-smoke';
    state.fallbackReason = reason;
    container.dataset.spiritMode = state.mode;
    container.dataset.spiritFallbackReason = reason;
    spiritCanvas.style.display = 'none';
  }

  function releaseParticles() {
    if (particles) {
      particles.dispose(scene);
      particles = null;
    }
    if (simulator) {
      simulator.dispose();
      simulator = null;
    }
  }

  function buildParticles(nextQuality) {
    quality = nextQuality;
    camera.updateMatrixWorld(true);
    releaseParticles();
    lights.setShadowMapSize(quality.shadowMapSize);
    simulator = new Simulator(spiritRenderer, camera, quality);
    particles = new SpiritParticles(spiritRenderer, camera, simulator, quality);
    scene.add(particles.mesh);
    motionBlur.setQualityScale(quality.motionScale);
    composer.setQualityScale(quality.motionScale);
  }

  function resize() {
    const devicePixelRatio = window.devicePixelRatio || 1;
    if (smokeRenderer) {
      const { width, height } = getCanvasSize(smokeCanvas);
      smokeRenderer.setPixelRatio(Math.min(devicePixelRatio, 0.75));
      smokeRenderer.setSize(width, height, false);
      if (smoke) {
        const size = smokeRenderer.getDrawingBufferSize(new THREE.Vector2());
        smoke.setSize(size.x, size.y);
      }
    }
    if (spiritRenderer) {
      const { width, height } = getCanvasSize(spiritCanvas);
      spiritRenderer.setPixelRatio(Math.min(devicePixelRatio, spiritPixelRatioCap));
      spiritRenderer.setSize(width, height, false);
    }

    if (spiritRenderer && camera && composer && particles) {
      const { width, height } = getCanvasSize(spiritCanvas);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      const size = spiritRenderer.getDrawingBufferSize(new THREE.Vector2());
      particles.setResolution(spiritRenderer);
      composer.setSize(size.x, size.y);
    }
    updatePointer(pointerX, pointerY);
    renderStaticSmoke();
  }

  function updatePointer(clientX, clientY) {
    pointerX = clamp(clientX, 0, window.innerWidth);
    pointerY = clamp(clientY, 0, window.innerHeight);
    lastPointerTime = performance.now();
    if (smoke) {
      smoke.setCursor(pointerX / window.innerWidth, 1 - pointerY / window.innerHeight);
    }

    if (!camera || !spiritRenderer) return;
    pointerNdc.set(
      (pointerX / window.innerWidth) * 2 - 1,
      1 - (pointerY / window.innerHeight) * 2,
    );
    raycaster.setFromCamera(pointerNdc, camera);
    camera.getWorldDirection(planeNormal);
    pointerPlane.setFromNormalAndCoplanarPoint(planeNormal, planeOrigin);
    raycaster.ray.intersectPlane(pointerPlane, pointerPosition);
  }

  function renderStaticSmoke() {
    if (smokeRenderer && smoke) smoke.render();
  }

  function handleMotionPreference(event) {
    state.prefersReducedMotion = event.matches;
    if (event.matches) {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
      releaseParticles();
      composer?.dispose();
      composer = null;
      lights?.dispose(scene);
      lights = null;
      releaseRenderer(spiritRenderer);
      spiritRenderer = null;
      spiritCanvas.style.display = 'none';
      state.mode = smokeRenderer ? 'smoke-only' : 'css-smoke';
      state.fallbackReason = 'reduced-motion';
      container.dataset.spiritMode = state.mode;
      renderStaticSmoke();
      return;
    }
    if (running) {
      initializeParticles();
      lastFrameTime = 0;
      if (!document.hidden) rafId = requestAnimationFrame(renderFrame);
    }
  }

  function initializeParticles() {
    if (!smokeRenderer || spiritRenderer || state.prefersReducedMotion || disposed) return;

    try {
      spiritRenderer = createRenderer(spiritCanvas, true, spiritPixelRatioCap);
      if (
        !spiritRenderer.capabilities.isWebGL2 ||
        !spiritRenderer.extensions.has('EXT_color_buffer_float')
      ) {
        releaseRenderer(spiritRenderer);
        spiritRenderer = null;
        recordFallback('float-render-targets-unavailable');
        return;
      }

      shaderFailed = false;
      spiritRenderer.debug.checkShaderErrors = true;
      spiritRenderer.debug.onShaderError = () => {
        shaderFailed = true;
      };
      spiritRenderer.shadowMap.enabled = true;
      spiritRenderer.shadowMap.type = THREE.PCFShadowMap;
      scene = new THREE.Scene();
      scene.background = null;
      scene.fog = new THREE.FogExp2(SPIRIT.fogColor, SPIRIT.fogDensity);

      const { width, height } = getCanvasSize(spiritCanvas);
      camera = new THREE.PerspectiveCamera(
        SPIRIT.camera.fov,
        width / height,
        SPIRIT.camera.near,
        SPIRIT.camera.far,
      );
      camera.position.fromArray(SPIRIT.camera.position);
      camera.lookAt(...SPIRIT.camera.target);
      camera.updateMatrixWorld(true);
      updatePointer(pointerX, pointerY);

      const size = spiritRenderer.getDrawingBufferSize(new THREE.Vector2());
      composer = new EffectComposer(spiritRenderer);
      composer.setSize(size.x, size.y);
      motionBlur = new MotionBlur(SPIRIT.motionBlur.scale);
      lights = new SpiritLights(scene, [2048, 1024]);
      quality = getParticleQuality(isTouch);
      simulator = new Simulator(spiritRenderer, camera, quality);
      particles = new SpiritParticles(spiritRenderer, camera, simulator, quality);
      scene.add(particles.mesh);
      targetPosition.copy(pointerPosition);
      state.mode = 'full';
      state.fallbackReason = '';
      container.dataset.spiritMode = state.mode;
      delete container.dataset.spiritFallbackReason;
      spiritCanvas.style.display = 'block';
    } catch (error) {
      releaseParticles();
      composer?.dispose();
      composer = null;
      lights?.dispose(scene);
      lights = null;
      releaseRenderer(spiritRenderer);
      spiritRenderer = null;
      recordFallback(
        error instanceof Error ? error.message : 'spirit-initialization-failed',
      );
    }
  }

  function lowerQuality() {
    if (downgraded || !spiritRenderer || !camera) return;
    downgraded = true;
    spiritPixelRatioCap = 1;
    resize();
    buildParticles(getParticleQuality(isTouch, true));
  }

  function renderFrame(now) {
    if (!running || disposed || document.hidden) return;
    const delta = lastFrameTime ? Math.min((now - lastFrameTime) / 1000, 0.05) : 1 / 60;
    lastFrameTime = now;
    elapsed += delta;
    const deltaRatio = Math.min(delta * 60, 2);

    try {
      if (smoke && smokeRenderer) {
        if (!state.prefersReducedMotion) smoke.setTime(elapsed);
        smoke.render();
      }

      if (spiritRenderer && scene && camera && simulator && particles && lights && composer && motionBlur) {
        const idleSeconds = (performance.now() - lastPointerTime) / 1000;
        const smoothing = 1 - Math.exp(-delta * 8);
        if (idleSeconds > 2.5) {
          const driftTime = elapsed * 0.2;
          targetPosition.lerp(
            pointerPosition.set(
              Math.cos(driftTime) * 200,
              Math.cos(4 * driftTime) * 60,
              Math.sin(2 * driftTime) * 200,
            ),
            1 - Math.pow(0.8, deltaRatio),
          );
        } else {
          targetPosition.lerp(pointerPosition, smoothing);
        }

        const initAnimation = clamp(elapsed / 1.4, 0, 1);
        simulator.update(
          deltaRatio,
          elapsed,
          initAnimation,
          targetPosition,
          burst,
          burstOrigin,
        );
        particles.update(simulator, burst);
        lights.update(delta, particles);
        motionBlur.update(particles, burst, delta);
        composer.render(scene, camera, burst);
        if (shaderFailed) throw new Error('Spirit shader compilation failed.');
      }

      if (frameCount < 30) {
        frameCount += 1;
        frameTimeTotal += delta * 1000;
        if (frameCount === 30 && frameTimeTotal / frameCount > 24) lowerQuality();
      }
    } catch (error) {
      running = false;
      recordFallback(
        error instanceof Error ? error.message : 'spirit-render-failed',
      );
      releaseParticles();
      composer?.dispose();
      composer = null;
      lights?.dispose(scene);
      lights = null;
      releaseRenderer(spiritRenderer);
      spiritRenderer = null;
      renderStaticSmoke();
      return;
    }

    if (!state.prefersReducedMotion) rafId = requestAnimationFrame(renderFrame);
  }

  function onVisibilityChange() {
    if (document.hidden) {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
      lastFrameTime = 0;
    } else if (running && !state.prefersReducedMotion) {
      lastFrameTime = 0;
      rafId = requestAnimationFrame(renderFrame);
    }
  }

  function onPointerMove(event) {
    updatePointer(event.clientX, event.clientY);
  }

  function onTouchMove(event) {
    const touch = event.touches[0];
    if (touch) updatePointer(touch.clientX, touch.clientY);
  }

  function attachListeners() {
    if (listenersAttached) return;
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    reducedMotionQuery.addEventListener('change', handleMotionPreference);
    listenersAttached = true;
  }

  function start() {
    if (disposed || running) return;
    attachListeners();
    if (!smokeRenderer) {
      try {
        smokeRenderer = createRenderer(smokeCanvas, true, 0.75);
        smoke = new Smoke(smokeRenderer);
        const size = smokeRenderer.getDrawingBufferSize(new THREE.Vector2());
        smoke.setSize(size.x, size.y);
        smoke.setCursor(0.5, 0.5);
        container.dataset.spiritMode = 'smoke-only';
      } catch {
        releaseRenderer(smokeRenderer);
        smokeRenderer = null;
        state.mode = 'css-smoke';
        container.dataset.spiritMode = state.mode;
        container.dataset.spiritFallbackReason = 'webgl-unavailable';
      }
    }

    if (!state.prefersReducedMotion) initializeParticles();
    else {
      state.mode = smokeRenderer ? 'smoke-only' : 'css-smoke';
      container.dataset.spiritMode = state.mode;
    }

    running = true;
    lastFrameTime = 0;
    renderStaticSmoke();
    if (!state.prefersReducedMotion && !document.hidden) {
      rafId = requestAnimationFrame(renderFrame);
    }
  }

  function stop() {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    if (expandRafId) cancelAnimationFrame(expandRafId);
    rafId = 0;
    expandRafId = 0;
    lastFrameTime = 0;
  }

  function setBurst(value) {
    burst = clamp(value, 0, 1);
  }

  function setOrigin(clientX, clientY) {
    updatePointer(clientX, clientY);
    burstOrigin.copy(pointerPosition);
    targetPosition.copy(pointerPosition);
  }

  function setCanvasOpacity(value) {
    spiritCanvas.style.opacity = String(clamp(value, 0, 1));
  }

  function expand(durationMs, onComplete) {
    setOrigin(pointerX, pointerY);
    const startedAt = performance.now();
    const step = (now) => {
      if (disposed) return;
      const progress = clamp((now - startedAt) / durationMs, 0, 1);
      setBurst(progress);
      if (progress < 1) expandRafId = requestAnimationFrame(step);
      else onComplete?.();
    };
    expandRafId = requestAnimationFrame(step);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    stop();
    if (listenersAttached) {
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('touchmove', onTouchMove);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      reducedMotionQuery.removeEventListener('change', handleMotionPreference);
    }
    releaseParticles();
    composer?.dispose();
    smoke?.dispose();
    lights?.dispose(scene);
    if (spiritRenderer) {
      spiritRenderer.setRenderTarget(null);
      spiritRenderer.clear(true, true, true);
    }
    releaseRenderer(spiritRenderer);
    releaseRenderer(smokeRenderer);
    scene?.clear();
    spiritCanvas.style.display = 'none';
  }

  return {
    start,
    stop,
    expand,
    setBurst,
    setOrigin,
    setCanvasOpacity,
    dispose,
    get mode() {
      return state.mode;
    },
  };
}
