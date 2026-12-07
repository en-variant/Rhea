// Adapted from The Spirit by Edan Kwan, MIT
import * as THREE from 'three';
import { SPIRIT } from './settings.js';

export class SpiritLights {
  constructor(scene, shadowMapSize) {
    this.shadowDarkness = SPIRIT.shadowDarkness;
    this.ambient = new THREE.AmbientLight(0x333333, 1);
    this.point = new THREE.PointLight(0xffffff, 1, 700);
    this.point.position.set(0, 500, 0);
    this.point.castShadow = true;
    this.point.shadow.camera.near = 10;
    this.point.shadow.camera.far = 700;
    this.point.shadow.camera.updateProjectionMatrix();
    this.point.shadow.bias = -0.0001;
    this.point.shadow.normalBias = 0.01;
    this.point.shadow.radius = 3;
    this.setShadowMapSize(shadowMapSize);
    scene.add(this.ambient, this.point);
  }

  setShadowMapSize([width, height]) {
    this.point.shadow.map?.dispose();
    this.point.shadow.map = null;
    this.point.shadow.mapSize.set(width, height);
    this.point.shadow.needsUpdate = true;
  }

  update(deltaSeconds, particleSystem) {
    const smoothing = 1 - Math.exp(-deltaSeconds * 6.32);
    this.shadowDarkness += (SPIRIT.shadowDarkness - this.shadowDarkness) * smoothing;
    particleSystem.setShadowDarkness(this.shadowDarkness);
  }

  dispose(scene) {
    scene.remove(this.ambient, this.point);
    this.point.shadow.map?.dispose();
  }
}
