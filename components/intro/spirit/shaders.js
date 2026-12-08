// Adapted from The Spirit by Edan Kwan, MIT
const simplexNoiseDerivatives = `
vec4 mod289(vec4 x) {
  return x - floor(x * (1.0 / 289.0)) * 289.0;
}

float mod289(float x) {
  return x - floor(x * (1.0 / 289.0)) * 289.0;
}

vec4 permute(vec4 x) {
  return mod289(((x * 34.0) + 1.0) * x);
}

float permute(float x) {
  return mod289(((x * 34.0) + 1.0) * x);
}

vec4 taylorInvSqrt(vec4 r) {
  return 1.79284291400159 - 0.85373472095314 * r;
}

float taylorInvSqrt(float r) {
  return 1.79284291400159 - 0.85373472095314 * r;
}

vec4 grad4(float j, vec4 ip) {
  const vec4 ones = vec4(1.0, 1.0, 1.0, -1.0);
  vec4 p;
  vec4 s;
  p.xyz = floor(fract(vec3(j) * ip.xyz) * 7.0) * ip.z - 1.0;
  p.w = 1.5 - dot(abs(p.xyz), ones.xyz);
  s = vec4(lessThan(p, vec4(0.0)));
  p.xyz += (s.xyz * 2.0 - 1.0) * s.www;
  return p;
}

#define F4 0.309016994374947451

vec4 simplexNoiseDerivatives4(vec4 v) {
  const vec4 C = vec4(
    0.138196601125011,
    0.276393202250021,
    0.414589803375032,
    -0.447213595499958
  );
  vec4 i = floor(v + dot(v, vec4(F4)));
  vec4 x0 = v - i + dot(i, C.xxxx);
  vec4 i0;
  vec3 isX = step(x0.yzw, x0.xxx);
  vec3 isYZ = step(x0.zww, x0.yyz);
  i0.x = isX.x + isX.y + isX.z;
  i0.yzw = 1.0 - isX;
  i0.y += isYZ.x + isYZ.y;
  i0.zw += 1.0 - isYZ.xy;
  i0.z += isYZ.z;
  i0.w += 1.0 - isYZ.z;

  vec4 i3 = clamp(i0, 0.0, 1.0);
  vec4 i2 = clamp(i0 - 1.0, 0.0, 1.0);
  vec4 i1 = clamp(i0 - 2.0, 0.0, 1.0);
  vec4 x1 = x0 - i1 + C.xxxx;
  vec4 x2 = x0 - i2 + C.yyyy;
  vec4 x3 = x0 - i3 + C.zzzz;
  vec4 x4 = x0 + C.wwww;

  i = mod289(i);
  float j0 = permute(permute(permute(permute(i.w) + i.z) + i.y) + i.x);
  vec4 j1 = permute(permute(permute(permute(
    i.w + vec4(i1.w, i2.w, i3.w, 1.0)
  ) + i.z + vec4(i1.z, i2.z, i3.z, 1.0)
  ) + i.y + vec4(i1.y, i2.y, i3.y, 1.0)
  ) + i.x + vec4(i1.x, i2.x, i3.x, 1.0));

  vec4 ip = vec4(1.0 / 294.0, 1.0 / 49.0, 1.0 / 7.0, 0.0);
  vec4 p0 = grad4(j0, ip);
  vec4 p1 = grad4(j1.x, ip);
  vec4 p2 = grad4(j1.y, ip);
  vec4 p3 = grad4(j1.z, ip);
  vec4 p4 = grad4(j1.w, ip);

  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x;
  p1 *= norm.y;
  p2 *= norm.z;
  p3 *= norm.w;
  p4 *= taylorInvSqrt(dot(p4, p4));

  vec3 values0 = vec3(dot(p0, x0), dot(p1, x1), dot(p2, x2));
  vec2 values1 = vec2(dot(p3, x3), dot(p4, x4));
  vec3 m0 = max(0.5 - vec3(dot(x0, x0), dot(x1, x1), dot(x2, x2)), 0.0);
  vec2 m1 = max(0.5 - vec2(dot(x3, x3), dot(x4, x4)), 0.0);
  vec3 temp0 = -6.0 * m0 * m0 * values0;
  vec2 temp1 = -6.0 * m1 * m1 * values1;
  vec3 mmm0 = m0 * m0 * m0;
  vec2 mmm1 = m1 * m1 * m1;

  float dx = temp0.x * x0.x + temp0.y * x1.x + temp0.z * x2.x
    + temp1.x * x3.x + temp1.y * x4.x
    + mmm0.x * p0.x + mmm0.y * p1.x + mmm0.z * p2.x
    + mmm1.x * p3.x + mmm1.y * p4.x;
  float dy = temp0.x * x0.y + temp0.y * x1.y + temp0.z * x2.y
    + temp1.x * x3.y + temp1.y * x4.y
    + mmm0.x * p0.y + mmm0.y * p1.y + mmm0.z * p2.y
    + mmm1.x * p3.y + mmm1.y * p4.y;
  float dz = temp0.x * x0.z + temp0.y * x1.z + temp0.z * x2.z
    + temp1.x * x3.z + temp1.y * x4.z
    + mmm0.x * p0.z + mmm0.y * p1.z + mmm0.z * p2.z
    + mmm1.x * p3.z + mmm1.y * p4.z;
  float dw = temp0.x * x0.w + temp0.y * x1.w + temp0.z * x2.w
    + temp1.x * x3.w + temp1.y * x4.w
    + mmm0.x * p0.w + mmm0.y * p1.w + mmm0.z * p2.w
    + mmm1.x * p3.w + mmm1.y * p4.w;
  return vec4(dx, dy, dz, dw) * 49.0;
}

vec4 snoise4(vec4 value) {
  return simplexNoiseDerivatives4(value);
}
`;

