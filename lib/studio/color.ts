import { contrast, onColor } from './contrast';
import type { LookId } from './looks';
import { normalizeHex } from './schema';

export type HarmonyId = 'mono' | 'analogous' | 'complement' | 'triad';
export type SchemeId = 'light' | 'soft' | 'dark';

export type DerivedTokenKey =
  | 'primary'
  | 'onPrimary'
  | 'secondary'
  | 'onSecondary'
  | 'accent'
  | 'onAccent'
  | 'bg'
  | 'surface'
  | 'text'
  | 'textMuted'
  | 'border'
  | 'heroFrom'
  | 'heroTo'
  | 'onHero'
  | 'link'
  | 'footerBg'
  | 'onFooter'
  | 'focus';

export type DerivedPalette = Record<DerivedTokenKey, string>;

export interface ManualOverride {
  token: DerivedTokenKey;
  hex: string;
}

export interface Oklch {
  l: number;
  c: number;
  h: number;
}

function srgbToLinear(u: number): number {
  return u <= 0.04045 ? u / 12.92 : Math.pow((u + 0.055) / 1.055, 2.4);
}

function linearToSrgb(u: number): number {
  const clamped = Math.max(0, Math.min(1, u));
  return clamped <= 0.0031308
    ? 12.92 * clamped
    : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
}

function hexToLinearRgb(hex: string): [number, number, number] {
  const norm = normalizeHex(hex);
  if (!norm) throw new Error(`Invalid hex "${hex}"`);
  return [
    srgbToLinear(parseInt(norm.slice(1, 3), 16) / 255),
    srgbToLinear(parseInt(norm.slice(3, 5), 16) / 255),
    srgbToLinear(parseInt(norm.slice(5, 7), 16) / 255),
  ];
}

function oklchToLinearRgb(l: number, c: number, hDeg: number): [number, number, number] {
  const hRad = (hDeg * Math.PI) / 180;
  const a = c * Math.cos(hRad);
  const b = c * Math.sin(hRad);

  const l_ = l + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = l - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = l - 0.0894841775 * a - 1.291485548 * b;

  const l3 = l_ * l_ * l_;
  const m3 = m_ * m_ * m_;
  const s3 = s_ * s_ * s_;

  return [
    +4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3,
    -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3,
    -0.0041960863 * l3 - 0.7034186147 * m3 + 1.707614701 * s3,
  ];
}

function inGamut([r, g, b]: [number, number, number]): boolean {
  const eps = 1e-4;
  return r >= -eps && r <= 1 + eps && g >= -eps && g <= 1 + eps && b >= -eps && b <= 1 + eps;
}

export function hexToOklch(hex: string): Oklch {
  const [r, g, b] = hexToLinearRgb(hex);

  const l_ = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m_ = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s_ = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);

  const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
  const a = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
  const bk = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;

  const c = Math.sqrt(a * a + bk * bk);
  let h = (Math.atan2(bk, a) * 180) / Math.PI;
  if (h < 0) h += 360;
  return { l: L, c, h };
}

export function oklchToHex(l: number, c: number, h: number): string {
  const clampedL = Math.max(0, Math.min(1, l));
  const normH = ((h % 360) + 360) % 360;
  let hi = Math.max(0, c);
  let lo = 0;

  if (!inGamut(oklchToLinearRgb(clampedL, hi, normH))) {
    for (let i = 0; i < 16; i++) {
      const mid = (lo + hi) / 2;
      if (inGamut(oklchToLinearRgb(clampedL, mid, normH))) {
        lo = mid;
      } else {
        hi = mid;
      }
    }
    hi = lo;
  }

  const [r, g, b] = oklchToLinearRgb(clampedL, hi, normH);
  const toByte = (v: number) =>
    Math.round(linearToSrgb(v) * 255)
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();
  return `#${toByte(r)}${toByte(g)}${toByte(b)}`;
}

export function oklchDistance(a: Oklch, b: Oklch): number {
  const ha = (a.h * Math.PI) / 180;
  const hb = (b.h * Math.PI) / 180;
  const da = a.c * Math.cos(ha) - b.c * Math.cos(hb);
  const db = a.c * Math.sin(ha) - b.c * Math.sin(hb);
  const dl = a.l - b.l;
  return Math.sqrt(dl * dl + da * da + db * db);
}

