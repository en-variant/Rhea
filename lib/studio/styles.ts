import { GRADIENT_PRESET_MAP } from './gradients';
import { PALETTE_MAP } from './palettes';
import type { Tokens } from './schema';

export type StylePresetId = 'cleanMinimal' | 'boldExpressive';

export interface StylePreset {
  id: StylePresetId;
  name: string;
  tokens: Tokens;
}

export const CLEAN_MINIMAL_TOKENS: Tokens = {
  colors: { ...PALETTE_MAP.mono.colors },
  gradient: {
    enabled: false,
    kind: 'linear',
    angle: 135,
    stops: [
      { color: '#111827', pos: 0 },
      { color: '#374151', pos: 100 },
    ],
    usedOn: [],
  },
  typography: {
    headingFont: 'inter',
    bodyFont: 'inter',
    baseSize: 16,
    scaleRatio: 1.2,
    headingWeight: 600,
    lineHeight: 1.5,
    headingTracking: 'normal',
  },
  shape: {
    radius: 8,
    borderWidth: 1,
    shadow: 'soft',
    density: 'airy',
  },
  buttons: {
    style: 'solid',
    size: 'md',
    uppercase: false,
    hover: 'darken',
  },
  inputs: {
    style: 'outlined',
    size: 'md',
  },
  layout: {
    headerStyle: 'plain',
    headerSticky: false,
    maxWidth: 1120,
    footerColumns: 2,
  },
};

export const BOLD_EXPRESSIVE_TOKENS: Tokens = {
  colors: { ...PALETTE_MAP.sunset.colors },
  gradient: {
    enabled: true,
    kind: GRADIENT_PRESET_MAP.sunset.kind,
    angle: GRADIENT_PRESET_MAP.sunset.angle,
    stops: GRADIENT_PRESET_MAP.sunset.stops.map((s) => ({ ...s })),
    usedOn: ['hero', 'primaryButton'],
  },
  typography: {
    headingFont: 'montserrat',
    bodyFont: 'dmSans',
    baseSize: 17,
    scaleRatio: 1.333,
    headingWeight: 800,
    lineHeight: 1.5,
    headingTracking: 'tight',
  },
  shape: {
    radius: 4,
    borderWidth: 2,
    shadow: 'medium',
    density: 'normal',
  },
  buttons: {
    style: 'solid',
    size: 'lg',
    uppercase: true,
    hover: 'lift',
  },
  inputs: {
    style: 'filled',
    size: 'lg',
  },
  layout: {
    headerStyle: 'solid',
    headerSticky: true,
    maxWidth: 1280,
    footerColumns: 3,
  },
};

export const STYLE_PRESETS: readonly StylePreset[] = [
  {
    id: 'cleanMinimal',
    name: 'Clean and minimal',
    tokens: CLEAN_MINIMAL_TOKENS,
  },
  {
    id: 'boldExpressive',
    name: 'Bold and expressive',
    tokens: BOLD_EXPRESSIVE_TOKENS,
  },
] as const;

export function cloneTokens(tokens: Tokens): Tokens {
  return {
    colors: { ...tokens.colors },
    gradient: {
      ...tokens.gradient,
      stops: tokens.gradient.stops.map((s) => ({ ...s })),
      usedOn: [...tokens.gradient.usedOn],
    },
    typography: { ...tokens.typography },
    shape: { ...tokens.shape },
    buttons: { ...tokens.buttons },
    inputs: { ...tokens.inputs },
    layout: { ...tokens.layout },
  };
}

export function getNeutralDefaultTokens(): Tokens {
  return cloneTokens(CLEAN_MINIMAL_TOKENS);
}