const curlNoise = `
vec3 curl(vec3 p, float noiseTime, float persistence) {
  vec4 xNoisePotentialDerivatives = vec4(0.0);
  vec4 yNoisePotentialDerivatives = vec4(0.0);
  vec4 zNoisePotentialDerivatives = vec4(0.0);

  for (int i = 0; i < 3; ++i) {
    float twoPowI = pow(2.0, float(i));
    float scale = 0.5 * twoPowI * pow(persistence, float(i));
    xNoisePotentialDerivatives += snoise4(vec4(p * twoPowI, noiseTime)) * scale;
    yNoisePotentialDerivatives += snoise4(vec4((p + vec3(123.4, 129845.6, -1239.1)) * twoPowI, noiseTime)) * scale;
    zNoisePotentialDerivatives += snoise4(vec4((p + vec3(-9519.0, 9051.0, -123.0)) * twoPowI, noiseTime)) * scale;
  }

  return vec3(
    zNoisePotentialDerivatives.y - yNoisePotentialDerivatives.z,
    xNoisePotentialDerivatives.z - zNoisePotentialDerivatives.x,
    yNoisePotentialDerivatives.x - xNoisePotentialDerivatives.y
  );
}
`;

export const fullscreenVertexShader = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export const copyFragmentShader = `
uniform sampler2D uTexture;
varying vec2 vUv;
void main() {
  gl_FragColor = texture2D(uTexture, vUv);
}
`;

export const positionFragmentShader = `
precision highp float;
uniform vec2 uResolution;
uniform sampler2D uPosition;
uniform sampler2D uDefaultPosition;
uniform vec3 uMouse3d;
uniform vec3 uBurstOrigin;
uniform vec3 uCameraDirection;
uniform float uTime;
uniform float uSpeed;
uniform float uDieSpeed;
uniform float uRadius;
uniform float uCurlSize;
uniform float uAttraction;
uniform float uInitAnimation;
uniform float uBurst;
${simplexNoiseDerivatives}
${curlNoise}

void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;
  vec4 positionInfo = texture2D(uPosition, uv);
  vec3 position = mix(
    vec3(0.0, -200.0, 0.0),
    positionInfo.xyz,
    smoothstep(0.0, 0.3, uInitAnimation)
  );
  float life = positionInfo.a - uDieSpeed * (1.0 - uBurst);
  vec3 followPosition = mix(
    vec3(0.0, -(1.0 - uInitAnimation) * 200.0, 0.0),
    uMouse3d,
    smoothstep(0.2, 0.7, uInitAnimation)
  );

  if (life < 0.0 && uBurst < 0.001) {
    vec4 defaultPosition = texture2D(uDefaultPosition, uv);
    position = defaultPosition.xyz
      * (1.0 + sin(uTime * 15.0) * 0.2 + (1.0 - uInitAnimation))
      * 0.4 * uRadius + followPosition;
    life = 0.5 + fract(defaultPosition.w * 21.4131 + uTime);
  } else {
    life = max(life, 0.0);
    vec3 delta = followPosition - position;
    position += delta
      * (0.005 + life * 0.01)
      * uAttraction
      * (1.0 - smoothstep(50.0, 350.0, length(delta)))
      * uSpeed
      * (1.0 - uBurst);
    position += curl(
      position * uCurlSize,
      uTime,
      0.1 + (1.0 - life) * 0.1
    ) * uSpeed * (1.0 + uBurst * 3.0);
    vec3 away = normalize(position - uBurstOrigin + vec3(1e-3));
    float particleSeed = fract(sin(dot(uv, vec2(12.9898, 78.233))) * 43758.5453);
    vec3 randomDirection = normalize(vec3(
      sin(particleSeed * 91.7),
      cos(particleSeed * 173.3),
      sin(particleSeed * 251.9)
    ));
    position += (away * 40.0 + randomDirection * 30.0 + uCameraDirection * 8.0)
      * uBurst * uBurst * uSpeed;
  }

  gl_FragColor = vec4(position, life);
}
`;

