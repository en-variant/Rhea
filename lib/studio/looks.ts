import { derivePalette, type SchemeId } from './color';
import type { ColourHarmony } from './colour';
import { onColor } from './contrast';
import { PALETTE_MAP, PALETTES, type PaletteId } from './palettes';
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
  hoverTokens: LookHoverTokens;
}

export interface LookHoverTokens {
  btnBg: string;
  btnText: string;
  btnBorder: string;
  btnHoverBg: string;
  btnHoverText: string;
  btnHoverBorder: string;
  btnHoverShadow: string;
  cardHoverBg: string;
  cardHoverBorder: string;
}

function createLookHoverTokens(tokens: Tokens): LookHoverTokens {
  const { primary, secondary, surface } = tokens.colors;
  return {
    btnBg: primary,
    btnText: onColor(primary),
    btnBorder: primary,
    btnHoverBg: secondary,
    btnHoverText: onColor(secondary),
    btnHoverBorder: secondary,
    btnHoverShadow: `0 8px 20px color-mix(in srgb, ${primary} 24%, transparent)`,
    cardHoverBg: surface,
    cardHoverBorder: primary,
  };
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
    style: 'solid',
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
    hoverTokens: createLookHoverTokens(CLEAN_MINIMAL_TOKENS),
  },
  {
    id: 'boldExpressive',
    name: 'Bold and expressive',
    description: 'Strong contrast, warm blend, and large headings.',
    tokens: cloneTokens(BOLD_EXPRESSIVE_TOKENS),
    hoverTokens: createLookHoverTokens(BOLD_EXPRESSIVE_TOKENS),
  },
  {
    id: 'warmFriendly',
    name: 'Warm and friendly',
    description: 'Earthy tones, soft corners, and gentle serif headings.',
    tokens: cloneTokens(WARM_FRIENDLY_TOKENS),
    hoverTokens: createLookHoverTokens(WARM_FRIENDLY_TOKENS),
  },
  {
    id: 'calmProfessional',
    name: 'Calm and professional',
    description: 'Clear ocean blue with a steady, structured layout.',
    tokens: cloneTokens(CALM_PROFESSIONAL_TOKENS),
    hoverTokens: createLookHoverTokens(CALM_PROFESSIONAL_TOKENS),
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
  scheme?: SchemeId;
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
    scheme?: SchemeId;
    gradientEnabled?: boolean;
  },
): ExtendedStudioLook {
  const cloned = cloneTokens(base);
  const scheme = patch.scheme ?? 'light';
  const derived = derivePalette({
    main: patch.primary,
    harmony: baseLookId === 'boldExpressive' ? 'complement' : 'analogous',
    scheme,
    lookAccent: base.colors.accent,
    linkGradient: true,
    manual: [],
  });
  cloned.colors = {
    primary: derived.primary,
    secondary: derived.secondary,
    accent: derived.accent,
    background: derived.bg,
    surface: derived.surface,
    text: derived.text,
    muted: derived.textMuted,
    border: derived.border,
  };
  cloned.gradient = {
    ...cloned.gradient,
    enabled: patch.gradientEnabled ?? base.gradient.enabled,
    usedOn:
      patch.gradientEnabled ?? base.gradient.enabled
        ? ['hero', 'primaryButton']
        : [],
    stops: [
      { color: derived.heroFrom, pos: 0 },
      { color: derived.heroTo, pos: 100 },
    ],
  };
  if (patch.headingFont) cloned.typography.headingFont = patch.headingFont;
  if (patch.bodyFont) cloned.typography.bodyFont = patch.bodyFont;
  if (patch.radius !== undefined) cloned.shape.radius = patch.radius;
  return {
    id: id as LookId,
    baseLookId,
    name,
    description,
    tags,
    scheme,
    tokens: cloned,
    hoverTokens: createLookHoverTokens(cloned),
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
    'Warm ivory pages, serif headings, and generous space.',
    ['portfolio_creative', 'personal_blog', 'events_wedding', 'hospitality_travel'],
    CLEAN_MINIMAL_TOKENS,
    { primary: '#1F4D3A', headingFont: 'playfair', bodyFont: 'sourceSans3', radius: 8, scheme: 'soft' },
  ),
  makePreset(
    'techDark',
    'boldExpressive',
    'Midnight electric',
    'Deep ink backdrop with glowing azure accents.',
    ['tech_startup', 'agency_consulting', 'fitness_wellness'],
    BOLD_EXPRESSIVE_TOKENS,
    { primary: '#329DD2', headingFont: 'spaceGrotesk', bodyFont: 'inter', radius: 8, scheme: 'dark', gradientEnabled: true },
  ),
  makePreset(
    'botanicalEarth',
    'warmFriendly',
    'Botanical earth',
    'Soft sage tint with deep forest contrast.',
    ['cafe_restaurant', 'bakery_dessert', 'nonprofit_community', 'beauty_salon'],
    WARM_FRIENDLY_TOKENS,
    { primary: '#005C47', headingFont: 'fraunces', bodyFont: 'dmSans', radius: 16, scheme: 'soft' },
  ),
  makePreset(
    'boutiqueBlush',
    'warmFriendly',
    'Boutique soft',
    'Refined rose accent on gentle tinted surfaces.',
    ['beauty_salon', 'bakery_dessert', 'retail_shop', 'events_wedding'],
    WARM_FRIENDLY_TOKENS,
    { primary: '#C2185B', headingFont: 'playfair', bodyFont: 'dmSans', radius: 16, scheme: 'soft' },
  ),
  makePreset(
    'terracottaCraft',
    'boldExpressive',
    'Solar citrus',
    'Warm artisan terracotta with full-bleed hero colour.',
    ['cafe_restaurant', 'bakery_dessert', 'hospitality_travel', 'home_services_trades'],
    BOLD_EXPRESSIVE_TOKENS,
    { primary: '#B8432F', headingFont: 'fraunces', bodyFont: 'dmSans', radius: 8, scheme: 'soft', gradientEnabled: true },
  ),
  makePreset(
    'nordicSlate',
    'calmProfessional',
    'Skyline steady',
    'Clear oceanic blue with crisp architectural rhythm.',
    ['professional_services', 'real_estate', 'home_services_trades', 'health_clinic'],
    CALM_PROFESSIONAL_TOKENS,
    { primary: '#0D2B5C', headingFont: 'poppins', bodyFont: 'inter', radius: 8, scheme: 'soft' },
  ),
  makePreset(
    'clinicTeal',
    'calmProfessional',
    'Calm teal',
    'Reassuring teal tones suited to care and coaching.',
    ['health_clinic', 'education_coaching', 'fitness_wellness', 'nonprofit_community'],
    CALM_PROFESSIONAL_TOKENS,
    { primary: '#00796B', headingFont: 'dmSans', bodyFont: 'inter', radius: 8, scheme: 'light' },
  ),
  makePreset(
    'studioMonochrome',
    'cleanMinimal',
    'Noir minimal',
    'Bold obsidian canvas with stark editorial contrast.',
    ['portfolio_creative', 'agency_consulting', 'retail_shop'],
    CLEAN_MINIMAL_TOKENS,
    { primary: '#2563EB', headingFont: 'spaceGrotesk', bodyFont: 'inter', radius: 0, scheme: 'dark' },
  ),
];