function clampL(l: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, l));
}

export interface DerivePaletteInput {
  main: string;
  harmony: HarmonyId;
  scheme: SchemeId;
  lookAccent?: string;
  linkGradient?: boolean;
  manual?: readonly ManualOverride[];
}

export function derivePalette(input: DerivePaletteInput): DerivedPalette {
  const mainNorm = normalizeHex(input.main) ?? '#1F4D3A';
  const mainOklch = hexToOklch(mainNorm);
  const isNeutral = mainOklch.c < 0.03;
  const baseC = isNeutral ? 0.1 : Math.min(0.16, mainOklch.c);
  const accentHueFallback = input.lookAccent
    ? hexToOklch(input.lookAccent).h
    : 25;
  const baseHue = isNeutral ? accentHueFallback : mainOklch.h;

  let secHue = baseHue;
  let secC = baseC;
  let secL = clampL(mainOklch.l, 0.45, 0.65);
  let accHue = (baseHue + 30) % 360;
  const accC = baseC;
  const accL = clampL(mainOklch.l, 0.45, 0.65);

  switch (input.harmony) {
    case 'mono':
      secHue = baseHue;
      secC = mainOklch.c * 0.6;
      secL = 0.45;
      accHue = (baseHue + 30) % 360;
      break;
    case 'analogous':
      secHue = (baseHue + 30) % 360;
      accHue = (baseHue + 330) % 360;
      break;
    case 'complement':
      secHue = (baseHue + 180) % 360;
      secC = baseC * 0.8;
      accHue = (baseHue + 30) % 360;
      break;
    case 'triad':
      secHue = (baseHue + 120) % 360;
      accHue = (baseHue + 240) % 360;
      break;
  }

  const primary = mainNorm;
  const secondary = oklchToHex(secL, secC, secHue);
  const accent = oklchToHex(accL, accC, accHue);

  let bg: string;
  let surface: string;
  let text: string;
  let border: string;

  if (input.scheme === 'light') {
    bg = oklchToHex(0.985, 0.005, baseHue);
    surface = '#FFFFFF';
    text = oklchToHex(0.2, 0.02, baseHue);
    border = oklchToHex(0.88, 0.01, baseHue);
  } else if (input.scheme === 'soft') {
    bg = oklchToHex(0.96, 0.02, baseHue);
    surface = oklchToHex(0.985, 0.01, baseHue);
    text = oklchToHex(0.2, 0.02, baseHue);
    border = oklchToHex(0.88, 0.015, baseHue);
  } else {
    bg = oklchToHex(0.18, 0.02, baseHue);
    surface = oklchToHex(0.23, 0.02, baseHue);
    text = oklchToHex(0.95, 0.02, baseHue);
    border = oklchToHex(0.32, 0.02, baseHue);
  }

  // Ensure text >= 4.5 on bg and surface
  let textL = input.scheme === 'dark' ? 0.95 : 0.2;
  for (let i = 0; i < 15; i++) {
    if (contrast(text, bg) >= 4.5 && contrast(text, surface) >= 4.5) break;
    textL = input.scheme === 'dark' ? Math.min(1, textL + 0.02) : Math.max(0, textL - 0.02);
    text = oklchToHex(textL, 0.02, baseHue);
  }

  // textMuted: L 0.45 (light/soft) or 0.75 (dark), moved in 0.02 steps until >= 4.5 on bg & surface
  let mutedL = input.scheme === 'dark' ? 0.75 : 0.45;
  let textMuted = oklchToHex(mutedL, 0.02, baseHue);
  for (let i = 0; i < 20; i++) {
    if (contrast(textMuted, bg) >= 4.5 && contrast(textMuted, surface) >= 4.5) {
      break;
    }
    mutedL = input.scheme === 'dark' ? Math.min(0.98, mutedL + 0.02) : Math.max(0.05, mutedL - 0.02);
    textMuted = oklchToHex(mutedL, 0.02, baseHue);
  }

  // Hero gradient
  const manualMap = new Map<DerivedTokenKey, string>(
    (input.manual ?? []).map((m) => [m.token, m.hex]),
  );
  const linkGrad = input.linkGradient !== false;
  const heroFrom = linkGrad
    ? primary
    : (manualMap.get('heroFrom') ?? primary);

  const heroToL =
    input.harmony === 'mono'
      ? Math.max(0.08, mainOklch.l - 0.12)
      : Math.max(0.08, mainOklch.l - 0.08);
  const heroToH = input.harmony === 'mono' ? mainOklch.h : (mainOklch.h + 25) % 360;
  let heroTo = linkGrad
    ? oklchToHex(heroToL, mainOklch.c, heroToH)
    : (manualMap.get('heroTo') ?? oklchToHex(heroToL, mainOklch.c, heroToH));

  let onHero: '#FFFFFF' | '#000000' = onColor(heroFrom);
  const passesBoth = (fg: string, a: string, b: string) =>
    contrast(fg, a) >= 4.5 && contrast(fg, b) >= 4.5;

  if (!passesBoth('#FFFFFF', heroFrom, heroTo) && !passesBoth('#000000', heroFrom, heroTo)) {
    const dir = onHero === '#FFFFFF' ? -1 : 1;
    for (let step = 1; step <= 10; step++) {
      const candidateTo = oklchToHex(
        clampL(heroToL + dir * step * 0.02, 0.05, 0.95),
        mainOklch.c,
        heroToH,
      );
      if (passesBoth(onHero, heroFrom, candidateTo)) {
        heroTo = candidateTo;
        break;
      }
    }
    if (!passesBoth(onHero, heroFrom, heroTo)) {
      heroTo = heroFrom;
    }
  } else {
    onHero = passesBoth('#FFFFFF', heroFrom, heroTo) ? '#FFFFFF' : '#000000';
  }

  // link: primary moved in 0.02 L steps (up to 20) until contrast with bg >= 4.5
  let linkL = mainOklch.l;
  let link = primary;
  const linkDir = input.scheme === 'dark' ? 1 : -1;
  for (let i = 0; i <= 20; i++) {
    if (contrast(link, bg) >= 4.5) break;
    linkL = clampL(linkL + linkDir * 0.02, 0.05, 0.95);
    link = oklchToHex(linkL, mainOklch.c, mainOklch.h);
  }
  if (contrast(link, bg) < 4.5) {
    link = onColor(bg);
  }

  // footerBg & onFooter
  const footerBg = input.scheme === 'dark' ? surface : text;
  const onFooter = onColor(footerBg);

  // focus: accent adjusted to >= 3.0 against bg and surface
  let focusL = accL;
  let focus = accent;
  const focusDir = input.scheme === 'dark' ? 1 : -1;
  for (let i = 0; i <= 20; i++) {
    if (contrast(focus, bg) >= 3.0 && contrast(focus, surface) >= 3.0) break;
    focusL = clampL(focusL + focusDir * 0.02, 0.05, 0.95);
    focus = oklchToHex(focusL, accC, accHue);
  }
  if (contrast(focus, bg) < 3.0 || contrast(focus, surface) < 3.0) {
    focus = onColor(bg);
  }

  const derived: DerivedPalette = {
    primary,
    onPrimary: onColor(primary),
    secondary,
    onSecondary: onColor(secondary),
    accent,
    onAccent: onColor(accent),
    bg,
    surface,
    text,
    textMuted,
    border,
    heroFrom,
    heroTo,
    onHero,
    link,
    footerBg,
    onFooter,
    focus,
  };

  for (const ov of input.manual ?? []) {
    derived[ov.token] = ov.hex;
  }

  // Keep on-colors synchronized when bg/primary/secondary/accent are manually overridden unless explicitly overridden
  if (manualMap.has('primary') && !manualMap.has('onPrimary')) {
    derived.onPrimary = onColor(derived.primary);
  }
  if (manualMap.has('secondary') && !manualMap.has('onSecondary')) {
    derived.onSecondary = onColor(derived.secondary);
  }
  if (manualMap.has('accent') && !manualMap.has('onAccent')) {
    derived.onAccent = onColor(derived.accent);
  }

  return derived;
}