export const triangleVertexShader = `
#include <common>
#include <shadowmap_pars_vertex>

uniform sampler2D uPosition;
uniform sampler2D uPreviousPosition;
uniform float uFlipRatio;
uniform float uBurst;
uniform float uParticleSize;
uniform float uMotionMultiplier;
uniform float uMaxDistance;
uniform float uMotionQuality;
uniform vec2 uResolution;
uniform mat4 uCameraMatrix;

attribute vec3 positionFlip;
attribute vec2 fboUV;
varying float vLife;
varying float vFogDepth;

void main() {
  vec4 positionInfo = texture2D(uPosition, fboUV);
  vec4 previousInfo = texture2D(uPreviousPosition, fboUV);
  vec4 worldPosition = modelMatrix * vec4(positionInfo.xyz, 1.0);
  vec4 mvPosition = viewMatrix * worldPosition;
  vec4 currentClip = projectionMatrix * mvPosition;
  vec4 previousClip = projectionMatrix * viewMatrix
    * modelMatrix * vec4(previousInfo.xyz, 1.0);

  vLife = positionInfo.w;
  vFogDepth = -mvPosition.z;
  vec3 shape = mix(position, positionFlip, uFlipRatio);
  float lifeScale = smoothstep(0.0, 0.2, positionInfo.w);
  vec2 screenMotion = (currentClip.xy / currentClip.w
    - previousClip.xy / previousClip.w) * 0.5 * uResolution;
  float motionPixels = length(screenMotion)
    * step(positionInfo.w, previousInfo.w);
  vec2 direction = normalize(screenMotion + vec2(0.00001, 0.0));
  vec2 perpendicular = vec2(-direction.y, direction.x);
  float burstScale = 1.0 + uBurst * 3.0;
  float baseSize = uParticleSize * lifeScale * burstScale;
  float streak = min(
    motionPixels * uMotionMultiplier * uMotionQuality * (1.0 + uBurst * 1.5),
    uMaxDistance
  );
  vec2 offsetPixels = direction * shape.x * (baseSize + streak) * 0.5
    + perpendicular * shape.y * baseSize * 0.5;
  vec2 viewOffset = offsetPixels * (2.0 / uResolution)
    * (-mvPosition.z) / vec2(projectionMatrix[0][0], projectionMatrix[1][1]);
  mvPosition.xy += viewOffset;
  worldPosition = uCameraMatrix * mvPosition;
  gl_Position = projectionMatrix * mvPosition;

  #include <shadowmap_vertex>
}
`;

export const triangleFragmentShader = `
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>

uniform vec3 uColor1;
uniform vec3 uColor2;
uniform vec3 uFogColor;
uniform float uFogDensity;
uniform float uShadowDarkness;
uniform float uBurst;
varying float vLife;
varying float vFogDepth;

void main() {
  vec3 outgoingLight = mix(
    uColor2,
    uColor1,
    smoothstep(0.0, 0.7, vLife)
  );
  outgoingLight *= mix(
    vec3(1.0 - uShadowDarkness),
    vec3(1.0),
    getShadowMask()
  );
  float fogFactor = 1.0 - exp(
    -uFogDensity * uFogDensity * vFogDepth * vFogDepth
  );
  outgoingLight = mix(outgoingLight, uFogColor, fogFactor);
  gl_FragColor = vec4(outgoingLight, 1.0 - smoothstep(0.65, 1.0, uBurst));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export const distanceVertexShader = `
