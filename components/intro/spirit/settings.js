// Adapted from The Spirit by Edan Kwan, MIT
export const SPIRIT = {
  amount: {
    desktop: [31, 27, 0.6],
    touch: [24, 22, 0.48],
  },
  speed: 1,
  dieSpeed: 0.015,
  curlSize: 0.02,
  attraction: 1.12,
  shadowDarkness: 0.45,
  color1: '#5FD3A9',
  color2: '#FFFFFF',
  clearColor: '#000000',
  fogColor: '#000000',
  fogDensity: 0.001,
  motionBlur: {
    maxDistance: 120,
    motionMultiplier: 7,
    scale: 1 / 3,
  },
  bloom: {
    blurRadius: 1.3,
    amount: 0.45,
  },
  camera: {
    fov: 45,
    near: 10,
    far: 3000,
    position: [0, 40, 1000],
    target: [0, 50, 0],
  },
};

export function getParticleQuality(isTouch, lowQuality = false) {
  const screenScale = Math.min(
    1,
    Math.max(
      isTouch ? 0.65 : 0.85,
      Math.sqrt(
        Math.max(1, window.innerWidth * window.innerHeight) /
          (1920 * 1080),
      ),
    ),
  );
  const [baseWidth, baseHeight, radius] = isTouch
    ? SPIRIT.amount.touch
    : SPIRIT.amount.desktop;
  const qualityScale = lowQuality ? 0.75 : 1;
  const width = Math.max(8, Math.floor(baseWidth * screenScale * qualityScale));
  const height = Math.max(8, Math.floor(baseHeight * screenScale * qualityScale));
  const cores = navigator.hardwareConcurrency || 4;
  const memory = navigator.deviceMemory || 4;
  const strongGpu = cores >= 8 && memory >= 8;

  if (isTouch || lowQuality) {
    return {
      width,
      height,
      radius,
      shadowMapSize: lowQuality ? [512, 256] : [1024, 512],
      motionScale: 0.25,
    };
  }

  return {
    width,
    height,
    radius,
    shadowMapSize: strongGpu ? [2048, 1024] : [1024, 512],
    motionScale: SPIRIT.motionBlur.scale,
  };
}
