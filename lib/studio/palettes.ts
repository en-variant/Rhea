import type { Colors } from './schema';

export type PaletteId =
  | 'forestCream'
  | 'ocean'
  | 'sunset'
  | 'midnight'
  | 'blush'
  | 'mono'
  | 'lavender'
  | 'earth'
  | 'coffee'
  | 'garden'
  | 'citrus'
  | 'slate';

export interface PalettePreset {
  id: PaletteId;
  name: string;
  colors: Colors;
}

export const PALETTES: readonly PalettePreset[] = [
  {
    id: 'forestCream',
    name: 'Forest and cream',
    colors: {
      primary: '#1F4D3A',
      secondary: '#2F6B52',
      accent: '#D9553F',
      background: '#F7F1E3',
      surface: '#FFFFFF',
      text: '#14352A',
      muted: '#5B6B63',
      border: '#D8CFB8',
    },
  },
  {
    id: 'ocean',
    name: 'Ocean',
    colors: {
      primary: '#0B5FA5',
      secondary: '#0E7C86',
      accent: '#F2A541',
      background: '#F5F9FC',
      surface: '#FFFFFF',
      text: '#12263A',
      muted: '#5A6B7B',
      border: '#D5E1EA',
    },
  },
  {
    id: 'sunset',
    name: 'Sunset',
    colors: {
      primary: '#C2410C',
      secondary: '#9A3412',
      accent: '#F59E0B',
      background: '#FFF7ED',
      surface: '#FFFFFF',
      text: '#2B1B12',
      muted: '#7A6354',
      border: '#F1D9C4',
    },
  },
  {
    id: 'midnight',
    name: 'Midnight',
    colors: {
      primary: '#4F46E5',
      secondary: '#6366F1',
      accent: '#22D3EE',
      background: '#0F172A',
      surface: '#1E293B',
      text: '#F1F5F9',
      muted: '#94A3B8',
      border: '#334155',
    },
  },
  {
    id: 'blush',
    name: 'Blush',
    colors: {
      primary: '#BE185D',
      secondary: '#9D174D',
      accent: '#F472B6',
      background: '#FFF1F2',
      surface: '#FFFFFF',
      text: '#3B0A1F',
      muted: '#7F5A6B',
      border: '#FBD5DC',
    },
  },
  {
    id: 'mono',
    name: 'Mono',
    colors: {
      primary: '#111827',
      secondary: '#374151',
      accent: '#EF4444',
      background: '#FFFFFF',
      surface: '#F9FAFB',
      text: '#111827',
      muted: '#6B7280',
      border: '#E5E7EB',
    },
  },
  {
    id: 'lavender',
    name: 'Lavender',
    colors: {
      primary: '#6D28D9',
      secondary: '#7C3AED',
      accent: '#FBBF24',
      background: '#FAF5FF',
      surface: '#FFFFFF',
      text: '#2E1065',
      muted: '#6B5B8C',
      border: '#E4D7F7',
    },
  },
  {
    id: 'earth',
    name: 'Earth',
    colors: {
      primary: '#7C5C3B',
      secondary: '#5E7B4F',
      accent: '#D97706',
      background: '#FAF6EF',
      surface: '#FFFFFF',
      text: '#2D2A26',
      muted: '#6F675C',
      border: '#E3D9C6',
    },
  },
  {
    id: 'coffee',
    name: 'Coffee',
    colors: {
      primary: '#6F4E37',
      secondary: '#8B5E3C',
      accent: '#C8793A',
      background: '#FAF3EA',
      surface: '#FFFFFF',
      text: '#2B1D14',
      muted: '#6B5A4C',
      border: '#E6D8C7',
    },
  },
  {
    id: 'garden',
    name: 'Garden',
    colors: {
      primary: '#2E7D32',
      secondary: '#1B5E20',
      accent: '#F57C00',
      background: '#F4FAF2',
      surface: '#FFFFFF',
      text: '#14281A',
      muted: '#54695A',
      border: '#D3E4D4',
    },
  },
  {
    id: 'citrus',
    name: 'Citrus',
    colors: {
      primary: '#E65100',
      secondary: '#BF360C',
      accent: '#2E7D32',
      background: '#FFF8F1',
      surface: '#FFFFFF',
      text: '#2A1608',
      muted: '#7A5A3F',
      border: '#F3DCC5',
    },
  },
  {
    id: 'slate',
    name: 'Slate',
    colors: {
      primary: '#334155',
      secondary: '#1E293B',
      accent: '#0EA5E9',
      background: '#F8FAFC',
      surface: '#FFFFFF',
      text: '#0F172A',
      muted: '#64748B',
      border: '#E2E8F0',
    },
  },
] as const;

export const PALETTE_MAP: Record<PaletteId, PalettePreset> = Object.fromEntries(
  PALETTES.map((p) => [p.id, p]),
) as Record<PaletteId, PalettePreset>;