export interface PaletteContrastFailure {
  check: string;
  ratio: number;
  required: number;
}

export function checkDerivedContrast(p: DerivedPalette): PaletteContrastFailure[] {
  const checks: Array<{ check: string; a: string; b: string; min: number }> = [
    { check: 'text on bg', a: p.text, b: p.bg, min: 4.5 },
    { check: 'text on surface', a: p.text, b: p.surface, min: 4.5 },
    { check: 'textMuted on bg', a: p.textMuted, b: p.bg, min: 4.5 },
    { check: 'textMuted on surface', a: p.textMuted, b: p.surface, min: 4.5 },
    { check: 'onPrimary on primary', a: p.onPrimary, b: p.primary, min: 4.5 },
    { check: 'onSecondary on secondary', a: p.onSecondary, b: p.secondary, min: 4.5 },
    { check: 'onAccent on accent', a: p.onAccent, b: p.accent, min: 4.5 },
    { check: 'onHero on heroFrom', a: p.onHero, b: p.heroFrom, min: 4.5 },
    { check: 'onHero on heroTo', a: p.onHero, b: p.heroTo, min: 4.5 },
    { check: 'link on bg', a: p.link, b: p.bg, min: 4.5 },
    { check: 'focus on bg', a: p.focus, b: p.bg, min: 3.0 },
    { check: 'focus on surface', a: p.focus, b: p.surface, min: 3.0 },
  ];

  const failures: PaletteContrastFailure[] = [];
  for (const c of checks) {
    const ratio = contrast(c.a, c.b);
    if (ratio < c.min) {
      failures.push({ check: c.check, ratio, required: c.min });
    }
  }
  return failures;
}

