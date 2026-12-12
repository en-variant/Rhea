import { describe, expect, it } from 'vitest';
import { contrast, onColor } from '@/lib/studio/contrast';
import { tokensToCssVars, tokensToDataAttrs } from '@/lib/studio/cssVars';
import { deriveTypeScale } from '@/lib/studio/derive';
import { PALETTES } from '@/lib/studio/palettes';
import { BOLD_EXPRESSIVE_TOKENS, CLEAN_MINIMAL_TOKENS } from '@/lib/studio/styles';

describe('Studio derive, contrast, palettes, and CSS vars', () => {
  it('computes type scale for base 16 and ratio 1.25', () => {
    const scale = deriveTypeScale({ baseSize: 16, scaleRatio: 1.25 });
    expect(scale.h4).toBe(20);
    expect(scale.h3).toBe(25);
    expect(scale.h2).toBe(31);
    expect(scale.h1).toBe(39);
    expect(scale.body).toBe(16);
    expect(scale.small).toBe(14);
  });

  it('computes WCAG contrast(#000000, #FFFFFF) = 21', () => {
    expect(contrast('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
  });

  it('ensures every palette passes Spec 1 section 5.2 contrast checks', () => {
    for (const palette of PALETTES) {
      const { text, background, surface, primary } = palette.colors;
      const onPrimary = onColor(primary);
      expect(contrast(text, background)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(text, surface)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(onPrimary, primary)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('maps Clean and minimal tokens to exact CSS vars and data attrs', () => {
    expect(tokensToCssVars(CLEAN_MINIMAL_TOKENS)).toEqual({
      '--d-primary': '#111827',
      '--d-secondary': '#374151',
      '--d-accent': '#EF4444',
      '--d-bg': '#FFFFFF',
      '--d-surface': '#F9FAFB',
      '--d-text': '#111827',
      '--d-muted': '#6B7280',
      '--d-border': '#E5E7EB',
      '--d-on-primary': '#FFFFFF',
      '--d-on-secondary': '#FFFFFF',
      '--d-on-accent': '#000000',
      '--d-text-muted': '#505561',
      '--d-hero-from': '#111827',
      '--d-hero-to': '#01020B',
      '--d-on-hero': '#FFFFFF',
      '--d-link': '#111827',
      '--d-footer-bg': '#12161F',
      '--d-on-footer': '#FFFFFF',
      '--d-focus': '#565265',
      '--d-font-heading': "'Inter', system-ui, sans-serif",
      '--d-font-body': "'Inter', system-ui, sans-serif",
      '--d-size-body': '16px',
      '--d-size-small': '14px',
      '--d-size-h1': '33px',
      '--d-size-h2': '28px',
      '--d-size-h3': '23px',
      '--d-size-h4': '19px',
      '--d-weight-heading': '600',
      '--d-line': '1.5',
      '--d-track-heading': '0',
      '--d-radius': '8px',
      '--d-border-w': '1px',
      '--d-shadow': '0 1px 2px rgba(0,0,0,0.06), 0 2px 8px rgba(0,0,0,0.06)',
      '--d-unit': '10.8px',
      '--d-max': '1120px',
      '--d-gradient': 'none',
    });

    expect(tokensToDataAttrs(CLEAN_MINIMAL_TOKENS)).toEqual({
      'data-btn-style': 'solid',
      'data-btn-size': 'md',
      'data-btn-upper': 'false',
      'data-btn-hover': 'darken',
      'data-input-style': 'outlined',
      'data-input-size': 'md',
      'data-header': 'plain',
      'data-sticky': 'false',
      'data-gradient-on': '',
    });
  });

  it('maps Bold and expressive tokens to exact CSS vars and data attrs', () => {
    expect(tokensToCssVars(BOLD_EXPRESSIVE_TOKENS)).toEqual({
      '--d-primary': '#C2410C',
      '--d-secondary': '#9A3412',
      '--d-accent': '#F59E0B',
      '--d-bg': '#FFF7ED',
      '--d-surface': '#FFFFFF',
      '--d-text': '#2B1B12',
      '--d-muted': '#7A6354',
      '--d-border': '#F1D9C4',
      '--d-on-primary': '#FFFFFF',
      '--d-on-secondary': '#FFFFFF',
      '--d-on-accent': '#000000',
      '--d-text-muted': '#60524D',
      '--d-hero-from': '#C2410C',
      '--d-hero-to': '#8D2A00',
      '--d-on-hero': '#FFFFFF',
      '--d-link': '#C2410C',
      '--d-footer-bg': '#1E130F',
      '--d-on-footer': '#FFFFFF',
      '--d-focus': '#A06300',
      '--d-font-heading': "'Montserrat', system-ui, sans-serif",
      '--d-font-body': "'DM Sans', system-ui, sans-serif",
      '--d-size-body': '17px',
      '--d-size-small': '15px',
      '--d-size-h1': '54px',
      '--d-size-h2': '40px',
      '--d-size-h3': '30px',
      '--d-size-h4': '23px',
      '--d-weight-heading': '800',
      '--d-line': '1.5',
      '--d-track-heading': '-0.02em',
      '--d-radius': '4px',
      '--d-border-w': '2px',
      '--d-shadow': '0 2px 4px rgba(0,0,0,0.08), 0 8px 24px rgba(0,0,0,0.10)',
      '--d-unit': '8px',
      '--d-max': '1280px',
      '--d-gradient': 'linear-gradient(135deg, #F59E0B 0%, #C2410C 100%)',
    });

    expect(tokensToDataAttrs(BOLD_EXPRESSIVE_TOKENS)).toEqual({
      'data-btn-style': 'solid',
      'data-btn-size': 'lg',
      'data-btn-upper': 'true',
      'data-btn-hover': 'lift',
      'data-input-style': 'filled',
      'data-input-size': 'lg',
      'data-header': 'solid',
      'data-sticky': 'true',
      'data-gradient-on': 'hero,primaryButton',
    });
  });
});
