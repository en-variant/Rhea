import { derivePalette, type DerivedPalette } from './color';
import { onColor } from './contrast';
import {
  deriveGradientCss,
  deriveOnColors,
  deriveShadow,
  deriveSpacingUnit,
  deriveTypeScale,
} from './derive';
import { getFontStack } from './fonts';
import type { ColorSystem, Tokens } from './schema';

export type StudioCssVars = Record<
  | '--d-primary'
  | '--d-secondary'
  | '--d-accent'
  | '--d-bg'
  | '--d-surface'
  | '--d-text'
  | '--d-muted'
  | '--d-text-muted'
  | '--d-border'
  | '--d-on-primary'
  | '--d-on-secondary'
  | '--d-on-accent'
  | '--d-hero-from'
  | '--d-hero-to'
  | '--d-on-hero'
  | '--d-link'
  | '--d-footer-bg'
  | '--d-on-footer'
  | '--d-focus'
  | '--d-font-heading'
  | '--d-font-body'
  | '--d-size-body'
  | '--d-size-small'
  | '--d-size-h1'
  | '--d-size-h2'
  | '--d-size-h3'
  | '--d-size-h4'
  | '--d-weight-heading'
  | '--d-line'
  | '--d-track-heading'
  | '--d-radius'
  | '--d-border-w'
  | '--d-shadow'
  | '--d-unit'
  | '--d-max'
  | '--d-gradient',
  string
>;

export type StudioDataAttrs = {
  'data-btn-style': string;
  'data-btn-size': string;
  'data-btn-upper': string;
  'data-btn-hover': string;
  'data-input-style': string;
  'data-input-size': string;
  'data-header': string;
  'data-sticky': string;
  'data-gradient-on': string;
};

export function tokensToCssVars(
  tokens: Tokens,
  colorSystem?: ColorSystem,
): StudioCssVars {
  const scale = deriveTypeScale(tokens.typography);
  const on = deriveOnColors(tokens.colors);
  const unit = deriveSpacingUnit(tokens.shape.density);

  const derived: DerivedPalette = derivePalette({
    main: tokens.colors.primary,
    harmony: colorSystem?.harmony ?? 'mono',
    scheme: colorSystem?.scheme ?? 'light',
    lookAccent: tokens.colors.accent,
    linkGradient: colorSystem?.linkGradient ?? true,
    manual: colorSystem?.manual ?? [],
  });

  const hasSpecTokens = tokens.harmony !== undefined;
  const linkGrad = tokens.link?.gradient ?? colorSystem?.linkGradient ?? true;
  const customBlend =
    !linkGrad &&
    tokens.gradient.enabled &&
    tokens.gradient.stops.length >= 2;
  const heroFrom =
    (customBlend || (hasSpecTokens && tokens.gradient.enabled && tokens.gradient.stops.length >= 2))
      ? tokens.gradient.stops[0].color
      : derived.heroFrom;
  const heroTo =
    (customBlend || (hasSpecTokens && tokens.gradient.enabled && tokens.gradient.stops.length >= 2))
      ? tokens.gradient.stops[tokens.gradient.stops.length - 1].color
      : derived.heroTo;
  const onHero =
    customBlend || hasSpecTokens ? onColor(heroFrom) : derived.onHero;

  return {
    '--d-primary': tokens.colors.primary,
    '--d-secondary': tokens.colors.secondary,
    '--d-accent': tokens.colors.accent,
    '--d-bg': tokens.colors.background,
    '--d-surface': tokens.colors.surface,
    '--d-text': tokens.colors.text,
    '--d-muted': tokens.colors.muted,
    '--d-text-muted': hasSpecTokens ? tokens.colors.muted : derived.textMuted,
    '--d-border': tokens.colors.border,
    '--d-on-primary': on.onPrimary,
    '--d-on-secondary': on.onSecondary,
    '--d-on-accent': on.onAccent,
    '--d-hero-from': heroFrom,
    '--d-hero-to': heroTo,
    '--d-on-hero': onHero,
    '--d-link': derived.link,
    '--d-footer-bg': derived.footerBg,
    '--d-on-footer': derived.onFooter,
    '--d-focus': derived.focus,
    '--d-font-heading': getFontStack(tokens.typography.headingFont),
    '--d-font-body': getFontStack(tokens.typography.bodyFont),
    '--d-size-body': `${scale.body}px`,
    '--d-size-small': `${scale.small}px`,
    '--d-size-h1': `${scale.h1}px`,
    '--d-size-h2': `${scale.h2}px`,
    '--d-size-h3': `${scale.h3}px`,
    '--d-size-h4': `${scale.h4}px`,
    '--d-weight-heading': String(tokens.typography.headingWeight),
    '--d-line': String(tokens.typography.lineHeight),
    '--d-track-heading': tokens.typography.headingTracking === 'tight' ? '-0.02em' : '0',
    '--d-radius': `${tokens.shape.radius}px`,
    '--d-border-w': `${tokens.shape.borderWidth}px`,
    '--d-shadow': deriveShadow(tokens.shape.shadow),
    '--d-unit': `${unit}px`,
    '--d-max': `${tokens.layout.maxWidth}px`,
    '--d-gradient': tokens.gradient.enabled ? deriveGradientCss(tokens.gradient) : 'none',
  };
}

export function tokensToDataAttrs(tokens: Tokens): StudioDataAttrs {
  return {
    'data-btn-style': tokens.buttons.style,
    'data-btn-size': tokens.buttons.size,
    'data-btn-upper': String(tokens.buttons.uppercase),
    'data-btn-hover': tokens.buttons.hover,
    'data-input-style': tokens.inputs.style,
    'data-input-size': tokens.inputs.size,
    'data-header': tokens.layout.headerStyle,
    'data-sticky': String(tokens.layout.headerSticky),
    'data-gradient-on': tokens.gradient.enabled ? tokens.gradient.usedOn.join(',') : '',
  };
}
