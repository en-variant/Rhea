import { z } from 'zod';
import type { DesignLevel, Hours } from './freelancer-estimate';
import type { inspectBrief } from './freelancer';

export const SECTION_IDS = ['hero', 'cards', 'gallery', 'contact'] as const;
const sectionSchema = z.enum(SECTION_IDS);
export type SectionId = z.infer<typeof sectionSchema>;
export const visualSchema = z.object({
  sections: z.array(sectionSchema).max(4).refine(items => items.includes('hero') && new Set(items).size === items.length),
  nav: z.enum(['classic', 'centered', 'floating']),
  cards: z.enum(['list', 'grid', 'feature']),
  gallery: z.enum(['grid', 'mosaic']),
  contact: z.enum(['inline', 'split']),
  footer: z.enum(['simple', 'columns']),
  button: z.enum(['solid', 'outline', 'pill']),
  surface: z.enum(['flat', 'gradient', 'glass']),
  depth: z.enum(['none', 'soft', 'bold']),
  spacing: z.enum(['compact', 'balanced', 'airy']),
  effect: z.enum(['none', 'lift', 'fade', 'slide']),
  accent: z.string().regex(/^#[0-9a-fA-F]{6}$/).nullable(),
});
export type Visual = z.infer<typeof visualSchema>;
export const proposalSchema = z.object({
  title: z.string().max(80), headline: z.string().max(160),
  palette: z.enum(['forest','ocean','ink','sand']), layout: z.enum(['split','center','editorial']),
  serif: z.boolean(), rounded: z.boolean(), motion: z.boolean(),
  visual: visualSchema.optional(), // old Phase 4 proposals remain valid
});
export type Proposal = z.infer<typeof proposalSchema>;
export type StudioProposal = Proposal & { visual: Visual };
export type DesignContext = {
  sections: SectionId[];
  hero?: Proposal['layout'];
  nav?: Visual['nav'];
  palette?: Proposal['palette'];
  accent?: string;
  noMotion: boolean;
  pages: string[];
  evidence: { label: string; value: string }[];
};

export function designContext(view: ReturnType<typeof inspectBrief>): DesignContext {
  const confirmed = view.requirements.filter(item => item.label === 'confirmed');
  const get = (id: string) => confirmed.find(item => item.topicId === id);
  const value = (id: string) => {
    const item = get(id);
    return item?.answer?.value ?? item?.quote?.text ?? item?.value ?? '';
  };
  const positive = (id: string) => !!get(id) && !/\b(?:no|without|not|don't|do not)\b/i.test(value(id)) && !/\b(?:do not want|does not want|explicitly excludes|negated)\b/i.test(get(id)?.reason ?? '');
  const pages = [...new Set((value('pages').match(/\b(home|about|services|work|contact|portfolio|blog|gallery|shop)\b/gi) ?? []).map(name => name[0].toUpperCase() + name.slice(1).toLowerCase()))].slice(0, 6);
  const sections: SectionId[] = ['hero'];
  if (positive('blog') || positive('payments_shop') || /\b(services|work|portfolio|blog|shop)\b/i.test(value('pages'))) sections.push('cards');
  if (/\bgallery\b/i.test(value('pages'))) sections.push('gallery');
  if (positive('contact_form')) sections.push('contact');
  const hero = get('hero');
  const menu = get('menu');
  const style = get('visual_style');
  const color = value('visual_style').match(/#[0-9a-fA-F]{6}\b/)?.[0];
  const evidence = confirmed.filter(item => ['pages', 'menu', 'hero', 'visual_style', 'contact_form', 'blog', 'payments_shop'].includes(item.topicId))
    .map(item => ({ label: item.topic, value: value(item.topicId) })).filter(item => item.value);
  return {
    sections, pages: pages.length ? pages : ['Home'],
    hero: hero?.option?.preview?.props.variant === 'image' || hero?.option?.preview?.props.image === true ? 'split' :
      hero?.option?.id === 'A' ? 'center' : hero?.option?.id === 'B' ? 'split' : undefined,
    nav: menu?.option?.id === 'A' ? 'classic' : undefined,
    palette: style?.option?.id === 'A' ? 'sand' : style?.option?.id === 'B' ? 'ink' : undefined,
    accent: color,
    noMotion: /\b(?:no|without|not|avoid)\s+(?:any\s+)?animations?\b/i.test(value('visual_style')),
    evidence,
  };
}

export function preset(level: DesignLevel, context?: DesignContext): StudioProposal {
  return {
    title: 'Studio North', headline: 'Make an impression.',
    palette: context?.palette ?? (level === 2 ? 'ink' : level === 1 ? 'sand' : 'forest'),
    layout: context?.hero ?? (level === 2 ? 'editorial' : level === 1 ? 'split' : 'center'),
    serif: level > 0, rounded: level > 0, motion: level === 2 && !context?.noMotion,
    visual: {
      sections: [...(context?.sections ?? ['hero'] as SectionId[])],
      nav: context?.nav ?? (level === 2 ? 'floating' : 'classic'),
      cards: level === 2 ? 'feature' : level === 1 ? 'grid' : 'list',
      gallery: level === 2 ? 'mosaic' : 'grid', contact: level === 2 ? 'split' : 'inline',
      footer: level === 2 ? 'columns' : 'simple',
      button: level > 0 ? 'pill' : 'solid', surface: level === 2 ? 'gradient' : 'flat',
      depth: level === 2 ? 'bold' : level === 1 ? 'soft' : 'none',
      spacing: level > 0 ? 'airy' : 'balanced', effect: level === 2 && !context?.noMotion ? 'lift' : 'none',
      accent: context?.accent ?? null,
    },
  };
}

// Keep optional visual data on old records, migrating legacy motion and styling.
export function resolveProposal(value: Proposal | undefined, level: DesignLevel, context?: DesignContext): StudioProposal {
  const defaults = preset(level, context);
  if (!value) return defaults;
  return { ...defaults, ...value, visual: value.visual ?? { ...defaults.visual, effect: value.motion ? 'lift' : 'none' } };
}

export const LABELS = {
  nav: 'Navigation', layout: 'Hero', cards: 'Cards', gallery: 'Gallery', contact: 'Contact', footer: 'Footer',
  button: 'Buttons', surface: 'Surface', depth: 'Shadows', spacing: 'Spacing', effect: 'Motion',
  palette: 'Palette', serif: 'Typography', rounded: 'Corner style', accent: 'Custom colour',
} as const;
export type PricedKey = keyof typeof LABELS;
export type Enhancement = { label: string; hours: Hours; key: string };
type ValueCosts = Record<string, number>;
// Illustrative incremental build effort: units of 0.5–1 hour above the tier allowance.
// Alternatives within the same complexity have the same cost; simpler variants get no tier refund.
const weights: Record<PricedKey, ValueCosts> = {
  nav: { classic: 0, centered: 1, floating: 2 },
  layout: { center: 0, split: 1, editorial: 3 },
  cards: { list: 0, grid: 1, feature: 2 },
  gallery: { grid: 0, mosaic: 2 },
  contact: { inline: 0, split: 1 },
  footer: { simple: 0, columns: 1 },
  button: { solid: 0, outline: 0, pill: 1 },
  surface: { flat: 0, gradient: 1, glass: 2 },
  depth: { none: 0, soft: 1, bold: 2 },
  spacing: { compact: 0, balanced: 0, airy: 1 },
  effect: { none: 0, lift: 1, fade: 2, slide: 2 },
  palette: { forest: 0, ocean: 0, ink: 1, sand: 0 },
  serif: { false: 0, true: 1 },
  rounded: { false: 0, true: 1 },
  accent: { null: 0, custom: 1 },
};
const sectionCost: Record<SectionId, Hours> = { hero: [0, 0], cards: [1, 2], gallery: [1.5, 3], contact: [1, 2] };
function keyValue(proposal: StudioProposal, key: PricedKey): string {
  if (key === 'accent') return proposal.visual.accent ? 'custom' : 'null';
  return String(key in proposal.visual ? proposal.visual[key as keyof Visual] : proposal[key as keyof StudioProposal]);
}

export function enhancementBreakdown(value: Proposal, level: DesignLevel, context?: DesignContext): Enhancement[] {
  const design = resolveProposal(value, level, context);
  const base = preset(level, context);
  const changes: Enhancement[] = [];
  for (const section of design.visual.sections) {
    if (!base.visual.sections.includes(section)) changes.push({ key: 'section-' + section, label: 'Add ' + LABELS[section === 'hero' ? 'layout' : section].toLowerCase() + ' section', hours: sectionCost[section] });
  }
  for (const key of Object.keys(weights) as PricedKey[]) {
    if (['cards', 'gallery', 'contact'].includes(key) && !design.visual.sections.includes(key as SectionId)) continue;
    const diff = Math.max(0, (weights[key][keyValue(design, key)] ?? 0) - (weights[key][keyValue(base, key)] ?? 0));
    if (diff) changes.push({ key, label: LABELS[key] + ': ' + (key === 'accent' ? 'custom colour' : key === 'serif' ? 'editorial' : key === 'rounded' ? 'rounded' : keyValue(design, key)), hours: [diff * 0.5, diff] });
  }
  return changes;
}

export function enhancementHours(value: Proposal, level: DesignLevel, context?: DesignContext): Hours {
  return enhancementBreakdown(value, level, context).reduce<Hours>((total, row) => [total[0] + row.hours[0], total[1] + row.hours[1]], [0, 0]);
}
