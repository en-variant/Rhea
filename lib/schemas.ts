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

export interface ChecklistOption {
  id: 'A' | 'B';
  title: string;
  time: string;
  work: string;
  cost: string;
}

export interface ChecklistTopic {
  id: string;
  topic: string;
  priority: 1 | 2 | 3;
  patterns: string[]; // regex sources, case-insensitive, mean 'client stated this'
  negations: string[]; // regex sources, mean 'client said they do NOT want this'
  question: string;
  whyItMatters: string;
  options: [ChecklistOption, ChecklistOption];
  recommended: 'A' | 'B';
  verified: boolean; // Vishal flips to true after review
}

export interface Question {
  itemId: string;
  topicId: string;
  text: string;
  whyItMatters: string;
  options: [ChecklistOption, ChecklistOption];
  recommended: 'A' | 'B';
}

export interface Answer {
  itemId: string;
  topicId: string;
  choice: 'A' | 'B' | 'custom' | 'suggested';
  value: string;
  status: 'confirmed' | 'suggested'; // 'suggested' never enters the brief as fact
  at: string; // ISO timestamp
}

export interface BriefSection {
  topicId: string;
  topic: string;
  value: string | null; // null prints 'To be confirmed'
  source: 'client-quote' | 'answer' | 'tbc';
  quote?: Quote;
}

export interface Brief {
  projectType: ProjectType;
  sections: BriefSection[];
  checklist: string[];
}
