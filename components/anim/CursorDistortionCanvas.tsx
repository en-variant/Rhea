'use client';

import { toCanvas } from 'html-to-image';
import type { RefObject } from 'react';
import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';

interface CursorDistortionCanvasProps {
  targetRef: RefObject<HTMLElement | null>;
  onReady: (ready: boolean) => void;
}

interface Program {
  handle: WebGLProgram;
  uniforms: Record<string, WebGLUniformLocation | null>;
}

interface RenderTarget {
  texture: WebGLTexture;
  framebuffer: WebGLFramebuffer;
  width: number;
  height: number;
}

const VERTEX_SHADER = `#version 300 es
precision highp float;
out vec2 vUv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const PAINT_SHADER = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D previousMap;
uniform sampler2D lowMap;
uniform vec2 pointer;
uniform vec2 velocity;
uniform float aspect;
uniform float radius;
uniform float decay;
void main() {
  vec2 field = mix(texture(previousMap, vUv).xy, texture(lowMap, vUv).xy, 0.4) * decay;
  float distanceToPointer = length((vUv - pointer) * vec2(aspect, 1.0));
  field += velocity * (1.0 - smoothstep(0.0, radius, distanceToPointer));
  outColor = vec4(clamp(field, -1.0, 1.0), 0.0, 1.0);
}`;

const BLUR_SHADER = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D sourceMap;
uniform vec2 texel;
void main() {
  vec4 sum = vec4(0.0);
  for (int x = -2; x <= 2; x++) {
    for (int y = -2; y <= 2; y++) {
      sum += texture(sourceMap, vUv + vec2(float(x), float(y)) * texel * 1.5);
    }
  }
  outColor = sum / 25.0;
}`;

const DISTORT_SHADER = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D scene;
uniform sampler2D iridescence;
uniform sampler2D motionMap;
uniform float scrollOffset;
uniform float viewportRatio;
void main() {
  vec2 motion = texture(motionMap, vUv).xy;
  float magnitude = length(motion);
  float noise = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  vec3 refracted = vec3(0.0);
  vec3 colorShift = vec3(0.0);
  vec2 drift = -motion * 0.05;
  float aberration = 0.4;
  float sceneY = 1.0 - scrollOffset;
  for (int tap = 0; tap < 5; tap++) {
    float stepAmount = (float(tap) + noise) / 5.0 - 0.5;
    vec2 spread = motion * 0.14 * stepAmount;
    vec2 redUv = vUv + drift + spread * (1.0 - aberration);
    vec2 greenUv = vUv + drift + spread;
    vec2 blueUv = vUv + drift + spread * (1.0 + aberration);
    vec2 redScene = vec2(redUv.x, sceneY - (1.0 - redUv.y) * viewportRatio);
    vec2 greenScene = vec2(greenUv.x, sceneY - (1.0 - greenUv.y) * viewportRatio);
    vec2 blueScene = vec2(blueUv.x, sceneY - (1.0 - blueUv.y) * viewportRatio);
    refracted += vec3(
      texture(scene, clamp(redScene, 0.001, 0.999)).r,
      texture(scene, clamp(greenScene, 0.001, 0.999)).g,
      texture(scene, clamp(blueScene, 0.001, 0.999)).b
    );
    vec2 sheen = motion * 0.5;
    colorShift += vec3(
      texture(iridescence, clamp(redUv + sheen, 0.001, 0.999)).r,
      texture(iridescence, clamp(greenUv + sheen, 0.001, 0.999)).g,
      texture(iridescence, clamp(blueUv + sheen, 0.001, 0.999)).b
    );
  }
  refracted /= 5.0;
  colorShift /= 5.0;
  float mask = smoothstep(0.008, 0.16, magnitude);
  vec3 color = mix(refracted, refracted * colorShift, mask * 0.42);
  outColor = vec4(color, mask * 0.92);
}`;

