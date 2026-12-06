import type { Item, ProjectType, Question } from '@/lib/schemas';
import { getTopicsForProject } from './analyze';

/**
 * Builds a plain-language Question for an item that is not yet confirmed.
 * Returns null for confirmed items.
 */
export function getQuestion(item: Item, projectType: ProjectType): Question | null {
  if (item.label === 'confirmed') return null;

  const topics = getTopicsForProject(projectType);
  const topic = topics.find((t) => t.id === item.topicId);
  if (!topic) return null;

  return {
    itemId: item.id,
    topicId: topic.id,
    text: topic.question,
    whyItMatters: topic.whyItMatters,
    options: topic.options.slice(0, 2),
    recommended: topic.recommended === 'C' ? 'A' : topic.recommended,
  };
}
