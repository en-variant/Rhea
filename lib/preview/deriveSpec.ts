import type { Analysis, Answer, Item, OptionId, ProjectType, Quote } from '@/lib/schemas';

export type BlockState = 'confirmed' | 'suggested' | 'tbc' | 'previewing';

export type BlockKind =
  | 'header'
  | 'nav'
  | 'page-tabs'
  | 'form'
  | 'blog-cards'
  | 'product-grid'
  | 'cart'
  | 'tag'
  | 'note'
  | 'logo'
  | 'colour-chips'
  | 'type-sample'
  | 'file-badges';

export interface PreviewOption {
  topicId: string;
  optionId: OptionId;
}

export interface CanvasBlock {
  id: string;
  kind: BlockKind;
  label: string;
  state: BlockState;
  topicIds: string[];
  quote?: Quote;
  props?: Record<string, string | number | boolean | string[]>;
}

export interface CanvasPage {
  name: string;
  blocks: CanvasBlock[];
}

export interface SiteSpec {
  projectType: ProjectType;
  pages: CanvasPage[];
  notes: string[];
}

function itemFor(items: Item[], topicId: string): Item | undefined {
  return items.find((item) => item.topicId === topicId);
}

function answerFor(answers: Answer[], topicId: string): Answer | undefined {
  return answers.find((answer) => answer.topicId === topicId);
}

export function stateFor(item: Item | undefined, answer: Answer | undefined): Exclude<BlockState, 'previewing'> {
  if ((item?.label === 'confirmed' && Boolean(item.quote)) || answer?.status === 'confirmed') return 'confirmed';
  if (answer?.status === 'suggested' || item?.label === 'unclear') return 'suggested';
  return 'tbc';
}

function quoteFor(item: Item | undefined, answer: Answer | undefined): Quote | undefined {
  if (answer?.status === 'confirmed') return item?.quote;
  return item?.label === 'confirmed' || item?.label === 'unclear' ? item.quote : undefined;
}

function countPages(answer: Answer | undefined, item: Item | undefined): number {
  const source = answer?.status === 'confirmed' ? answer.value : item?.quote?.text;
  if (!source) return 3;
  const match = source.match(/\b(\d{1,2})\b/);
  if (match) return Math.max(1, Math.min(12, Number(match[1])));
  if (/single|one[- ]page|landing page/i.test(source)) return 1;
  if (/up to 5|five[- ]page|\b5[- ]page/i.test(source)) return 5;
  return 3;
}

function isNegated(item: Item | undefined): boolean {
  return Boolean(item?.reason?.toLowerCase().includes('do not want'));
}