function createProgram(gl: WebGL2RenderingContext, fragmentSource: string): Program {
  const vertex = gl.createShader(gl.VERTEX_SHADER);
  const fragment = gl.createShader(gl.FRAGMENT_SHADER);
  if (!vertex || !fragment) throw new Error('Unable to create cursor distortion shaders.');

  gl.shaderSource(vertex, VERTEX_SHADER);
  gl.compileShader(vertex);
  if (!gl.getShaderParameter(vertex, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(vertex) || 'Cursor distortion vertex shader failed to compile.');
  }

  gl.shaderSource(fragment, fragmentSource);
  gl.compileShader(fragment);
  if (!gl.getShaderParameter(fragment, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(fragment) || 'Cursor distortion fragment shader failed to compile.');
  }

  const handle = gl.createProgram();
  if (!handle) throw new Error('Unable to create the cursor distortion program.');
  gl.attachShader(handle, vertex);
  gl.attachShader(handle, fragment);
  gl.linkProgram(handle);
  if (!gl.getProgramParameter(handle, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(handle) || 'Cursor distortion program failed to link.');
  }

  const uniforms: Program['uniforms'] = {};
  const count = gl.getProgramParameter(handle, gl.ACTIVE_UNIFORMS) as number;
  for (let index = 0; index < count; index++) {
    const name = gl.getActiveUniform(handle, index)?.name;
    if (name) uniforms[name] = gl.getUniformLocation(handle, name);
  }

  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  return { handle, uniforms };
}

function createRenderTarget(gl: WebGL2RenderingContext, width: number, height: number): RenderTarget {
  const texture = gl.createTexture();
  const framebuffer = gl.createFramebuffer();
  if (!texture || !framebuffer) throw new Error('Unable to allocate cursor motion-map buffers.');

  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, width, height, 0, gl.RGBA, gl.HALF_FLOAT, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
    gl.deleteFramebuffer(framebuffer);
    gl.deleteTexture(texture);
    throw new Error('Cursor motion-map framebuffer is incomplete.');
  }

  return { texture, framebuffer, width, height };
}

