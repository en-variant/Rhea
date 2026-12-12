import { normalizeHex } from './schema';

function parseRgb(hex: string): [number, number, number] {
  const normalized = normalizeHex(hex);
  if (!normalized) {
    throw new Error(`Invalid hex colour: "${hex}"`);
  }
  const r = parseInt(normalized.slice(1, 3), 16) / 255;
  const g = parseInt(normalized.slice(3, 5), 16) / 255;
  const b = parseInt(normalized.slice(5, 7), 16) / 255;
  return [r, g, b];
}

function linearize(channel: number): number {
  return channel <= 0.03928
    ? channel / 12.92
    : Math.pow((channel + 0.055) / 1.055, 2.4);
}

/** WCAG 2.x relative luminance in [0, 1]. */
export function relativeLuminance(hex: string): number {
  const [r, g, b] = parseRgb(hex);
  return (
    0.2126 * linearize(r) +
    0.7152 * linearize(g) +
    0.0722 * linearize(b)
  );
}

/** WCAG 2.x contrast ratio between two hex colours in [1, 21]. */
export function contrast(a: string, b: string): number {
  const l1 = relativeLuminance(a);
  const l2 = relativeLuminance(b);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/** Return whichever of #FFFFFF and #000000 has higher contrast against bg (Spec 4 0.1). */
export function onColor(bg: string): '#FFFFFF' | '#000000' {
  const whiteContrast = contrast('#FFFFFF', bg);
  const blackContrast = contrast('#000000', bg);
  return whiteContrast >= blackContrast ? '#FFFFFF' : '#000000';
}