export function deriveSpec(analysis: Analysis, answers: Answer[], previewOption?: PreviewOption | null): SiteSpec {
  const { projectType, items } = analysis;

  if (projectType === 'branding') {
    return deriveBrandBoard(analysis, answers, previewOption);
  }

  const menuItem = itemFor(items, 'menu');
  const pagesItem = itemFor(items, 'pages');
  const formItem = itemFor(items, 'contact_form');
  const blogItem = itemFor(items, 'blog');
  const shopItem = itemFor(items, 'payments_shop');
  const paymentItem = itemFor(items, 'payments');
  const contentItem = itemFor(items, 'content_provider');
  const mediaItem = itemFor(items, 'media_provider');
  const styleItem = itemFor(items, 'visual_style');
  const deadlineItem = itemFor(items, 'deadline');
  const budgetItem = itemFor(items, 'budget');

  const menuAnswer = answerFor(answers, 'menu');
  const pagesAnswer = answerFor(answers, 'pages');
  const formAnswer = answerFor(answers, 'contact_form');
  const blogAnswer = answerFor(answers, 'blog');
  const shopAnswer = answerFor(answers, 'payments_shop') ?? answerFor(answers, 'payments');
  const contentAnswer = answerFor(answers, 'content_provider');
  const mediaAnswer = answerFor(answers, 'media_provider');
  const styleAnswer = answerFor(answers, 'visual_style');
  const deadlineAnswer = answerFor(answers, 'deadline');
  const budgetAnswer = answerFor(answers, 'budget');

  const previewingTopic = previewOption?.topicId;
  const previewChoice = previewOption?.optionId;

  const menuState = previewingTopic === 'menu'
    ? 'previewing'
    : stateFor(menuItem, menuAnswer);
  const formState = previewingTopic === 'contact_form'
    ? 'previewing'
    : stateFor(formItem, formAnswer);
  const pagesState = previewingTopic === 'pages'
    ? 'previewing'
    : stateFor(pagesItem, pagesAnswer);
  const pageCount = previewingTopic === 'pages'
    ? (previewChoice === 'A' ? 1 : 5)
    : pagesAnswer?.status === 'confirmed'
      ? countPages(pagesAnswer, pagesItem)
      : pagesItem?.label === 'confirmed'
        ? countPages(undefined, pagesItem)
        : 3;
  const pageNames = pagesAnswer?.status === 'confirmed'
    ? pagesAnswer.value.match(/\b(Home|About|Services|Work|Contact|Portfolio|Blog|Gallery)\b/gi)?.map((name) => name.slice(0, 1).toUpperCase() + name.slice(1)) ?? undefined
    : undefined;

  const header: CanvasBlock = {
    id: 'canvas-header-menu',
    kind: 'header',
    label: 'Header and menu',
    state: menuState,
    topicIds: menuItem ? [menuItem.topicId] : ['menu'],
    quote: quoteFor(menuItem, menuAnswer),
    props: { items: pageCount <= 1 ? 3 : Math.min(pageCount, 5) },
  };

  const pageTabs: CanvasBlock = {
    id: 'canvas-pages',
    kind: 'page-tabs',
    label: 'Pages',
    state: pagesState,
    topicIds: pagesItem ? [pagesItem.topicId] : ['pages'],
    quote: quoteFor(pagesItem, pagesAnswer),
    props: { items: pageNames?.length ? pageNames : Array.from({ length: pageCount }, (_, index) => `Page ${index + 1}`) },
  };

  const form: CanvasBlock = {
    id: 'canvas-form',
    kind: 'form',
    label: 'Contact form',
    state: formState,
    topicIds: formItem ? [formItem.topicId] : ['contact_form'],
    quote: quoteFor(formItem, formAnswer),
  };

  const blocks: CanvasBlock[] = [header, pageTabs, form];

  const addFeatureBlock = (
    item: Item | undefined,
    answer: Answer | undefined,
    kind: 'blog-cards' | 'product-grid' | 'cart',
    id: string,
    label: string
  ) => {
    if (!item && !answer) return;
    if (isNegated(item)) return;
    const state = previewingTopic === (item?.topicId ?? answer?.topicId)
      ? 'previewing'
      : stateFor(item, answer);
    blocks.push({ id, kind, label, state, topicIds: [item?.topicId ?? (answer?.topicId ?? id)], quote: quoteFor(item, answer) });
  };

  addFeatureBlock(blogItem, blogAnswer, 'blog-cards', 'canvas-blog', 'Blog');
  addFeatureBlock(shopItem, shopAnswer, 'product-grid', 'canvas-shop', 'Shop');
  addFeatureBlock(paymentItem, shopAnswer, 'cart', 'canvas-payments', 'Payments');

  if (contentAnswer || contentItem || mediaAnswer || mediaItem) {
    const contentState = stateFor(contentItem, contentAnswer);
    const mediaState = stateFor(mediaItem, mediaAnswer);
    if (previewingTopic === 'content_provider' || contentState === 'confirmed' || contentState === 'suggested') {
      blocks.push({ id: 'canvas-content-tag', kind: 'tag', label: 'Text', state: previewingTopic === 'content_provider' ? 'previewing' : contentState, topicIds: contentItem ? [contentItem.topicId] : ['content_provider'], quote: quoteFor(contentItem, contentAnswer) });
    }
    if (previewingTopic === 'media_provider' || mediaState === 'confirmed' || mediaState === 'suggested') {
      blocks.push({ id: 'canvas-media-tag', kind: 'tag', label: 'Images', state: previewingTopic === 'media_provider' ? 'previewing' : mediaState, topicIds: mediaItem ? [mediaItem.topicId] : ['media_provider'], quote: quoteFor(mediaItem, mediaAnswer) });
    }
  }

  const notes: string[] = [];
  const noteDefinitions: Array<{ item: Item | undefined; answer: Answer | undefined; id: string; label: string }> = [
    { item: deadlineItem, answer: deadlineAnswer, id: 'canvas-deadline-note', label: 'Deadline' },
    { item: budgetItem, answer: budgetAnswer, id: 'canvas-budget-note', label: 'Budget' },
    { item: styleItem, answer: styleAnswer, id: 'canvas-style-note', label: 'Style' },
  ];

  for (const definition of noteDefinitions) {
    const shortValue = definition.answer?.status === 'confirmed'
      ? definition.answer.value
      : definition.item?.label === 'confirmed'
        ? ((definition.item as typeof definition.item & { value?: string | number | string[] }).value)
        : undefined;
    const valueText = Array.isArray(shortValue) ? shortValue[0] : shortValue;
    blocks.push({
      id: definition.id,
      kind: 'note',
      label: definition.label,
      state: previewingTopic === (definition.item?.topicId ?? definition.id.replace('canvas-', '').replace('-note', ''))
        ? 'previewing'
        : stateFor(definition.item, definition.answer),
      topicIds: definition.item ? [definition.item.topicId] : [definition.id.replace('canvas-', '').replace('-note', '')],
      quote: quoteFor(definition.item, definition.answer),
      props: valueText ? { value: `${definition.label}: ${valueText}` } : { value: `${definition.label}: Not decided` },
    });
  }

  if (deadlineAnswer?.status === 'confirmed' && deadlineAnswer.value) notes.push(`Deadline: ${deadlineAnswer.value}`);
  else if (deadlineItem?.label === 'confirmed') {
    const itemValue = (deadlineItem as typeof deadlineItem & { value?: string | number | string[] }).value;
    const shortValue = Array.isArray(itemValue) ? itemValue[0] : deadlineItem.quote?.text;
    if (shortValue) notes.push(`Deadline: ${shortValue.replace(/^Suggested,.*$/, 'Not confirmed').replace(/^About /, 'about ')}`);
  } else if (deadlineItem?.label === 'unclear' || deadlineItem?.label === 'missing') {
    notes.push('Deadline: Not decided');
  }

  if (budgetAnswer?.status === 'confirmed' && /[$£€₹\d]/.test(budgetAnswer.value)) notes.push(`Budget: ${budgetAnswer.value}`);
  else if (budgetItem?.label === 'confirmed' && budgetItem.quote) notes.push(`Budget: ${budgetItem.quote.text}`);
  else if (budgetItem?.label === 'unclear' || budgetItem?.label === 'missing') notes.push('Budget: Not decided');

  if (styleAnswer?.status === 'confirmed' && !/^(lean starter|full custom|bold|minimal)/i.test(styleAnswer.value) && styleAnswer.value.length < 50) notes.push(`Style: ${styleAnswer.value}`);
  else if (styleItem?.label === 'confirmed' && styleItem.quote) notes.push(`Style: ${styleItem.quote.text}`);
  else if (styleItem?.label === 'unclear' || styleItem?.label === 'missing') notes.push('Style: Not decided');


  const blockSpec = previewOption
    ? blocks.map((block) => block.state === 'previewing'
      ? { ...block, props: { ...block.props, previewOption: previewOption.optionId } }
      : block)
    : blocks;

  return {
    projectType,
    pages: [{ name: 'Reference', blocks: blockSpec }],
    notes,
  };
}