export function getRecommendedLooks(businessType?: string): ExtendedStudioLook[] {
  if (!businessType) return EXTENDED_LOOKS.slice(0, 4);
  const matching = EXTENDED_LOOKS.filter((l) => l.tags.includes(businessType));
  const rest = EXTENDED_LOOKS.filter((l) => !l.tags.includes(businessType));
  return [...matching, ...rest].slice(0, 4);
}

const PALETTE_CANDIDATES_BY_TYPE: Record<string, readonly PaletteId[]> = {
  cafe_restaurant: ['coffee', 'earth', 'forestCream'],
  bakery_dessert: ['blush', 'coffee', 'earth'],
  retail_shop: ['mono', 'ocean', 'citrus'],
  portfolio_creative: ['mono', 'slate', 'midnight'],
  agency_consulting: ['ocean', 'slate', 'midnight'],
  professional_services: ['ocean', 'slate', 'forestCream'],
  health_clinic: ['ocean', 'garden', 'slate'],
  fitness_wellness: ['sunset', 'midnight', 'citrus'],
  beauty_salon: ['blush', 'lavender', 'earth'],
  education_coaching: ['ocean', 'citrus', 'lavender'],
  nonprofit_community: ['garden', 'ocean', 'earth'],
  events_wedding: ['blush', 'lavender', 'earth'],
  real_estate: ['ocean', 'slate', 'earth'],
  tech_startup: ['midnight', 'lavender', 'ocean'],
  hospitality_travel: ['ocean', 'earth', 'garden'],
  home_services_trades: ['ocean', 'citrus', 'slate'],
  personal_blog: ['mono', 'earth', 'lavender'],
  other: ['mono', 'ocean', 'forestCream'],
};