export function CursorDistortionCanvas({ targetRef, onReady }: CursorDistortionCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    const target = targetRef.current;
    if (!canvas || !target || prefersReducedMotion) {
      onReady(false);
      return;
    }

    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      onReady(false);
      return;
    }

    if (typeof window.WebGL2RenderingContext === 'undefined') {
      onReady(false);
      return;
    }

    const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: false });
    if (!gl || !gl.getExtension('EXT_color_buffer_float') || !gl.getExtension('OES_texture_float_linear')) {
      onReady(false);
      return;
    }

    let paintProgram: Program;
    let blurProgram: Program;
    let distortProgram: Program;
    let motionA: RenderTarget | null = null;
    let motionB: RenderTarget | null = null;
    let lowMap: RenderTarget | null = null;
    let sceneTexture: WebGLTexture | null = null;
    let iridescenceTexture: WebGLTexture | null = null;
    let sceneHeight = 1;
    let pointerX = 0.5;
    let pointerY = 0.5;
    let previousPointer: { x: number; y: number } | null = null;
    let velocityX = 0;
    let velocityY = 0;
    let frameId = 0;
    let captureTimer: number | null = null;
    let scrollEndTimer: number | null = null;
    let captureInProgress = false;
    let captureQueued = false;
    let isScrolling = false;
    let ready = false;
    let disposed = false;
    let captureErrorLogged = false;

    const deleteTarget = (targetBuffer: RenderTarget | null) => {
      if (!targetBuffer) return;
      gl.deleteFramebuffer(targetBuffer.framebuffer);
      gl.deleteTexture(targetBuffer.texture);
    };

    const setupBuffers = () => {
      const ratio = Math.min(
        window.devicePixelRatio || 1,
        1,
        1024 / window.innerWidth,
        768 / window.innerHeight,
      );
      canvas.width = Math.round(window.innerWidth * ratio);
      canvas.height = Math.round(window.innerHeight * ratio);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;

      deleteTarget(motionA);
      deleteTarget(motionB);
      deleteTarget(lowMap);
      motionA = createRenderTarget(gl, Math.ceil(canvas.width / 4), Math.ceil(canvas.height / 4));
      motionB = createRenderTarget(gl, Math.ceil(canvas.width / 4), Math.ceil(canvas.height / 4));
      lowMap = createRenderTarget(gl, Math.ceil(canvas.width / 8), Math.ceil(canvas.height / 8));
    };

    const createIridescence = () => {
      const image = document.createElement('canvas');
      image.width = 512;
      image.height = 512;
      const context = image.getContext('2d');
      if (!context) throw new Error('Unable to create the cursor iridescence texture.');

      context.fillStyle = '#F7F1E3';
      context.fillRect(0, 0, 512, 512);
      const blooms = [
        [0.2, 0.28, '31,77,58'],
        [0.72, 0.3, '217,164,65'],
        [0.45, 0.68, '255,111,89'],
        [0.84, 0.78, '118,167,122'],
        [0.15, 0.82, '239,230,208'],
      ];
      for (const [x, y, color] of blooms) {
        const centerX = Number(x) * 512;
        const centerY = Number(y) * 512;
        const gradient = context.createRadialGradient(centerX, centerY, 0, centerX, centerY, 230);
        gradient.addColorStop(0, `rgba(${color},0.8)`);
        gradient.addColorStop(1, `rgba(${color},0)`);
        context.fillStyle = gradient;
        context.fillRect(0, 0, 512, 512);
      }

      const texture = gl.createTexture();
      if (!texture) throw new Error('Unable to allocate the cursor iridescence texture.');
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return texture;
    };

    const bindTexture = (program: Program, name: string, texture: WebGLTexture, unit: number) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      const location = program.uniforms[name];
      if (location) gl.uniform1i(location, unit);
    };

    const setFloat = (program: Program, name: string, value: number) => {
      const location = program.uniforms[name];
      if (location) gl.uniform1f(location, value);
    };

    const setVector2 = (program: Program, name: string, x: number, y: number) => {
      const location = program.uniforms[name];
      if (location) gl.uniform2f(location, x, y);
    };

    try {
      paintProgram = createProgram(gl, PAINT_SHADER);
      blurProgram = createProgram(gl, BLUR_SHADER);
      distortProgram = createProgram(gl, DISTORT_SHADER);
      setupBuffers();
      iridescenceTexture = createIridescence();
    } catch (error) {
      console.error('Cursor distortion could not initialize; using the CSS cursor fallback.', error);
      onReady(false);
      return;
    }

    const captureScene = async () => {
      if (captureInProgress || isScrolling) {
        captureQueued = true;
        return;
      }
      captureInProgress = true;
      captureQueued = false;

      try {
        const maximumSize = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
        const ratio = Math.min(1, maximumSize / target.scrollHeight, maximumSize / target.clientWidth);
        const image = await toCanvas(target, {
          backgroundColor: '#F7F1E3',
          pixelRatio: Math.max(0.35, ratio),
          skipFonts: true,
          filter: (node) =>
            !node.classList?.contains('rhea-cursor-distortion') &&
            !node.classList?.contains('rhea-glass-cursor') &&
            !node.classList?.contains('rhea-water-trail'),
        });
        if (disposed) return;

        if (!sceneTexture) sceneTexture = gl.createTexture();
        if (!sceneTexture) throw new Error('Unable to allocate the captured Rhea scene texture.');
        gl.bindTexture(gl.TEXTURE_2D, sceneTexture);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        sceneHeight = target.scrollHeight;

        if (!ready) {
          ready = true;
          onReady(true);
        }
      } catch (error) {
        if (!captureErrorLogged) {
          captureErrorLogged = true;
          console.error('Cursor distortion could not capture the page; using the CSS cursor fallback.', error);
        }
      } finally {
        captureInProgress = false;
        if (captureQueued && !disposed && !isScrolling) scheduleCapture(180);
      }
    };

    function scheduleCapture(delay = 420) {
      if (disposed) return;
      if (isScrolling) {
        captureQueued = true;
        return;
      }
      if (captureTimer !== null) window.clearTimeout(captureTimer);
      captureTimer = window.setTimeout(() => {
        captureTimer = null;
        void captureScene();
      }, delay);
    }

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      const x = event.clientX / window.innerWidth;
      const y = 1 - event.clientY / window.innerHeight;
      if (previousPointer) {
        velocityX += (x - previousPointer.x) * (window.innerWidth / window.innerHeight) * 14;
        velocityY += (y - previousPointer.y) * 14;
      }
      previousPointer = { x, y };
      pointerX = x;
      pointerY = y;
    };

    const onPointerLeave = () => {
      previousPointer = null;
    };
    const onScroll = () => {
      isScrolling = true;
      captureQueued = true;
      if (captureTimer !== null) {
        window.clearTimeout(captureTimer);
        captureTimer = null;
      }
      if (scrollEndTimer !== null) window.clearTimeout(scrollEndTimer);
      scrollEndTimer = window.setTimeout(() => {
        scrollEndTimer = null;
        isScrolling = false;
        scheduleCapture(500);
      }, 180);
    };

    const draw = () => {
      if (!motionA || !motionB || !lowMap || !iridescenceTexture) return;
      if (!sceneTexture) {
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        frameId = window.requestAnimationFrame(draw);
        return;
      }

      const velocityLength = Math.hypot(velocityX, velocityY);
      let impulseX = velocityX;
      let impulseY = velocityY;
      if (velocityLength > 1) {
        impulseX /= velocityLength;
        impulseY /= velocityLength;
      }
      velocityX = 0;
      velocityY = 0;

      gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, motionB.framebuffer);
      gl.viewport(0, 0, motionB.width, motionB.height);
      gl.useProgram(paintProgram.handle);
      bindTexture(paintProgram, 'previousMap', motionA.texture, 0);
      bindTexture(paintProgram, 'lowMap', lowMap.texture, 1);
      setVector2(paintProgram, 'pointer', pointerX, pointerY);
      setVector2(paintProgram, 'velocity', impulseX, impulseY);
      setFloat(paintProgram, 'aspect', window.innerWidth / window.innerHeight);
      setFloat(paintProgram, 'radius', 0.07);
      setFloat(paintProgram, 'decay', 0.955);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      [motionA, motionB] = [motionB, motionA];

      gl.bindFramebuffer(gl.FRAMEBUFFER, lowMap.framebuffer);
      gl.viewport(0, 0, lowMap.width, lowMap.height);
      gl.useProgram(blurProgram.handle);
      bindTexture(blurProgram, 'sourceMap', motionA.texture, 0);
      setVector2(blurProgram, 'texel', 1 / motionA.width, 1 / motionA.height);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(distortProgram.handle);
      bindTexture(distortProgram, 'scene', sceneTexture, 0);
      bindTexture(distortProgram, 'iridescence', iridescenceTexture, 1);
      bindTexture(distortProgram, 'motionMap', motionA.texture, 2);
      setFloat(distortProgram, 'scrollOffset', window.scrollY / sceneHeight);
      setFloat(distortProgram, 'viewportRatio', window.innerHeight / sceneHeight);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      frameId = window.requestAnimationFrame(draw);
    };

    const onResize = () => {
      try {
        setupBuffers();
        scheduleCapture(100);
      } catch (error) {
        console.error('Cursor distortion could not resize; using the CSS cursor fallback.', error);
        onReady(false);
      }
    };

    const observer = new MutationObserver(() => scheduleCapture());
    observer.observe(target, { childList: true, characterData: true, subtree: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    scheduleCapture(800);
    frameId = window.requestAnimationFrame(draw);

    return () => {
      disposed = true;
      observer.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      if (captureTimer !== null) window.clearTimeout(captureTimer);
      if (scrollEndTimer !== null) window.clearTimeout(scrollEndTimer);
      window.cancelAnimationFrame(frameId);
      deleteTarget(motionA);
      deleteTarget(motionB);
      deleteTarget(lowMap);
      if (sceneTexture) gl.deleteTexture(sceneTexture);
      if (iridescenceTexture) gl.deleteTexture(iridescenceTexture);
      gl.deleteProgram(paintProgram.handle);
      gl.deleteProgram(blurProgram.handle);
      gl.deleteProgram(distortProgram.handle);
      onReady(false);
    };
  }, [onReady, prefersReducedMotion, targetRef]);

  if (prefersReducedMotion) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="rhea-cursor-distortion pointer-events-none fixed inset-0 z-20 h-full w-full"
    />
  );
}
