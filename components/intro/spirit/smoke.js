// Adapted from The Spirit by Edan Kwan, MIT
import * as THREE from 'three';
import { fullscreenVertexShader, smokeFragmentShader } from './shaders.js';

export class Smoke {
  constructor(renderer) {
    this.renderer = renderer;
    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.geometry = new THREE.PlaneGeometry(2, 2);
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uResolution: { value: new THREE.Vector2(1, 1) },
        uCursor: { value: new THREE.Vector2(0.5, 0.5) },
      },
      vertexShader: fullscreenVertexShader,
      fragmentShader: smokeFragmentShader,
      depthTest: false,
      depthWrite: false,
      transparent: true,
      toneMapped: false,
    });
    this.mesh = new THREE.Mesh(this.geometry, this.material);
    this.mesh.frustumCulled = false;
    this.scene.add(this.mesh);
  }

  setSize(width, height) {
    this.material.uniforms.uResolution.value.set(width, height);
  }

  setTime(time) {
    this.material.uniforms.uTime.value = time;
  }

  setCursor(x, y) {
    this.material.uniforms.uCursor.value.set(x, y);
  }

  render() {
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.geometry.dispose();
    this.material.dispose();
    this.scene.clear();
  }
}
