export interface CameraRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface CameraOptions {
  minScale?: number;
  maxScale?: number;
  padding?: number;
  reducedMotion?: boolean;
}

export interface CameraResult {
  scale: number;
  tx: number;
  ty: number;
  fallbackSpotlightOnly: boolean;
}

function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  if (min > max) return min;
  return Math.min(max, Math.max(min, val));
}

/**
 * Pure bounded camera math (Spec 4 section G.4).
 * Ensures finite transforms, scale within [1, 1.8], wrapper bounds clamped inside
 * the container, and spotlight-only fallback for tiny/oversized targets or reduced motion.
 */
export function computeCamera(
  target: CameraRect,
  container: CameraRect,
  options: CameraOptions = {},
): CameraResult {
  const {
    minScale = 1.0,
    maxScale = 1.8,
    padding = 24,
    reducedMotion = false,
  } = options;

  if (
    reducedMotion ||
    !Number.isFinite(target.width) ||
    !Number.isFinite(target.height) ||
    !Number.isFinite(container.width) ||
    !Number.isFinite(container.height) ||
    container.width <= 0 ||
    container.height <= 0 ||
    target.width < 20 ||
    target.height < 16
  ) {
    return { scale: 1, tx: 0, ty: 0, fallbackSpotlightOnly: true };
  }

  // Oversized targets stay at 1x spotlight-only so we never overshoot the viewport
  if (
    target.width >= container.width * 0.65 ||
    target.height >= container.height * 0.65
  ) {
    return { scale: 1, tx: 0, ty: 0, fallbackSpotlightOnly: true };
  }

  const availW = Math.max(40, container.width - padding * 2);
  const availH = Math.max(40, container.height - padding * 2);
  const fitScale = Math.min(availW / target.width, availH / target.height);
  const scale = clamp(Math.min(fitScale, 1.12), minScale, maxScale);

  const targetCenterX = target.left - container.left + target.width / 2;
  const targetCenterY = target.top - container.top + target.height / 2;
  const containerCenterX = container.width / 2;
  const containerCenterY = container.height / 2;

  // Compute translation in top-left origin space and clamp so wrapper stays inside container
  const rawTx = containerCenterX - targetCenterX * scale;
  const rawTy = containerCenterY - targetCenterY * scale;

  const minTx = Math.min(0, container.width * (1 - scale));
  const maxTx = Math.max(0, container.width * (scale - 1));
  const minTy = Math.min(0, container.height * (1 - scale));
  const maxTy = Math.max(0, container.height * (scale - 1));

  const tx = clamp(rawTx, minTx, maxTx);
  const ty = clamp(rawTy, minTy, maxTy);

  return {
    scale,
    tx,
    ty,
    fallbackSpotlightOnly: scale <= 1.001,
  };
}

export function applyCameraTransform(el: HTMLElement, result: CameraResult): void {
  if (result.fallbackSpotlightOnly) {
    resetCameraTransform(el);
    return;
  }
  el.style.transformOrigin = 'center center';
  el.style.transition = 'transform 280ms cubic-bezier(0.33, 1, 0.68, 1)';
  el.style.transform = `scale(${result.scale.toFixed(4)})`;
}

export function resetCameraTransform(el: HTMLElement): void {
  el.style.transform = '';
  el.style.transition = '';
  el.style.transformOrigin = '';
}
