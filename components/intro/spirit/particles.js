// Adapted from The Spirit by Edan Kwan, MIT
import * as THREE from 'three';
import { SPIRIT } from './settings.js';
import { distanceFragmentShader, distanceVertexShader, triangleFragmentShader, triangleVertexShader } from './shaders.js';

function trianglePoints(angleOffset) {
  const step = (Math.PI * 2) / 3;
  return [0, 1, 2].map((index) => {
    const angle = step * (index + 1) + angleOffset;
    return [Math.sin(angle), Math.cos(angle)];
  });
}

function createGeometry(width, height) {
  const amount = width * height;
  const positions = new Float32Array(amount * 9);
  const flippedPositions = new Float32Array(amount * 9);
  const textureCoordinates = new Float32Array(amount * 6);
  const triangleA = trianglePoints(Math.PI);
  const triangleB = trianglePoints(0);

  for (let index = 0; index < amount; index += 1) {
    const vertexOffset = index * 9;
    const uvOffset = index * 6;
    const primary = index % 2 === 0 ? triangleA : triangleB;
    const flipped = index % 2 === 0 ? triangleB : triangleA;

    for (let vertex = 0; vertex < 3; vertex += 1) {
      const positionOffset = vertexOffset + vertex * 3;
      const uvVertexOffset = uvOffset + vertex * 2;
      positions[positionOffset] = primary[vertex][0];
      positions[positionOffset + 1] = primary[vertex][1];
      flippedPositions[positionOffset] = flipped[vertex][0];
      flippedPositions[positionOffset + 1] = flipped[vertex][1];
      textureCoordinates[uvVertexOffset] = (index % width) / width;
      textureCoordinates[uvVertexOffset + 1] = Math.floor(index / width) / height;
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('positionFlip', new THREE.BufferAttribute(flippedPositions, 3));
  geometry.setAttribute('fboUV', new THREE.BufferAttribute(textureCoordinates, 2));
  return geometry;
}

export class SpiritParticles {
  constructor(renderer, camera, simulator, quality) {
    this.camera = camera;
    this.geometry = createGeometry(quality.width, quality.height);
    this.flipRatio = 0;
    this.color1 = new THREE.Color(SPIRIT.color1);
    this.color2 = new THREE.Color(SPIRIT.color2);
    const resolution = new THREE.Vector2();
    renderer.getDrawingBufferSize(resolution);

    const uniforms = THREE.UniformsUtils.merge([THREE.UniformsLib.lights]);
    Object.assign(uniforms, {
      uPosition: { value: simulator.currentRenderTarget.texture },
      uPreviousPosition: { value: simulator.previousRenderTarget.texture },
      uColor1: { value: this.color1 },
      uColor2: { value: this.color2 },
      uFogColor: { value: new THREE.Color(SPIRIT.fogColor) },
      uFogDensity: { value: SPIRIT.fogDensity },
      uShadowDarkness: { value: SPIRIT.shadowDarkness },
      uFlipRatio: { value: this.flipRatio },
      uBurst: { value: 0 },
      uParticleSize: { value: 1.8 },
      uMotionMultiplier: { value: SPIRIT.motionBlur.motionMultiplier },
      uMaxDistance: { value: SPIRIT.motionBlur.maxDistance },
      uMotionQuality: { value: quality.motionScale },
      uResolution: { value: resolution },
      uCameraMatrix: { value: camera.matrixWorld },
    });

    this.material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: triangleVertexShader,
      fragmentShader: triangleFragmentShader,
      lights: true,
      side: THREE.DoubleSide,
      depthTest: true,
      depthWrite: true,
      toneMapped: false,
    });

    this.distanceMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uPosition: { value: simulator.currentRenderTarget.texture },
        uFlipRatio: { value: this.flipRatio },
        uCameraMatrix: { value: camera.matrixWorld },
        uCameraViewMatrix: { value: camera.matrixWorldInverse },
        referencePosition: { value: new THREE.Vector3() },
        nearDistance: { value: 10 },
        farDistance: { value: 700 },
      },
      vertexShader: distanceVertexShader,
      fragmentShader: distanceFragmentShader,
      side: THREE.DoubleSide,
      depthTest: true,
      depthWrite: true,
      blending: THREE.NoBlending,
    });

    this.mesh = new THREE.Mesh(this.geometry, this.material);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.mesh.customDistanceMaterial = this.distanceMaterial;
    this.update(simulator, 0);
  }

  update(simulator, burst) {
    this.flipRatio = 1 - this.flipRatio;
    const positionTexture = simulator.currentRenderTarget.texture;
    const previousPositionTexture = simulator.previousRenderTarget.texture;
    const uniforms = this.material.uniforms;

    uniforms.uPosition.value = positionTexture;
    uniforms.uPreviousPosition.value = previousPositionTexture;
    uniforms.uFlipRatio.value = this.flipRatio;
    uniforms.uBurst.value = burst;
    uniforms.uCameraMatrix.value = this.camera.matrixWorld;

    this.distanceMaterial.uniforms.uPosition.value = positionTexture;
    this.distanceMaterial.uniforms.uFlipRatio.value = this.flipRatio;
    this.distanceMaterial.uniforms.uCameraMatrix.value = this.camera.matrixWorld;
    this.distanceMaterial.uniforms.uCameraViewMatrix.value = this.camera.matrixWorldInverse;
  }

  setMotionSettings(multiplier, maxDistance, quality) {
    this.material.uniforms.uMotionMultiplier.value = multiplier;
    this.material.uniforms.uMaxDistance.value = maxDistance;
    this.material.uniforms.uMotionQuality.value = quality;
  }

  setResolution(renderer) {
    renderer.getDrawingBufferSize(this.material.uniforms.uResolution.value);
  }

  setShadowDarkness(value) {
    this.material.uniforms.uShadowDarkness.value = value;
  }

  dispose(scene) {
    scene.remove(this.mesh);
    this.geometry.dispose();
    this.material.dispose();
    this.distanceMaterial.dispose();
  }
}
