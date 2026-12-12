import type { FontId } from './schema';

export type FontRole = 'heading' | 'body' | 'both';

export interface FontEntry {
  id: FontId;
  label: string;
  stack: string;
  allowedAs: FontRole;
}

export const FONTS: readonly FontEntry[] = [
  {
    id: 'fraunces',
    label: 'Fraunces',
    stack: "'Fraunces', Georgia, serif",
    allowedAs: 'heading',
  },
  {
    id: 'playfair',
    label: 'Playfair Display',
    stack: "'Playfair Display', Georgia, serif",
    allowedAs: 'heading',
  },
  {
    id: 'dmSerif',
    label: 'DM Serif Display',
    stack: "'DM Serif Display', Georgia, serif",
    allowedAs: 'heading',
  },
  {
    id: 'poppins',
    label: 'Poppins',
    stack: "'Poppins', system-ui, sans-serif",
    allowedAs: 'both',
  },
  {
    id: 'montserrat',
    label: 'Montserrat',
    stack: "'Montserrat', system-ui, sans-serif",
    allowedAs: 'heading',
  },
  {
    id: 'spaceGrotesk',
    label: 'Space Grotesk',
    stack: "'Space Grotesk', system-ui, sans-serif",
    allowedAs: 'heading',
  },
  {
    id: 'dmSans',
    label: 'DM Sans',
    stack: "'DM Sans', system-ui, sans-serif",
    allowedAs: 'both',
  },
  {
    id: 'inter',
    label: 'Inter',
    stack: "'Inter', system-ui, sans-serif",
    allowedAs: 'both',
  },
  {
    id: 'sourceSans3',
    label: 'Source Sans 3',
    stack: "'Source Sans 3', system-ui, sans-serif",
    allowedAs: 'body',
  },
  {
    id: 'lora',
    label: 'Lora',
    stack: "'Lora', Georgia, serif",
    allowedAs: 'both',
  },
  {
    id: 'systemSans',
    label: 'System sans',
    stack: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
    allowedAs: 'both',
  },
  {
    id: 'systemSerif',
    label: 'System serif',
    stack: "Georgia, 'Times New Roman', serif",
    allowedAs: 'both',
  },
] as const;

export const FONT_MAP: Record<FontId, FontEntry> = Object.fromEntries(
  FONTS.map((font) => [font.id, font]),
) as Record<FontId, FontEntry>;

export function getFontStack(id: FontId): string {
  return FONT_MAP[id].stack;
}
