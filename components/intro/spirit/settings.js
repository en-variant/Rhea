// Adapted from The Spirit by Edan Kwan, MIT
export const SPIRIT = {
  amount: {
    desktop: [256, 256, 0.6],
    touch: [128, 128, 0.48],
  },
  speed: 1,
  dieSpeed: 0.015,
  curlSize: 0.02,
  attraction: 1,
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
  if (isTouch || lowQuality) {
    return {
      width: SPIRIT.amount.touch[0],
      height: SPIRIT.amount.touch[1],
      radius: SPIRIT.amount.touch[2],
      shadowMapSize: [1024, 512],
      motionScale: 0.25,
    };
  }

  const cores = navigator.hardwareConcurrency || 4;
  const memory = navigator.deviceMemory || 4;
  const strongGpu = cores >= 8 && memory >= 8;

  return {
    width: SPIRIT.amount.desktop[0],
    height: SPIRIT.amount.desktop[1],
    radius: SPIRIT.amount.desktop[2],
    shadowMapSize: strongGpu ? [4096, 2048] : [2048, 1024],
    motionScale: SPIRIT.motionBlur.scale,
  };
}
