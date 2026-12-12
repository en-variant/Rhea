import { onColor } from './contrast';
import type { Gradient, Shape, Tokens, Typography } from './schema';

export interface TypeScale {
  body: number;
  small: number;
  h4: number;
  h3: number;
  h2: number;
  h1: number;
}

export function deriveTypeScale(typography: Pick<Typography, 'baseSize' | 'scaleRatio'>): TypeScale {
  const { baseSize, scaleRatio } = typography;
  return {
    body: baseSize,
    small: Math.max(12, Math.round(baseSize * 0.875)),
    h4: Math.round(baseSize * scaleRatio),
    h3: Math.round(baseSize * Math.pow(scaleRatio, 2)),
    h2: Math.round(baseSize * Math.pow(scaleRatio, 3)),
    h1: Math.min(64, Math.round(baseSize * Math.pow(scaleRatio, 4))),
  };
}

const DENSITY_MULTIPLIER: Record<Shape['density'], number> = {
  tight: 0.75,
  normal: 1,
  airy: 1.35,
};

export function deriveSpacingUnit(density: Shape['density']): number {
  return 8 * DENSITY_MULTIPLIER[density];
}

export const SHADOW_VALUES: Record<Shape['shadow'], string> = {
  none: 'none',
  soft: '0 1px 2px rgba(0,0,0,0.06), 0 2px 8px rgba(0,0,0,0.06)',
  medium: '0 2px 4px rgba(0,0,0,0.08), 0 8px 24px rgba(0,0,0,0.10)',
};

export function deriveShadow(shadow: Shape['shadow']): string {
  return SHADOW_VALUES[shadow];
}

export function deriveOnColors(colors: Tokens['colors']): {
  onPrimary: '#FFFFFF' | '#000000';
  onSecondary: '#FFFFFF' | '#000000';
  onAccent: '#FFFFFF' | '#000000';
} {
  return {
    onPrimary: onColor(colors.primary),
    onSecondary: onColor(colors.secondary),
    onAccent: onColor(colors.accent),
  };
}

export function deriveGradientCss(gradient: Pick<Gradient, 'kind' | 'angle' | 'stops'>): string {
  const stopsStr = gradient.stops.map((s) => `${s.color} ${s.pos}%`).join(', ');
  if (gradient.kind === 'radial') {
    return `radial-gradient(circle at center, ${stopsStr})`;
  }
  return `linear-gradient(${gradient.angle}deg, ${stopsStr})`;
}
