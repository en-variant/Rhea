// Adapted from The Spirit by Edan Kwan, MIT
import { SPIRIT } from '../settings.js';

export class MotionBlur {
  constructor(qualityScale) {
    this.qualityScale = qualityScale;
  }

  setQualityScale(scale) {
    this.qualityScale = scale;
  }

  update(particles, burst, deltaSeconds) {
    const frameScale = Math.min(1, 1 / Math.max(deltaSeconds * 60, 1));
    const multiplier = SPIRIT.motionBlur.motionMultiplier
      + (15 - SPIRIT.motionBlur.motionMultiplier) * burst;
    const maxDistance = SPIRIT.motionBlur.maxDistance
      + (300 - SPIRIT.motionBlur.maxDistance) * burst;
    particles.setMotionSettings(
      multiplier * frameScale,
      maxDistance,
      this.qualityScale,
    );
  }
}
