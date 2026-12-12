import type { GradientStop } from './schema';

export type GradientPresetId =
  | 'forestDawn'
  | 'ocean'
  | 'sunset'
  | 'aurora'
  | 'blush'
  | 'softCream';

export interface GradientPreset {
  id: GradientPresetId;
  name: string;
  kind: 'linear' | 'radial';
  angle: number;
  stops: GradientStop[];
}

export const GRADIENT_PRESETS: readonly GradientPreset[] = [
  {
    id: 'forestDawn',
    name: 'Forest dawn',
    kind: 'linear',
    angle: 135,
    stops: [
      { color: '#1F4D3A', pos: 0 },
      { color: '#2F6B52', pos: 100 },
    ],
  },
  {
    id: 'ocean',
    name: 'Ocean',
    kind: 'linear',
    angle: 120,
    stops: [
      { color: '#0B5FA5', pos: 0 },
      { color: '#0E7C86', pos: 100 },
    ],
  },
  {
    id: 'sunset',
    name: 'Sunset',
    kind: 'linear',
    angle: 135,
    stops: [
      { color: '#F59E0B', pos: 0 },
      { color: '#C2410C', pos: 100 },
    ],
  },
  {
    id: 'aurora',
    name: 'Aurora',
    kind: 'linear',
    angle: 160,
    stops: [
      { color: '#4F46E5', pos: 0 },
      { color: '#22D3EE', pos: 100 },
    ],
  },
  {
    id: 'blush',
    name: 'Blush',
    kind: 'linear',
    angle: 135,
    stops: [
      { color: '#BE185D', pos: 0 },
      { color: '#F472B6', pos: 100 },
    ],
  },
  {
    id: 'softCream',
    name: 'Soft cream',
    kind: 'radial',
    angle: 0,
    stops: [
      { color: '#FFFFFF', pos: 0 },
      { color: '#F7F1E3', pos: 100 },
    ],
  },
] as const;

export const GRADIENT_PRESET_MAP: Record<GradientPresetId, GradientPreset> =
  Object.fromEntries(
    GRADIENT_PRESETS.map((g) => [g.id, g]),
  ) as Record<GradientPresetId, GradientPreset>;
