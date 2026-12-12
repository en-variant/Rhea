import { z } from 'zod';
import { BUSINESS_TYPE_IDS, MOOD_IDS } from '@/lib/studio/understand';

const navProps = z.strictObject({
  variant: z.enum(['simple', 'dropdown', 'mega']).optional(),
  items: z.number().int().min(1).max(12).optional(),
  subItems: z.number().int().min(1).max(12).optional(),
  columns: z.number().int().min(1).max(12).optional(),
  search: z.boolean().optional(),
  dropdown: z.boolean().optional(),
  dropdownOn: z.string().min(1).max(30).optional(),
});
const formProps = z.strictObject({
  variant: z.enum(['contact', 'inquiry', 'booking', 'basic', 'detailed']).optional(),
  fields: z.array(z.enum(['name', 'email', 'phone', 'service', 'budgetRange', 'message'])).max(6).optional(),
  validation: z.boolean().optional(),
});
const pageTabsProps = z.strictObject({
  variant: z.enum(['tabs', 'subpages', 'single', 'standard']).optional(),
  count: z.number().int().min(1).max(20).optional(),
});
const blogProps = z.strictObject({
  variant: z.enum(['list', 'categories', 'none']).optional(),
  posts: z.number().int().min(0).max(3).optional(),
  categories: z.number().int().min(0).max(3).optional(),
  search: z.boolean().optional(),
});
const shopProps = z.strictObject({
  variant: z.enum(['catalogue', 'checkout', 'none']).optional(),
  products: z.number().int().min(0).max(8).optional(),
  payments: z.boolean().optional(),
});
const heroProps = z.strictObject({ variant: z.enum(['text', 'image', 'simple']).optional(), image: z.boolean().optional() });

export const PreviewPropsSchema = z.discriminatedUnion('component', [
  z.strictObject({ component: z.literal('nav'), props: navProps }),
  z.strictObject({ component: z.literal('form'), props: formProps }),
  z.strictObject({ component: z.literal('pageTabs'), props: pageTabsProps }),
  z.strictObject({ component: z.literal('blog'), props: blogProps }),
  z.strictObject({ component: z.literal('shop'), props: shopProps }),
  z.strictObject({ component: z.literal('hero'), props: heroProps }),
]);

const effect = z.enum(['shorter', 'similar', 'longer', 'depends']);
const PreviewReferenceSchema = PreviewPropsSchema;
const ProcessReferenceSchema = z.strictObject({
  kind: z.literal('process'),
  adds: z.array(z.string().min(1).max(30)).max(3),
  owner: z.enum(['client', 'freelancer', 'both']),
});
const TradeoffReferenceSchema = z.strictObject({ kind: z.literal('tradeoff') });

export const AiOptionSchema = z.strictObject({
  title: z.string().min(1).max(60),
  plain: z.string().min(1).max(140),
  time: effect,
  work: effect,
  cost: effect,
  whatChanges: z.string().min(1).max(120),
  effort: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  reference: z.union([PreviewReferenceSchema, ProcessReferenceSchema, TradeoffReferenceSchema]),
});

export const AiQuestionSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(50),
  topic: z.string().min(1).max(40),
  question: z.string().min(1).max(140),
  whyItMatters: z.string().min(1).max(160),
  priority: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  basis: z.strictObject({ quote: z.string().min(3).max(80) }),
  options: z.tuple([AiOptionSchema, AiOptionSchema]),
});

export const AiGenerationSchema = z.strictObject({ questions: z.array(AiQuestionSchema).min(3).max(5) });
export const AiRequestSchema = z.strictObject({
  text: z.string().min(1).max(8000),
  projectType: z.enum(['website', 'branding']),
  existingTopics: z.array(z.strictObject({ id: z.string().min(1).max(80), topic: z.string().min(1).max(100), question: z.string().max(300) })).max(100),
  requestHash: z.string().min(1).max(128),
});

export const CriticSchema = z.array(z.strictObject({
  id: z.string().min(1).max(50),
  verdict: z.enum(['pass', 'fail']),
  reasons: z.array(z.enum(['not_relevant', 'duplicate_existing', 'leading', 'assumes_fact', 'jargon', 'options_overlap', 'unsafe_claim'])),
  note: z.string().max(100),
})).max(5);

export const AiClassifyRequestSchema = z.strictObject({
  mode: z.literal('classify'),
  text: z.string().min(1).max(8000),
});

export const AiClassifyResultSchema = z.strictObject({
  businessType: z.enum(BUSINESS_TYPE_IDS),
  moods: z.array(z.enum(MOOD_IDS)).max(3),
  confidence: z.enum(['low', 'medium', 'high']),
});

export type AiClassifyResult = z.infer<typeof AiClassifyResultSchema>;
export type AiQuestion = z.infer<typeof AiQuestionSchema>;
export type AiOption = z.infer<typeof AiOptionSchema>;
export type AiRequest = z.infer<typeof AiRequestSchema>;
export type CriticResult = z.infer<typeof CriticSchema>[number];
export const PREVIEW_PROP_SCHEMAS = { nav: navProps, form: formProps, pageTabs: pageTabsProps, blog: blogProps, shop: shopProps, hero: heroProps };
