import { PALETTE_MAP } from './palettes';
import type { FontId, Tokens } from './schema';
import {
  BOLD_EXPRESSIVE_TOKENS,
  CLEAN_MINIMAL_TOKENS,
  cloneTokens,
} from './styles';

export type LookId =
  | 'cleanMinimal'
  | 'boldExpressive'
  | 'warmFriendly'
  | 'calmProfessional';

export interface StudioLook {
  id: LookId;
  name: string;
  description: string;
  tokens: Tokens;
}

export const WARM_FRIENDLY_TOKENS: Tokens = {
  colors: { ...PALETTE_MAP.earth.colors },
  gradient: {
    enabled: false,
    kind: 'linear',
    angle: 135,
    stops: [
      { color: '#7C5C3B', pos: 0 },
      { color: '#5E7B4F', pos: 100 },
    ],
    usedOn: [],
  },
  typography: {
    headingFont: 'fraunces',
    bodyFont: 'dmSans',
    baseSize: 17,
    scaleRatio: 1.25,
    headingWeight: 600,
    lineHeight: 1.6,
    headingTracking: 'normal',
  },
  shape: {
    radius: 16,
    borderWidth: 1,
    shadow: 'soft',
    density: 'airy',
  },
  buttons: {
    style: 'soft',
    size: 'md',
    uppercase: false,
    hover: 'lift',
  },
  inputs: {
    style: 'filled',
    size: 'md',
  },
  layout: {
    headerStyle: 'plain',
    headerSticky: false,
    maxWidth: 1120,
    footerColumns: 2,
  },
};

export const CALM_PROFESSIONAL_TOKENS: Tokens = {
  colors: { ...PALETTE_MAP.ocean.colors },
  gradient: {
    enabled: false,
    kind: 'linear',
    angle: 120,
    stops: [
      { color: '#0B5FA5', pos: 0 },
      { color: '#0E7C86', pos: 100 },
    ],
    usedOn: [],
  },
  typography: {
    headingFont: 'poppins',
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
    density: 'normal',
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
    headerStyle: 'solid',
    headerSticky: true,
    maxWidth: 1120,
    footerColumns: 2,
  },
};

export const STUDIO_LOOKS: readonly StudioLook[] = [
  {
    id: 'cleanMinimal',
    name: 'Clean and minimal',
    description: 'Plenty of breathing room and crisp type.',
    tokens: cloneTokens(CLEAN_MINIMAL_TOKENS),
  },
  {
    id: 'boldExpressive',
    name: 'Bold and expressive',
    description: 'Strong contrast, warm blend, and large headings.',
    tokens: cloneTokens(BOLD_EXPRESSIVE_TOKENS),
  },
  {
    id: 'warmFriendly',
    name: 'Warm and friendly',
    description: 'Earthy tones, soft corners, and gentle serif headings.',
    tokens: cloneTokens(WARM_FRIENDLY_TOKENS),
  },
  {
    id: 'calmProfessional',
    name: 'Calm and professional',
    description: 'Clear ocean blue with a steady, structured layout.',
    tokens: cloneTokens(CALM_PROFESSIONAL_TOKENS),
  },
] as const;

export const STUDIO_LOOK_MAP: Record<LookId, StudioLook> = Object.fromEntries(
  STUDIO_LOOKS.map((l) => [l.id, l]),
) as Record<LookId, StudioLook>;

export type FontPairId = 'elegant' | 'modern' | 'classic' | 'techy';

export interface FontPair {
  id: FontPairId;
  name: string;
  subtitle: string;
  headingFont: FontId;
  bodyFont: FontId;
}

export const FONT_PAIRS: readonly FontPair[] = [
  {
    id: 'elegant',
    name: 'Elegant',
    subtitle: 'Fraunces + DM Sans',
    headingFont: 'fraunces',
    bodyFont: 'dmSans',
  },
  {
    id: 'modern',
    name: 'Modern',
    subtitle: 'Poppins + Inter',
    headingFont: 'poppins',
    bodyFont: 'inter',
  },
  {
    id: 'classic',
    name: 'Classic',
    subtitle: 'Playfair Display + Source Sans 3',
    headingFont: 'playfair',
    bodyFont: 'sourceSans3',
  },
  {
    id: 'techy',
    name: 'Techy',
    subtitle: 'Space Grotesk + Inter',
    headingFont: 'spaceGrotesk',
    bodyFont: 'inter',
  },
] as const;

export const FONT_PAIR_MAP: Record<FontPairId, FontPair> = Object.fromEntries(
  FONT_PAIRS.map((p) => [p.id, p]),
) as Record<FontPairId, FontPair>;

export type TextSizePresetId = 'small' | 'medium' | 'large';

export const TEXT_SIZE_PRESETS: ReadonlyArray<{
  id: TextSizePresetId;
  label: string;
  baseSize: number;
}> = [
  { id: 'small', label: 'Small', baseSize: 15 },
  { id: 'medium', label: 'Medium', baseSize: 16 },
  { id: 'large', label: 'Large', baseSize: 18 },
] as const;

export type CornersPresetId = 'sharp' | 'soft' | 'round' | 'pill';

export const CORNERS_PRESETS: ReadonlyArray<{
  id: CornersPresetId;
  label: string;
  radius: 0 | 8 | 16 | 999;
}> = [
  { id: 'sharp', label: 'Sharp', radius: 0 },
  { id: 'soft', label: 'Soft', radius: 8 },
  { id: 'round', label: 'Round', radius: 16 },
  { id: 'pill', label: 'Pill', radius: 999 },
] as const;

