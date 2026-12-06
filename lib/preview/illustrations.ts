import illustrations from '@/data/option-illustrations.json';
import type { ChecklistOption, ChecklistTopic } from '@/lib/schemas';

export type IllustrationGraphic = 'timeline' | 'document' | 'gallery' | 'layout' | 'minimal' | 'expressive'
  | 'flow' | 'static' | 'editor' | 'language' | 'devices' | 'search' | 'links' | 'tools'
  | 'logos' | 'placement' | 'files' | 'palette' | 'wordmark' | 'emblem' | 'brandname' | 'identity' | 'refresh';

export interface IllustrationFrame {
  label: string;
  graphic: IllustrationGraphic;
  heading: string;
  items: string[];
}

const catalog = illustrations as Record<string, IllustrationFrame[]>;

/** Match original option wording, not by A/B alone: some topics occur in both catalogs. */
export function illustrationFrames(topic: Pick<ChecklistTopic, 'id'>, option: Pick<ChecklistOption, 'title'>): IllustrationFrame[] {
  return catalog[`${topic.id}|${option.title}`] ?? [];
}
