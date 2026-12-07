export interface CameraRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ZoomTransform {
  x: number;
  y: number;
  scale: number;
}

export function cameraTransform(viewport: CameraRect, region: CameraRect): ZoomTransform {
  const scale = Math.min((viewport.width * 0.88) / region.width, (viewport.height * 0.82) / region.height, 4);
  return {
    x: viewport.width / 2 - (region.x + region.width / 2) * scale,
    y: viewport.height / 2 - (region.y + region.height / 2) * scale,
    scale,
  };
}

export function overviewTransform(viewport: CameraRect, page: CameraRect): ZoomTransform {
  const scale = Math.min(1, (viewport.width * 0.84) / page.width, (viewport.height * 0.9) / page.height);
  return {
    x: (viewport.width - page.width * scale) / 2,
    y: (viewport.height - page.height * scale) / 2,
    scale,
  };
}
