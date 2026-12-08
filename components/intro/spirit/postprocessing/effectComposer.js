// Adapted from The Spirit by Edan Kwan, MIT
import * as THREE from 'three';
import { Bloom } from './bloom.js';

export class EffectComposer {
  constructor(renderer) {
    this.renderer = renderer;
    this.bloom = new Bloom(renderer);
    this.burst = 0;
    this.sceneTarget = null;
    this.setSize(1, 1);
  }

  setSize(width, height) {
    this.width = width;
    this.height = height;
    this.sceneTarget?.dispose();
    this.sceneTarget = new THREE.WebGLRenderTarget(width, height, {
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: true,
      stencilBuffer: false,
    });
    this.sceneTarget.texture.generateMipmaps = false;
    this.sceneTarget.texture.colorSpace = THREE.SRGBColorSpace;
    this.bloom.fullWidth = width;
    this.bloom.fullHeight = height;
    this.bloom.setSize(width, height);
  }

  setQualityScale(scale) {
    this.bloom.setQualityScale(scale);
  }

  render(scene, camera, burst) {
    this.burst = burst;
    this.renderer.setRenderTarget(this.sceneTarget);
    this.renderer.clear(true, true, true);
    this.renderer.render(scene, camera);
    this.bloom.render(this.sceneTarget, this.burst);
  }

  dispose() {
    this.sceneTarget.dispose();
    this.bloom.dispose();
  }
}
