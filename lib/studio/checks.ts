import type { Answer } from '@/lib/schemas';
import { compareDesignToAnswers, type Mismatch } from './compare';
import { contrast, onColor } from './contrast';
import { deriveTypeScale } from './derive';
import type { Block, DesignDoc } from './schema';

export interface ContrastIssue {
  pair: string;
  ratio: number;
  required: number;
  infoOnly?: boolean;
}

export interface SmallTextIssue {
  token: string;
  size: number;
}

export interface TextLimitIssue {
  pageId: string;
  blockId: string;
  prop: string;
  length: number;
  max: number;
}

export interface DesignCheckReport {
  contrastProblems: ContrastIssue[];
  smallText: SmallTextIssue[];
  unfilledSockets: DesignDoc['sockets'];
  mismatches: Mismatch[];
  textLimitsReached: TextLimitIssue[];
}

export function repairContrastColors(
  colors: DesignDoc['tokens']['colors'],
  issues: ContrastIssue[],
): DesignDoc['tokens']['colors'] {
  const next = { ...colors };
  const readableColor = (background: string) =>
    contrast('#000000', background) >= contrast('#FFFFFF', background)
      ? '#000000'
      : '#FFFFFF';
  const safeBrandColor = '#1F4D3A';

  if (
    issues.some(
      (issue) =>
        issue.pair === 'text on background' || issue.pair === 'text on surface',
    )
  ) {
    const backgrounds = [
      ...(issues.some((issue) => issue.pair === 'text on background')
        ? [next.background]
        : []),
      ...(issues.some((issue) => issue.pair === 'text on surface')
        ? [next.surface]
        : []),
    ];
    next.text =
      Math.min(...backgrounds.map((background) => contrast('#000000', background))) >=
      Math.min(...backgrounds.map((background) => contrast('#FFFFFF', background)))
        ? '#000000'
        : '#FFFFFF';
    if (contrast(next.text, next.surface) < 4.5) {
      next.surface = next.text === '#000000' ? '#FFFFFF' : '#141414';
    }
    if (contrast(next.text, next.background) < 4.5) {
      next.background = next.text === '#000000' ? '#FFFFFF' : '#111111';
    }
  }

  for (const issue of issues) {
    switch (issue.pair) {
      case 'text on background':
      case 'text on surface':
        break;
      case 'muted on background':
        next.muted = readableColor(next.background);
        break;
      case 'onPrimary on primary':
        next.primary = safeBrandColor;
        break;
      case 'onAccent on accent':
        next.accent = safeBrandColor;
        break;
      case 'border on background':
        next.border =
          contrast(safeBrandColor, next.background) >=
          contrast('#FFFFFF', next.background)
            ? safeBrandColor
            : '#FFFFFF';
        break;
    }
  }

  return next;
}

const PROP_MAX_LENGTHS: Partial<Record<Block['type'], Record<string, number>>> = {
  header: { siteName: 30, ctaLabel: 20 },
  hero: { headline: 80, subtext: 200, primaryLabel: 24, secondaryLabel: 24 },
  text: { heading: 60, body: 600 },
  features: { heading: 60 },
  contactForm: { heading: 60, submitLabel: 20 },
  loginForm: { heading: 40, submitLabel: 20, altLabel: 30 },
  footer: { siteName: 30, copyright: 60 },
  registerForm: { heading: 40, submitLabel: 20 },
  newsletter: { heading: 60, buttonLabel: 20 },
  ctaBanner: { heading: 80, subtext: 160, buttonLabel: 24 },
  gallery: { heading: 60 },
  blogList: { heading: 60 },
  shopGrid: { heading: 60, buttonLabel: 24 },
};

export function checkContrast(doc: DesignDoc): ContrastIssue[] {
  const { colors, gradient } = doc.tokens;
  const issues: ContrastIssue[] = [];

  const pairs: Array<{ pair: string; a: string; b: string; min: number; infoOnly?: boolean }> = [
    { pair: 'text on background', a: colors.text, b: colors.background, min: 4.5 },
    { pair: 'text on surface', a: colors.text, b: colors.surface, min: 4.5 },
    { pair: 'onPrimary on primary', a: onColor(colors.primary), b: colors.primary, min: 4.5 },
    { pair: 'onAccent on accent', a: onColor(colors.accent), b: colors.accent, min: 4.5 },
    { pair: 'muted on background', a: colors.muted, b: colors.background, min: 4.5 },
    { pair: 'border on background', a: colors.border, b: colors.background, min: 1.5, infoOnly: true },
  ];

  for (const item of pairs) {
    const ratio = contrast(item.a, item.b);
    if (ratio < item.min) {
      issues.push({
        pair: item.pair,
        ratio,
        required: item.min,
        ...(item.infoOnly ? { infoOnly: true } : {}),
      });
    }
  }

  if (gradient.enabled && gradient.stops.length > 0) {
    const derivedText = onColor(gradient.stops[0].color);
    gradient.stops.forEach((stop, i) => {
      const ratio = contrast(derivedText, stop.color);
      if (ratio < 4.5) {
        issues.push({
          pair: `gradient stop ${i + 1}`,
          ratio,
          required: 4.5,
        });
      }
    });
  }

  return issues;
}

export function checkSmallText(doc: DesignDoc): SmallTextIssue[] {
  const scale = deriveTypeScale(doc.tokens.typography);
  const issues: SmallTextIssue[] = [];
  if (scale.small < 14) {
    issues.push({ token: 'small', size: scale.small });
  }
  if (scale.body < 14) {
    issues.push({ token: 'body', size: scale.body });
  }
  return issues;
}

export function checkTextLimits(doc: DesignDoc): TextLimitIssue[] {
  const issues: TextLimitIssue[] = [];
  for (const page of doc.pages) {
    for (const block of page.blocks) {
      const limits = PROP_MAX_LENGTHS[block.type];
      for (const [prop, max] of Object.entries(limits ?? {})) {
        const val = (block.props as Record<string, unknown>)[prop];
        if (typeof val === 'string' && val.length >= max) {
          issues.push({
            pageId: page.id,
            blockId: block.id,
            prop,
            length: val.length,
            max,
          });
        }
      }
      if (block.type === 'features') {
        block.props.items.forEach((item, idx) => {
          if (item.title.length >= 30) {
            issues.push({
              pageId: page.id,
              blockId: block.id,
              prop: `items[${idx}].title`,
              length: item.title.length,
              max: 30,
            });
          }
          if (item.text.length >= 100) {
            issues.push({
              pageId: page.id,
              blockId: block.id,
              prop: `items[${idx}].text`,
              length: item.text.length,
              max: 100,
            });
          }
        });
      }
    }
  }
  return issues;
}

export function runDesignChecks(
  doc: DesignDoc,
  answers: Answer[],
): DesignCheckReport {
  const ignored = new Set(doc.ignoredMismatches);
  const mismatches = compareDesignToAnswers(doc, answers).filter(
    (m) => !ignored.has(`${m.topicId}:${m.kind}`),
  );

  return {
    contrastProblems: checkContrast(doc),
    smallText: checkSmallText(doc),
    unfilledSockets: doc.sockets,
    mismatches,
    textLimitsReached: checkTextLimits(doc),
  };
}
