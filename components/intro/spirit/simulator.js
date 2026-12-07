// Adapted from The Spirit by Edan Kwan, MIT
import * as THREE from 'three';
import { copyFragmentShader, fullscreenVertexShader, positionFragmentShader } from './shaders.js';

function createPositionTexture(width, height) {
  const data = new Float32Array(width * height * 4);

  for (let index = 0; index < width * height; index += 1) {
    const offset = index * 4;
    const radius = (0.5 + Math.random() * 0.5) * 50;
    const phi = (Math.random() - 0.5) * Math.PI;
    const theta = Math.random() * Math.PI * 2;
    data[offset] = radius * Math.cos(theta) * Math.cos(phi);
    data[offset + 1] = radius * Math.sin(phi);
    data[offset + 2] = radius * Math.sin(theta) * Math.cos(phi);
    data[offset + 3] = Math.random();
  }

  const texture = new THREE.DataTexture(
    data,
    width,
    height,
    THREE.RGBAFormat,
    THREE.FloatType,
  );
  texture.minFilter = THREE.NearestFilter;
  texture.magFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.flipY = false;
  texture.needsUpdate = true;
  return texture;
}

function createPositionTarget(width, height) {
  const target = new THREE.WebGLRenderTarget(width, height, {
    wrapS: THREE.ClampToEdgeWrapping,
    wrapT: THREE.ClampToEdgeWrapping,
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    format: THREE.RGBAFormat,
    type: THREE.FloatType,
    depthBuffer: false,
    stencilBuffer: false,
  });
  target.texture.generateMipmaps = false;
  target.texture.colorSpace = THREE.NoColorSpace;
  return target;
}

export class Simulator {
  constructor(renderer, camera, quality) {
    this.renderer = renderer;
    this.camera = camera;
    this.width = quality.width;
    this.height = quality.height;
    this.radius = quality.radius;
    this.positionTexture = createPositionTexture(this.width, this.height);
    this.targets = [
      createPositionTarget(this.width, this.height),
      createPositionTarget(this.width, this.height),
    ];
    this.currentIndex = 0;
    this.time = 0;
    this.initAnimation = 0;
    this.mouse3d = new THREE.Vector3();
    this.burstOrigin = new THREE.Vector3();
    this.cameraDirection = new THREE.Vector3();

    this.scene = new THREE.Scene();
    this.camera2d = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.geometry = new THREE.PlaneGeometry(2, 2);
    this.copyMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTexture: { value: this.positionTexture },
      },
      vertexShader: fullscreenVertexShader,
      fragmentShader: copyFragmentShader,
      depthTest: false,
      depthWrite: false,
    });
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uResolution: { value: new THREE.Vector2(this.width, this.height) },
        uPosition: { value: null },
        uDefaultPosition: { value: this.positionTexture },
        uMouse3d: { value: this.mouse3d },
        uBurstOrigin: { value: this.burstOrigin },
        uCameraDirection: { value: this.cameraDirection },
        uTime: { value: 0 },
        uSpeed: { value: 1 },
        uDieSpeed: { value: 0 },
        uRadius: { value: this.radius },
        uCurlSize: { value: 0 },
        uAttraction: { value: 0 },
        uInitAnimation: { value: 0 },
        uBurst: { value: 0 },
      },
      vertexShader: fullscreenVertexShader,
      fragmentShader: positionFragmentShader,
      depthTest: false,
      depthWrite: false,
      blending: THREE.NoBlending,
    });
    this.quad = new THREE.Mesh(this.geometry, this.copyMaterial);
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);

    this.targets.forEach((target) => this.renderTexture(this.positionTexture, target));
  }

  get currentRenderTarget() {
    return this.targets[this.currentIndex];
  }

  get previousRenderTarget() {
    return this.targets[1 - this.currentIndex];
  }

  renderTexture(texture, target) {
    this.quad.material = this.copyMaterial;
    this.copyMaterial.uniforms.uTexture.value = texture;
    this.renderer.setRenderTarget(target);
    this.renderer.clear();
    this.renderer.render(this.scene, this.camera2d);
    this.renderer.setRenderTarget(null);
  }

  update(deltaRatio, elapsedSeconds, initAnimation, mouse3d, burst, burstOrigin) {
    const previousIndex = this.currentIndex;
    const nextIndex = 1 - previousIndex;
    const uniforms = this.material.uniforms;

    uniforms.uPosition.value = this.targets[previousIndex].texture;
    uniforms.uTime.value = elapsedSeconds;
    uniforms.uSpeed.value = 1 * deltaRatio;
    uniforms.uDieSpeed.value = 0.015 * deltaRatio;
    uniforms.uRadius.value = this.radius;
    uniforms.uCurlSize.value = 0.02;
    uniforms.uAttraction.value = 1;
    uniforms.uInitAnimation.value = initAnimation;
    uniforms.uBurst.value = burst;
    uniforms.uMouse3d.value.copy(mouse3d);
    uniforms.uBurstOrigin.value.copy(burstOrigin);
    uniforms.uCameraDirection.value.copy(this.camera.position).normalize();

    this.quad.material = this.material;
    this.renderer.setRenderTarget(this.targets[nextIndex]);
    this.renderer.clear();
    this.renderer.render(this.scene, this.camera2d);
    this.renderer.setRenderTarget(null);
    this.currentIndex = nextIndex;
  }

  dispose() {
    this.geometry.dispose();
    this.copyMaterial.dispose();
    this.material.dispose();
    this.positionTexture.dispose();
    this.targets.forEach((target) => target.dispose());
    this.scene.clear();
  }
}
