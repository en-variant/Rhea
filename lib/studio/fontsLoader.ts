import {
  DM_Serif_Display,
  Inter,
  Lora,
  Montserrat,
  Playfair_Display,
  Poppins,
  Source_Sans_3,
  Space_Grotesk,
} from 'next/font/google';
import { FONT_MAP } from './fonts';
import type { FontId } from './schema';

const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-studio-playfair',
  display: 'swap',
  preload: false,
});

const dmSerif = DM_Serif_Display({
  subsets: ['latin'],
  weight: ['400'],
  variable: '--font-studio-dm-serif',
  display: 'swap',
  preload: false,
});

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-studio-poppins',
  display: 'swap',
  preload: false,
});

const montserrat = Montserrat({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-studio-montserrat',
  display: 'swap',
  preload: false,
});

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-studio-space-grotesk',
  display: 'swap',
  preload: false,
});

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-studio-inter',
  display: 'swap',
  preload: false,
});

const sourceSans3 = Source_Sans_3({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-studio-source-sans-3',
  display: 'swap',
  preload: false,
});

const lora = Lora({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-studio-lora',
  display: 'swap',
  preload: false,
});

export const STUDIO_FONT_VARIABLES_CLASS = [
  playfair.variable,
  dmSerif.variable,
  poppins.variable,
  montserrat.variable,
  spaceGrotesk.variable,
  inter.variable,
  sourceSans3.variable,
  lora.variable,
].join(' ');

/** Maps FontId to a CSS font-family stack using loaded CSS variables (reusing app's Fraunces & DM Sans). */
export const STUDIO_FONT_STACKS: Record<FontId, string> = {
  fraunces: 'var(--font-fraunces), Georgia, serif',
  playfair: 'var(--font-studio-playfair), Georgia, serif',
  dmSerif: 'var(--font-studio-dm-serif), Georgia, serif',
  poppins: 'var(--font-studio-poppins), system-ui, sans-serif',
  montserrat: 'var(--font-studio-montserrat), system-ui, sans-serif',
  spaceGrotesk: 'var(--font-studio-space-grotesk), system-ui, sans-serif',
  dmSans: 'var(--font-dm-sans), system-ui, sans-serif',
  inter: 'var(--font-studio-inter), system-ui, sans-serif',
  sourceSans3: 'var(--font-studio-source-sans-3), system-ui, sans-serif',
  lora: 'var(--font-studio-lora), Georgia, serif',
  systemSans: FONT_MAP.systemSans.stack,
  systemSerif: FONT_MAP.systemSerif.stack,
};