export interface ExtendedStudioLook extends StudioLook {
  baseLookId: LookId;
  tags: readonly string[];
}

function makePreset(
  id: string,
  baseLookId: LookId,
  name: string,
  description: string,
  tags: readonly string[],
  base: Tokens,
  patch: {
    primary: string;
    headingFont?: FontId;
    bodyFont?: FontId;
    radius?: 0 | 8 | 16 | 999;
  },
): ExtendedStudioLook {
  const cloned = cloneTokens(base);
  cloned.colors = { ...cloned.colors, primary: patch.primary };
  if (patch.headingFont) cloned.typography.headingFont = patch.headingFont;
  if (patch.bodyFont) cloned.typography.bodyFont = patch.bodyFont;
  if (patch.radius !== undefined) cloned.shape.radius = patch.radius;
  return {
    id: id as LookId,
    baseLookId,
    name,
    description,
    tags,
    tokens: cloned,
  };
}

export const EXTENDED_LOOKS: readonly ExtendedStudioLook[] = [
  {
    ...STUDIO_LOOK_MAP.cleanMinimal,
    baseLookId: 'cleanMinimal',
    tags: ['portfolio_creative', 'retail_shop', 'personal_blog', 'other'],
  },
  {
    ...STUDIO_LOOK_MAP.boldExpressive,
    baseLookId: 'boldExpressive',
    tags: ['fitness_wellness', 'tech_startup', 'events_wedding'],
  },
  {
    ...STUDIO_LOOK_MAP.warmFriendly,
    baseLookId: 'warmFriendly',
    tags: ['cafe_restaurant', 'bakery_dessert', 'nonprofit_community', 'hospitality_travel'],
  },
  {
    ...STUDIO_LOOK_MAP.calmProfessional,
    baseLookId: 'calmProfessional',
    tags: ['agency_consulting', 'professional_services', 'health_clinic', 'education_coaching', 'real_estate', 'home_services_trades'],
  },
  makePreset(
    'editorialSerif',
    'cleanMinimal',
    'Editorial serif',
    'Classic bookish headings with generous white space.',
    ['portfolio_creative', 'personal_blog', 'events_wedding', 'hospitality_travel'],
    CLEAN_MINIMAL_TOKENS,
    { primary: '#1F4D3A', headingFont: 'playfair', bodyFont: 'sourceSans3', radius: 8 },
  ),
  makePreset(
    'techDark',
    'boldExpressive',
    'Tech forward',
    'Crisp geometric type and energetic indigo contrast.',
    ['tech_startup', 'agency_consulting', 'fitness_wellness'],
    BOLD_EXPRESSIVE_TOKENS,
    { primary: '#4F46E5', headingFont: 'spaceGrotesk', bodyFont: 'inter', radius: 8 },
  ),
  makePreset(
    'botanicalEarth',
    'warmFriendly',
    'Botanical earth',
    'Natural forest greens and soft organic corners.',
    ['cafe_restaurant', 'bakery_dessert', 'nonprofit_community', 'beauty_salon'],
    WARM_FRIENDLY_TOKENS,
    { primary: '#2E7D32', headingFont: 'fraunces', bodyFont: 'dmSans', radius: 16 },
  ),
  makePreset(
    'boutiqueBlush',
    'warmFriendly',
    'Boutique soft',
    'Refined rose accent with gentle rounded cards.',
    ['beauty_salon', 'bakery_dessert', 'retail_shop', 'events_wedding'],
    WARM_FRIENDLY_TOKENS,
    { primary: '#C2185B', headingFont: 'playfair', bodyFont: 'dmSans', radius: 16 },
  ),
  makePreset(
    'terracottaCraft',
    'boldExpressive',
    'Terracotta craft',
    'Warm artisan terracotta with friendly headings.',
    ['cafe_restaurant', 'bakery_dessert', 'hospitality_travel', 'home_services_trades'],
    BOLD_EXPRESSIVE_TOKENS,
    { primary: '#B8432F', headingFont: 'fraunces', bodyFont: 'dmSans', radius: 8 },
  ),
  makePreset(
    'nordicSlate',
    'calmProfessional',
    'Nordic slate',
    'Steady slate blue with structured, readable cards.',
    ['professional_services', 'real_estate', 'home_services_trades', 'health_clinic'],
    CALM_PROFESSIONAL_TOKENS,
    { primary: '#0D2B5C', headingFont: 'poppins', bodyFont: 'inter', radius: 8 },
  ),
  makePreset(
    'clinicTeal',
    'calmProfessional',
    'Calm teal',
    'Reassuring teal tones suited to care and coaching.',
    ['health_clinic', 'education_coaching', 'fitness_wellness', 'nonprofit_community'],
    CALM_PROFESSIONAL_TOKENS,
    { primary: '#00796B', headingFont: 'dmSans', bodyFont: 'inter', radius: 8 },
  ),
  makePreset(
    'studioMonochrome',
    'cleanMinimal',
    'Studio monochrome',
    'High-contrast black and white with sharp edges.',
    ['portfolio_creative', 'agency_consulting', 'retail_shop'],
    CLEAN_MINIMAL_TOKENS,
    { primary: '#111111', headingFont: 'spaceGrotesk', bodyFont: 'inter', radius: 0 },
  ),
];

export function getRecommendedLooks(businessType?: string): ExtendedStudioLook[] {
  if (!businessType) return EXTENDED_LOOKS.slice(0, 4);
  const matching = EXTENDED_LOOKS.filter((l) => l.tags.includes(businessType));
  const rest = EXTENDED_LOOKS.filter((l) => !l.tags.includes(businessType));
  return [...matching, ...rest].slice(0, 4);
}