const LOOK_PREFERENCES: Record<LookId, { harmony: HarmonyId; scheme: SchemeId }> = {
  cleanMinimal: { harmony: 'mono', scheme: 'light' },
  boldExpressive: { harmony: 'complement', scheme: 'light' },
  warmFriendly: { harmony: 'analogous', scheme: 'soft' },
  calmProfessional: { harmony: 'mono', scheme: 'light' },
};

const HARMONIES: readonly HarmonyId[] = ['analogous', 'mono', 'complement', 'triad'];
const SCHEMES: readonly SchemeId[] = ['light', 'soft', 'dark'];

export interface MatchCandidate {
  harmony: HarmonyId;
  scheme: SchemeId;
  score: number;
  palette: DerivedPalette;
  reason: string;
}

export function scoreMatchCombinations(
  main: string,
  lookId: LookId,
): MatchCandidate[] {
  const lookPref = LOOK_PREFERENCES[lookId];
  const candidates: MatchCandidate[] = [];

  for (const harmony of HARMONIES) {
    for (const scheme of SCHEMES) {
      const palette = derivePalette({ main, harmony, scheme });
      if (checkDerivedContrast(palette).length > 0) continue;

      let score = 0;
      if (harmony === lookPref.harmony) score += 3;
      if (scheme === lookPref.scheme) score += 2;
      const dist = oklchDistance(
        hexToOklch(palette.secondary),
        hexToOklch(palette.accent),
      );
      if (dist * 100 > 12) score += 1;
      if (scheme === 'dark' && hexToOklch(palette.bg).c > 0.03) score -= 2;

      const harmonyWords: Record<HarmonyId, string> = {
        analogous: 'neighbour colour',
        mono: 'single-hue palette',
        complement: 'contrasting accent',
        triad: 'balanced three-way accent',
      };
      const schemeWords: Record<SchemeId, string> = {
        light: 'bright white background',
        soft: 'soft tinted background',
        dark: 'dark background',
      };

      candidates.push({
        harmony,
        scheme,
        score,
        palette,
        reason: `Matched to your colour with a ${harmonyWords[harmony]} and a ${schemeWords[scheme]}.`,
      });
    }
  }

  // Stable sort by score desc; ties follow HARMONIES then SCHEMES order
  return candidates.sort((a, b) => b.score - a.score);
}
