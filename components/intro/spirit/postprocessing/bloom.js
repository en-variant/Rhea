// Adapted from The Spirit by Edan Kwan, MIT
import * as THREE from 'three';
import { SPIRIT } from '../settings.js';
import {
  bloomBlurFragmentShader,
  bloomCompositeFragmentShader,
  fullscreenVertexShader,
} from '../shaders.js';

function createRenderTarget(width, height) {
  const target = new THREE.WebGLRenderTarget(width, height, {
    format: THREE.RGBAFormat,
    type: THREE.UnsignedByteType,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: false,
    stencilBuffer: false,
  });
  target.texture.generateMipmaps = false;
  target.texture.colorSpace = THREE.SRGBColorSpace;
  return target;
}

export class Bloom {
  constructor(renderer) {
    this.renderer = renderer;
    this.amount = SPIRIT.bloom.amount;
    this.blurRadius = SPIRIT.bloom.blurRadius;
    this.scale = 0.5;
    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.geometry = new THREE.PlaneGeometry(2, 2);
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uTexture: { value: null },
        uDelta: { value: new THREE.Vector2() },
      },
      vertexShader: fullscreenVertexShader,
      fragmentShader: bloomBlurFragmentShader,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
    this.compositeMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uScene: { value: null },
        uBloom: { value: null },
        uAmount: { value: this.amount },
      },
      vertexShader: fullscreenVertexShader,
      fragmentShader: bloomCompositeFragmentShader,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
    this.quad = new THREE.Mesh(this.geometry, this.material);
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);
    this.setSize(1, 1);
  }

  setSize(width, height) {
    this.width = Math.max(1, Math.floor(width * this.scale));
    this.height = Math.max(1, Math.floor(height * this.scale));
    this.blurA?.dispose();
    this.blurB?.dispose();
    this.blurA = createRenderTarget(this.width, this.height);
    this.blurB = createRenderTarget(this.width, this.height);
  }

  setQualityScale(scale) {
    const nextScale = scale < 0.3 ? 0.25 : 0.5;
    if (this.scale === nextScale) return;
    this.scale = nextScale;
    this.setSize(this.fullWidth, this.fullHeight);
  }

  render(sceneTarget, burst) {
    this.material.uniforms.uTexture.value = sceneTarget.texture;
    this.material.uniforms.uDelta.value.set(
      this.blurRadius / this.width,
      0,
    );
    this.draw(this.blurA);

    this.material.uniforms.uTexture.value = this.blurA.texture;
    this.material.uniforms.uDelta.value.set(
      0,
      this.blurRadius / this.height,
    );
    this.draw(this.blurB);

    this.compositeMaterial.uniforms.uScene.value = sceneTarget.texture;
    this.compositeMaterial.uniforms.uBloom.value = this.blurB.texture;
    this.compositeMaterial.uniforms.uAmount.value = this.amount + burst * 0.2;
    this.quad.material = this.compositeMaterial;
    this.renderer.setRenderTarget(null);
    this.renderer.clear();
    this.renderer.render(this.scene, this.camera);
    this.quad.material = this.material;
  }

  draw(target) {
    this.renderer.setRenderTarget(target);
    this.renderer.clear();
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.blurA.dispose();
    this.blurB.dispose();
    this.geometry.dispose();
    this.material.dispose();
    this.compositeMaterial.dispose();
    this.scene.clear();
  }
}
