import { BLOCK_CATALOG_MAP } from './blocks';
import type { Answer } from '@/lib/schemas';
import { compareDesignToAnswers } from './compare';
import { tokensToCssVars } from './cssVars';
import { deriveGradientCss, deriveTypeScale } from './derive';
import { FONT_MAP } from './fonts';
import { parseDesignDoc, type DesignDoc, type Tokens } from './schema';

export function generateDesignJson(doc: DesignDoc): string {
  const parsed = parseDesignDoc(doc);
  if (!parsed.ok) {
    throw new Error(parsed.errors[0] ?? 'Invalid design document.');
  }
  return `${JSON.stringify(parsed.doc, null, 2)}\n`;
}

const CSS_VAR_COMMENTS: Record<string, string> = {
  '--d-primary': 'Primary brand colour',
  '--d-secondary': 'Secondary brand colour',
  '--d-accent': 'Accent colour',
  '--d-bg': 'Page background colour',
  '--d-surface': 'Card and surface colour',
  '--d-text': 'Main body text colour',
  '--d-muted': 'Muted text colour',
  '--d-border': 'Border colour',
  '--d-on-primary': 'Derived text on primary',
  '--d-on-secondary': 'Derived text on secondary',
  '--d-on-accent': 'Derived text on accent',
  '--d-font-heading': 'Heading font stack',
  '--d-font-body': 'Body font stack',
  '--d-size-body': 'Base body size',
  '--d-size-small': 'Small text size',
  '--d-size-h1': 'Heading 1 size',
  '--d-size-h2': 'Heading 2 size',
  '--d-size-h3': 'Heading 3 size',
  '--d-size-h4': 'Heading 4 size',
  '--d-weight-heading': 'Heading font weight',
  '--d-line': 'Body line height',
  '--d-track-heading': 'Heading letter spacing',
  '--d-radius': 'Corner radius',
  '--d-border-w': 'Border width',
  '--d-shadow': 'Elevation shadow',
  '--d-unit': 'Spacing base unit',
  '--d-max': 'Content max width',
  '--d-gradient': 'Active gradient or none',
};

export function generateTokensCss(tokens: Tokens): string {
  const vars = tokensToCssVars(tokens);
  const lines = Object.entries(vars).map(([key, value]) => {
    const comment = CSS_VAR_COMMENTS[key];
    return comment
      ? `  ${key}: ${value}; /* ${comment} */`
      : `  ${key}: ${value};`;
  });
  return `:root {\n${lines.join('\n')}\n}\n`;
}

const TOUCHED_LABELS: Record<keyof DesignDoc['touched'], string> = {
  colors: 'Colours',
  gradient: 'Gradient',
  typography: 'Typography',
  shape: 'Shape and spacing',
  buttons: 'Buttons',
  inputs: 'Forms',
  layout: 'Layout',
};

export function generateDesignSummaryMd(
  doc: DesignDoc,
  answers: Answer[],
): string {
  const { tokens } = doc;
  const scale = deriveTypeScale(tokens.typography);
  const headingLabel = FONT_MAP[tokens.typography.headingFont].label;
  const bodyLabel = FONT_MAP[tokens.typography.bodyFont].label;

  const lines: string[] = [
    '# Visual direction (designed by the client)',
    '',
    'Design reference made by the client. Your freelancer builds the final site.',
    '',
    '## Colours',
    `- Primary: ${tokens.colors.primary}`,
    `- Secondary: ${tokens.colors.secondary}`,
    `- Accent: ${tokens.colors.accent}`,
    `- Background: ${tokens.colors.background}`,
    `- Surface: ${tokens.colors.surface}`,
    `- Text: ${tokens.colors.text}`,
    `- Muted: ${tokens.colors.muted}`,
    `- Border: ${tokens.colors.border}`,
    '',
  ];

  if (tokens.gradient.enabled) {
    lines.push(
      '## Gradient',
      `- ${deriveGradientCss(tokens.gradient)}`,
      `- Used on: ${tokens.gradient.usedOn.length > 0 ? tokens.gradient.usedOn.join(', ') : 'none'}`,
      '',
    );
  }

  lines.push(
    '## Typography',
    `- Heading font: ${headingLabel} (weight ${tokens.typography.headingWeight}, tracking ${tokens.typography.headingTracking})`,
    `- Body font: ${bodyLabel} (line height ${tokens.typography.lineHeight})`,
    `- Sizes: H1 ${scale.h1}px, H2 ${scale.h2}px, H3 ${scale.h3}px, H4 ${scale.h4}px, Body ${scale.body}px, Small ${scale.small}px`,
    '',
    '## Shape, buttons and forms',
    `- Shape: radius ${tokens.shape.radius}px, border ${tokens.shape.borderWidth}px, shadow ${tokens.shape.shadow}, density ${tokens.shape.density}`,
    `- Buttons: ${tokens.buttons.style}, ${tokens.buttons.size}, ${tokens.buttons.uppercase ? 'uppercase' : 'sentence case'}, hover ${tokens.buttons.hover}`,
    `- Forms: ${tokens.inputs.style}, ${tokens.inputs.size}`,
    `- Layout: header ${tokens.layout.headerStyle}${tokens.layout.headerSticky ? ' (sticky)' : ''}, max width ${tokens.layout.maxWidth}px, footer columns ${tokens.layout.footerColumns}`,
    '',
    '## Pages',
    ...doc.pages.map(
      (p) => `- ${p.name}: ${p.blocks.map((b) => BLOCK_CATALOG_MAP[b.type]?.label ?? b.type).join(', ')}`,
    ),
    '',
  );

  const untouched = (Object.keys(doc.touched) as Array<keyof DesignDoc['touched']>)
    .filter((k) => !doc.touched[k])
    .map((k) => TOUCHED_LABELS[k]);
  lines.push(
    `Starting points the client did not change: ${untouched.length > 0 ? untouched.join(', ') : 'none'}`,
  );

  const ignored = new Set(doc.ignoredMismatches);
  const diffs = compareDesignToAnswers(doc, answers).filter(
    (m) => !ignored.has(`${m.topicId}:${m.kind}`),
  );
  lines.push(
    `Differs from your answers: ${
      diffs.length > 0
        ? diffs.map((d) => `${d.topicId} (expected ${d.expected}, actual ${d.actual})`).join('; ')
        : 'none'
    }`,
  );

  if (doc.photos && doc.photos.length > 0) {
    lines.push(
      '',
      '## Reference photos',
      'Reference photos only. Your freelancer will use your own photos.',
      ...doc.photos.map(
        (p) => `- ${p.slotId}: Photo by ${p.credit.name} on Unsplash (${p.credit.photoUrl})`,
      ),
    );
  }

  return `${lines.join('\n')}\n`;
}