const MOOD_PALETTE_FIRST: Record<string, PaletteId> = {
  cosy: 'coffee',
  clean: 'mono',
  bold: 'sunset',
  elegant: 'blush',
  calm: 'ocean',
  playful: 'lavender',
  natural: 'garden',
  dark: 'midnight',
};

export interface SuggestedColourOption {
  id: string;
  name: string;
  hex: string;
  reason: string;
  bestPick: boolean;
}

export function getSuggestedMainColours(
  businessType?: string,
  moods: readonly string[] = [],
  explicitColours: readonly { id: string; hex: string }[] = [],
): SuggestedColourOption[] {
  const out: SuggestedColourOption[] = [];
  const seen = new Set<string>();

  if (explicitColours.length > 0) {
    const first = explicitColours[0];
    out.push({
      id: `explicit-${first.id}`,
      name: first.id,
      hex: first.hex,
      reason: `You asked for ${first.id}.`,
      bestPick: true,
    });
    seen.add(first.hex.toUpperCase());
  }

  const orderedIds: PaletteId[] = [];
  for (const m of moods) {
    const p = MOOD_PALETTE_FIRST[m];
    if (p && !orderedIds.includes(p)) orderedIds.push(p);
  }
  const typeList =
    PALETTE_CANDIDATES_BY_TYPE[businessType ?? 'other'] ??
    PALETTE_CANDIDATES_BY_TYPE.other;
  for (const p of typeList) {
    if (!orderedIds.includes(p)) orderedIds.push(p);
  }

  for (const pid of orderedIds) {
    const preset = PALETTES.find((p) => p.id === pid) ?? PALETTE_MAP[pid];
    if (!preset) continue;
    const hex = preset.colors.primary.toUpperCase();
    if (seen.has(hex)) continue;
    seen.add(hex);
    out.push({
      id: preset.id,
      name: preset.name,
      hex,
      reason:
        moods.length > 0 && MOOD_PALETTE_FIRST[moods[0]] === pid
          ? `Matches your ${moods[0]} tone.`
          : 'Suited to this kind of site.',
      bestPick: out.length === 0,
    });
    if (out.length >= 3) break;
  }

  return out;
}

const BALANCED_TYPES = new Set([
  'professional_services',
  'health_clinic',
  'real_estate',
  'education_coaching',
  'home_services_trades',
  'agency_consulting',
]);

export function getBestHarmonyForContext(
  businessType?: string,
  moods: readonly string[] = [],
): { harmony: ColourHarmony; reason: string } {
  if (moods.includes('playful') || moods.includes('bold')) {
    return { harmony: 'lively', reason: 'Stronger contrast suits a bold tone.' };
  }
  if (moods.includes('calm') || (businessType && BALANCED_TYPES.has(businessType))) {
    return { harmony: 'balanced', reason: 'A steady, balanced mix fits this field.' };
  }
  return { harmony: 'calm', reason: 'Soft, close tones feel natural and easy to read.' };
}

export function getSuggestedFontPairs(
  businessType?: string,
  moods: readonly string[] = [],
): FontPair[] {
  let order: FontPairId[] = ['modern', 'elegant', 'classic', 'techy'];
  if (
    moods.includes('cosy') ||
    moods.includes('natural') ||
    (businessType &&
      [
        'cafe_restaurant',
        'bakery_dessert',
        'beauty_salon',
        'events_wedding',
        'hospitality_travel',
        'nonprofit_community',
      ].includes(businessType))
  ) {
    order = ['elegant', 'classic', 'modern', 'techy'];
  } else if (
    moods.includes('clean') ||
    (businessType &&
      ['portfolio_creative', 'personal_blog', 'retail_shop'].includes(businessType))
  ) {
    order = ['modern', 'elegant', 'classic', 'techy'];
  } else if (
    moods.includes('bold') ||
    moods.includes('dark') ||
    (businessType && ['fitness_wellness', 'tech_startup'].includes(businessType))
  ) {
    order = ['techy', 'modern', 'elegant', 'classic'];
  } else if (moods.includes('calm') || (businessType && BALANCED_TYPES.has(businessType))) {
    order = ['modern', 'classic', 'elegant', 'techy'];
  } else if (moods.includes('elegant')) {
    order = ['classic', 'elegant', 'modern', 'techy'];
  } else if (moods.includes('playful')) {
    order = ['modern', 'techy', 'elegant', 'classic'];
  }

  return order.map((id) => FONT_PAIR_MAP[id]).filter(Boolean);
}
