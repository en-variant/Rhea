import { z } from 'zod';

export type Label = 'confirmed' | 'unclear' | 'missing';
export type ProjectType = 'website' | 'branding';

export interface Quote {
  text: string;
  start: number;
  end: number;
} // text === original.slice(start, end)

export interface Item {
  id: string;
  topicId: string;
  topic: string;
  label: Label;
  quote?: Quote; // quote REQUIRED when confirmed or unclear
  reason: string; // plain-language why it got this label
  priority: 1 | 2 | 3; // 1 = blocks work most
  blocksWork: boolean;
}

export interface Analysis {
  text: string;
  projectType: ProjectType;
  items: Item[];
}

export type OptionId = 'A' | 'B' | 'C';
export type RegionId = 'header' | 'hero' | 'content' | 'form' | 'footer';
export type PreviewComponent = 'nav' | 'form' | 'pageTabs' | 'blog' | 'shop' | 'hero';

export interface OptionPreview {
  component: PreviewComponent;
  props: Record<string, string | number | boolean | string[]>;
}

export interface ChecklistOption {
  id: OptionId;
  title: string;
  time: string;
  work: string;
  cost: string;
  preview?: OptionPreview;
  reference?: OptionReference;
  process?: {
    adds?: string[];
    owner?: 'client' | 'freelancer' | 'both';
    waitsOn?: 'client' | 'freelancer' | null;
  };
  effort: 1 | 2 | 3;
  typicalHours?: [number, number];
  aiDrafted?: boolean;
  hoursVerified: boolean;
}

export type OptionReference = OptionPreview | {
  kind: 'process';
  adds: string[];
  owner: 'client' | 'freelancer' | 'both';
} | { kind: 'tradeoff' };

export type ChecklistKind = 'visual' | 'process' | 'tradeoff';

export interface ChecklistTopic {
  id: string;
  topic: string;
  whatIsThis: string;
  region: RegionId | 'none';
  priority: 1 | 2 | 3;
  patterns: string[]; // regex sources, case-insensitive, mean 'client stated this'
  negations: string[]; // regex sources, mean 'client said they do NOT want this'
  question: string;
  whyItMatters: string;
  options: ChecklistOption[];
  kind: ChecklistKind;
  recommended: OptionId;
  verified: boolean; // Vishal flips to true after review
}

const optionPreviewPropsSchema = z.record(z.string(), z.union([
  z.string(), z.number(), z.boolean(), z.array(z.string()),
]));
export const OptionPreviewSchema = z.object({
  component: z.enum(['nav', 'form', 'pageTabs', 'blog', 'shop', 'hero']),
  props: optionPreviewPropsSchema,
});
export const ChecklistOptionSchema = z.object({
  id: z.enum(['A', 'B', 'C']),
  title: z.string().min(1),
  time: z.string(),
  work: z.string(),
  cost: z.string(),
  preview: OptionPreviewSchema.optional(),
  reference: z.union([
    OptionPreviewSchema,
    z.strictObject({ kind: z.literal('process'), adds: z.array(z.string().max(30)).max(3), owner: z.enum(['client', 'freelancer', 'both']) }),
    z.strictObject({ kind: z.literal('tradeoff') }),
  ]).optional(),
  process: z.object({
    adds: z.array(z.enum(['Brief', 'Content', 'Design', 'Build', 'Review', 'Launch'])).optional(),
    owner: z.enum(['client', 'freelancer', 'both']).optional(),
    waitsOn: z.enum(['client', 'freelancer']).nullable().optional(),
  }).optional(),
  effort: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  typicalHours: z.tuple([z.number().positive(), z.number().positive()]).refine(([min, max]) => min <= max).optional(),
  aiDrafted: z.boolean().optional(),
  hoursVerified: z.boolean(),
});
export const ChecklistTopicSchema = z.object({
  id: z.string().min(1),
  topic: z.string().min(1),
  whatIsThis: z.string().min(1),
  region: z.enum(['header', 'hero', 'content', 'form', 'footer', 'none']),
  priority: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  patterns: z.array(z.string()),
  negations: z.array(z.string()),
  question: z.string(),
  whyItMatters: z.string(),
  options: z.array(ChecklistOptionSchema).min(1),
  kind: z.enum(['visual', 'process', 'tradeoff']),
  recommended: z.enum(['A', 'B', 'C']),
  verified: z.boolean(),
}).superRefine((topic, context) => {
  const ids = topic.options.map((option) => option.id);
  if (new Set(ids).size !== ids.length) context.addIssue({ code: 'custom', message: 'Option ids must be unique.' });
  if (!ids.includes(topic.recommended)) context.addIssue({ code: 'custom', message: 'Recommended option must exist.' });
});
export const WebsiteChecklistSchema = z.array(ChecklistTopicSchema);

export interface Question {
  itemId: string;
  topicId: string;
  topic?: string;
  text: string;
  whyItMatters: string;
  options: ChecklistOption[];
  recommended?: OptionId;
  origin?: 'checklist' | 'ai';
  source?: 'fallback';
  basis?: { quote: string; kind?: 'missing-topic' };
}

export interface Answer {
  itemId: string;
  topicId: string;
  choice: OptionId | 'custom' | 'suggested';
  value: string;
  status: 'confirmed' | 'suggested'; // 'suggested' never enters the brief as fact
  at: string; // ISO timestamp
  origin?: 'ai';
  snapshot?: AnswerSnapshot;
}

export interface AnswerSnapshot {
  topic: string;
  question: string;
  optionTitle: string;
  quote: string;
}

export interface BriefSection {
  topicId: string;
  topic: string;
  value: string | null; // null prints 'To be confirmed'
  source: 'client-quote' | 'answer' | 'tbc';
  quote?: Quote;
  origin?: 'ai';
  receiptQuote?: string;
}

export interface Brief {
  projectType: ProjectType;
  sections: BriefSection[];
  checklist: string[];
}

export interface ChangeRequest {
  id: string;
  title: string;
  description: string;
  topicId?: string;
  impact: string;
  status: 'proposed' | 'agreed' | 'declined';
  clientAgreed?: { name: string; at: string };
  freelancerAgreed?: { name: string; at: string };
  at: string;
}

export interface BoardLogEntry {
  topicId: string;
  from: 'confirmed' | 'half' | 'empty';
  to: 'confirmed' | 'half' | 'empty';
  source: 'client' | 'custom' | 'accepted-suggestion';
  at: string;
  origin?: 'ai';
  note?: string;
}

export type BoardState = 'snapped' | 'half' | 'empty';

export interface BoardSocket {
  topicId: string;
  topic: string;
  state: BoardState;
}

export interface ShareState {
  v: 1;
  projectType: ProjectType;
  text: string;
  answers: Answer[];
  briefEdits: Record<string, string>;
  changeRequests: ChangeRequest[];
}
