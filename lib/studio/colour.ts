import { contrast } from './contrast';
import { normalizeHex, type Colors, type GradientStop } from './schema';

export type ColourHarmony = 'calm' | 'lively' | 'balanced';
export type ColourScheme = 'light' | 'dark';

export interface HslColor {
  h: number;
  s: number;
  l: number;
}

export interface GeneratedPalette {
  colors: Colors;
  gradientStops: [GradientStop, GradientStop];
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function wrapHue(h: number): number {
  const mod = h % 360;
  return mod < 0 ? mod + 360 : mod;
}

export function hexToHsl(hex: string): HslColor {
  const norm = normalizeHex(hex);
  if (!norm) {
    throw new Error(`Invalid hex colour "${hex}".`);
  }
  const r = parseInt(norm.slice(1, 3), 16) / 255;
  const g = parseInt(norm.slice(3, 5), 16) / 255;
  const b = parseInt(norm.slice(5, 7), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  const l = (max + min) / 2;

  if (d === 0) {
    return { h: 0, s: 0, l };
  }

  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) {
    h = (g - b) / d + (g < b ? 6 : 0);
  } else if (max === g) {
    h = (b - r) / d + 2;
  } else {
    h = (r - g) / d + 4;
  }
  h *= 60;

  return { h: wrapHue(h), s, l };
}

export function hslToHex(h: number, s: number, l: number): string {
  const hue = wrapHue(h) / 360;
  const sat = clamp(s, 0, 1);
  const lig = clamp(l, 0, 1);

  if (sat === 0) {
    const v = Math.round(lig * 255)
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();
    return `#${v}${v}${v}`;
  }

  const hue2rgb = (p: number, q: number, t: number): number => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };

  const q = lig < 0.5 ? lig * (1 + sat) : lig + sat - lig * sat;
  const p = 2 * lig - q;
  const r = hue2rgb(p, q, hue + 1 / 3);
  const g = hue2rgb(p, q, hue);
  const b = hue2rgb(p, q, hue - 1 / 3);

  const toHex = (v: number) =>
    Math.round(clamp(v, 0, 1) * 255)
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();

  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function generatePalette(
  primaryHex: string,
  harmony: ColourHarmony = 'calm',
  scheme: ColourScheme = 'light',
): GeneratedPalette {
  const primary = normalizeHex(primaryHex);
  if (!primary) {
    throw new Error(`Invalid hex colour "${primaryHex}".`);
  }

  const { h, s, l } = hexToHsl(primary);
  const sb = clamp(s, 0.3, 0.85);

  const secHueOffset = harmony === 'balanced' ? -20 : 20;
  const secL = clamp(l > 0.3 ? l - 0.1 : l + 0.12, 0.18, 0.7);
  const secondary = hslToHex(h + secHueOffset, sb * 0.9, secL);

  const accHueOffset =
    harmony === 'calm' ? 40 : harmony === 'lively' ? 180 : 150;
  const accL = scheme === 'dark' ? 0.6 : 0.52;
  const accent = hslToHex(h + accHueOffset, clamp(sb + 0.1, 0.45, 0.85), accL);

  const background =
    scheme === 'dark'
      ? hslToHex(h, 0.3, 0.08)
      : hslToHex(h, clamp(sb * 0.45, 0.1, 0.3), 0.97);
  const surface =
    scheme === 'dark' ? hslToHex(h, 0.25, 0.13) : '#FFFFFF';
  const border =
    scheme === 'dark' ? hslToHex(h, 0.2, 0.24) : hslToHex(h, 0.18, 0.86);

  const stepDir = scheme === 'dark' ? 0.02 : -0.02;

  let textL = scheme === 'dark' ? 0.95 : 0.12;
  const textS = scheme === 'dark' ? 0.2 : 0.25;
  let text = hslToHex(h, textS, textL);
  for (let i = 0; i < 10 && contrast(text, background) < 7; i++) {
    textL = clamp(textL + stepDir, 0, 1);
    text = hslToHex(h, textS, textL);
  }

  let mutedL = scheme === 'dark' ? 0.68 : 0.4;
  const mutedS = 0.12;
  let muted = hslToHex(h, mutedS, mutedL);
  for (
    let i = 0;
    i < 10 &&
    (contrast(muted, background) < 4.5 || contrast(muted, surface) < 4.5);
    i++
  ) {
    mutedL = clamp(mutedL + stepDir, 0, 1);
    muted = hslToHex(h, mutedS, mutedL);
  }

  const stopHueOffset =
    harmony === 'calm' ? 25 : harmony === 'lively' ? 35 : -25;
  const stopEnd = hslToHex(
    h + stopHueOffset,
    clamp(sb, 0.4, 0.85),
    clamp(l - 0.06, 0.2, 0.6),
  );

  return {
    colors: {
      primary,
      secondary,
      accent,
      background,
      surface,
      text,
      muted,
      border,
    },
    gradientStops: [
      { color: primary, pos: 0 },
      { color: stopEnd, pos: 100 },
    ],
  };
}