uniform sampler2D uPosition;
uniform float uFlipRatio;
uniform mat4 uCameraMatrix;
uniform mat4 uCameraViewMatrix;
attribute vec3 positionFlip;
attribute vec2 fboUV;
varying vec3 vWorldPosition;

void main() {
  vec4 positionInfo = texture2D(uPosition, fboUV);
  vec3 shape = mix(position, positionFlip, uFlipRatio);
  float lifeScale = smoothstep(0.0, 0.2, positionInfo.w);
  vec4 worldParticle = modelMatrix * vec4(positionInfo.xyz, 1.0);
  vec4 cameraViewPosition = uCameraViewMatrix * worldParticle;
  cameraViewPosition.xy += shape.xy * lifeScale;
  vec4 billboardWorldPosition = uCameraMatrix * cameraViewPosition;
  vWorldPosition = billboardWorldPosition.xyz;
  gl_Position = projectionMatrix * viewMatrix * billboardWorldPosition;
}
`;

export const distanceFragmentShader = `
#include <packing>
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;

void main() {
  float distanceToLight = length(vWorldPosition - referencePosition);
  gl_FragColor = packDepthToRGBA(
    (distanceToLight - nearDistance) / (farDistance - nearDistance)
  );
}
`;

export const smokeFragmentShader = `
precision highp float;
varying vec2 vUv;
uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uCursor;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

float fbm(vec2 p) {
  float value = 0.0;
  float amplitude = 0.5;
  for (int i = 0; i < 5; i++) {
    value += amplitude * noise(p);
    p = p * 2.02 + vec2(17.0, 9.0);
    amplitude *= 0.5;
  }
  return value;
}

void main() {
  float aspect = uResolution.x / uResolution.y;
  vec2 p = (vUv - 0.5) * vec2(aspect, 1.0);
  float time = uTime * 0.05;
  vec2 warp = vec2(
    fbm(p * 1.5 + vec2(0.0, time)),
    fbm(p * 1.5 + vec2(5.2, 1.3) - time)
  );
  float field = fbm(p * 1.3 + 2.0 * warp + vec2(time * 1.6, -time));
  float edge = 1.0 - smoothstep(0.42, 0.95, length(p * vec2(0.85, 1.05)));
  float smoke = smoothstep(0.26, 0.74, field) * (0.65 + edge * 0.35);
  float cursorDistance = length((vUv - uCursor) * vec2(aspect, 1.0));
  float cursorGlow = exp(-cursorDistance * 2.9)
    * (0.35 + 0.65 * field)
    * 0.5;
  vec3 color = vec3(0.09, 0.3, 0.21) * smoke
    + vec3(0.16, 0.46, 0.32) * cursorGlow;
  float alpha = clamp(smoke * 0.44 + cursorGlow * 0.62, 0.0, 0.58);
  gl_FragColor = vec4(color, alpha);
  #include <colorspace_fragment>
}
`;

export const bloomBlurFragmentShader = `
uniform sampler2D uTexture;
uniform vec2 uDelta;
varying vec2 vUv;

void main() {
  vec4 color = texture2D(uTexture, vUv) * 0.227027;
  color += texture2D(uTexture, vUv + uDelta * 1.384615) * 0.316216;
  color += texture2D(uTexture, vUv - uDelta * 1.384615) * 0.316216;
  color += texture2D(uTexture, vUv + uDelta * 3.230769) * 0.070270;
  color += texture2D(uTexture, vUv - uDelta * 3.230769) * 0.070270;
  gl_FragColor = color;
}
`;

export const bloomCompositeFragmentShader = `
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform float uAmount;
varying vec2 vUv;

void main() {
  vec4 scene = texture2D(uScene, vUv);
  vec4 bloom = texture2D(uBloom, vUv);
  vec3 base = scene.rgb;
  vec3 screenBlend = 1.0 - (1.0 - base) * (1.0 - bloom.rgb);
  float alpha = max(scene.a, min(1.0, bloom.a * uAmount));
  gl_FragColor = vec4(mix(base, screenBlend, uAmount), alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;