export function deriveBrandBoard(analysis: Analysis, answers: Answer[], previewOption?: PreviewOption | null): SiteSpec {
  const items = analysis.items;
  const conceptsItem = itemFor(items, 'logo_variations');
  const colourItem = itemFor(items, 'colour_palette');
  const typeItem = itemFor(items, 'style_direction');
  const formatItem = itemFor(items, 'file_formats');
  const deadlineItem = itemFor(items, 'deadline');
  const budgetItem = itemFor(items, 'budget');

  const conceptsAnswer = answerFor(answers, 'logo_variations');
  const colourAnswer = answerFor(answers, 'colour_palette');
  const typeAnswer = answerFor(answers, 'style_direction');
  const formatAnswer = answerFor(answers, 'file_formats');
  const deadlineAnswer = answerFor(answers, 'deadline');
  const budgetAnswer = answerFor(answers, 'budget');

  const conceptCount = conceptsAnswer?.status === 'confirmed'
    ? (conceptsAnswer.value.match(/\b(\d{1,2})\b/)?.[1] ? Number(conceptsAnswer.value.match(/\b(\d{1,2})\b/)?.[1]) : 3)
    : 3;

  const formatNames = formatAnswer?.status === 'confirmed'
    ? formatAnswer.value.match(/\b(AI|EPS|PDF|PNG|SVG|JPG|JPEG|WEBP|TIFF)\b/gi)?.map((format) => format.toUpperCase())
    : undefined;

  const previewingTopic = previewOption?.topicId;

  const blocks: CanvasBlock[] = [
    {
      id: 'brand-logo',
      kind: 'logo',
      label: 'Logo concepts',
      state: previewingTopic === 'logo_variations' ? 'previewing' : stateFor(conceptsItem, conceptsAnswer),
      topicIds: conceptsItem ? [conceptsItem.topicId] : ['logo_variations'],
      quote: quoteFor(conceptsItem, conceptsAnswer),
      props: { count: Math.max(1, Math.min(6, conceptCount)) },
    },
    {
      id: 'brand-colours',
      kind: 'colour-chips',
      label: 'Colour palette',
      state: previewingTopic === 'colour_palette' ? 'previewing' : stateFor(colourItem, colourAnswer),
      topicIds: colourItem ? [colourItem.topicId] : ['colour_palette'],
      quote: quoteFor(colourItem, colourAnswer),
    },
    {
      id: 'brand-type',
      kind: 'type-sample',
      label: 'Typography',
      state: previewingTopic === 'style_direction' ? 'previewing' : stateFor(typeItem, typeAnswer),
      topicIds: typeItem ? [typeItem.topicId] : ['style_direction'],
      quote: quoteFor(typeItem, typeAnswer),
    },
    {
      id: 'brand-files',
      kind: 'file-badges',
      label: 'File formats',
      state: previewingTopic === 'file_formats' ? 'previewing' : stateFor(formatItem, formatAnswer),
      topicIds: formatItem ? [formatItem.topicId] : ['file_formats'],
      quote: quoteFor(formatItem, formatAnswer),
      props: formatNames?.length ? { formats: formatNames } : undefined,
    },
  ];

  const notes: string[] = [];
  if (deadlineAnswer?.status === 'confirmed' && deadlineAnswer.value) notes.push(`Deadline: ${deadlineAnswer.value}`);
  else if (deadlineItem?.label === 'confirmed' && deadlineItem.quote) notes.push(`Deadline: ${deadlineItem.quote.text}`);
  else notes.push('Deadline: Not decided');

  if (budgetAnswer?.status === 'confirmed' && /[$£€₹\d]/.test(budgetAnswer.value)) notes.push(`Budget: ${budgetAnswer.value}`);
  else if (budgetItem?.label === 'confirmed' && budgetItem.quote) notes.push(`Budget: ${budgetItem.quote.text}`);
  else notes.push('Budget: Not decided');

  const blockSpec = previewOption
    ? blocks.map((block) => block.state === 'previewing'
      ? { ...block, props: { ...block.props, previewOption: previewOption.optionId } }
      : block)
    : blocks;

  return { projectType: 'branding', pages: [{ name: 'Brand board', blocks: blockSpec }], notes };
}
