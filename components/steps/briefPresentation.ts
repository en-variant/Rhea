import { buildBrief, getQuestion } from '@/lib/engine';
import type { Analysis, Answer, BriefSection, Item, ProjectType, Question } from '@/lib/schemas';
import { verifiedQuote } from './reviewEvidence';

export const TO_BE_CONFIRMED = 'To be confirmed';

export interface PresentedSection extends BriefSection {
  editorValue: string;
  hasDraft: boolean;
  previousValue: string | null;
  previousSource: BriefSection['source'];
  priority: Item['priority'];
}

export interface OpenBriefQuestion {
  topicId: string;
  priority: Item['priority'];
  text: string;
  itemId?: string;
  options?: Question['options'];
}

export interface PresentedBrief {
  projectType: ProjectType;
  sections: PresentedSection[];
  checklist: string[];
  questions: OpenBriefQuestion[];
}

// Scope-bearing outputs and exclusions only; commercial terms, responsibilities
// and project constraints remain in the brief, not the deliverables checklist.
const deliverableTopics: Record<ProjectType, ReadonlySet<string>> = {
  website: new Set(['pages', 'menu', 'contact_form', 'cms_editing', 'payments_shop',
    'languages', 'mobile_responsive', 'blog', 'seo', 'integrations', 'domain_hosting']),
  branding: new Set(['logo_variations', 'file_formats', 'colour_palette', 'name_tagline']),
};

function normalized(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return !trimmed || trimmed.toLowerCase() === TO_BE_CONFIRMED.toLowerCase() ? null : trimmed;
}

export function presentBrief(
  analysis: Analysis,
  answers: Answer[],
  editedValues: Record<string, string>,
): PresentedBrief {
  // Reject invalid evidence rather than letting it become a confirmed brief line.
  const safeItems = analysis.items.map((item): Item =>
    item.label !== 'missing' && !verifiedQuote(analysis.text, item)
      ? { ...item, label: 'missing', quote: undefined }
      : item);
  const itemsByTopic = new Map(safeItems.map((item) => [item.topicId, item]));
  const originalItemsByTopic = new Map(analysis.items.map((item) => [item.topicId, item]));
  const safeAnswers = answers.filter((answer) => {
    const item = originalItemsByTopic.get(answer.topicId);
    return item && item.id === answer.itemId && item.label !== 'confirmed' &&
      answer.status === 'confirmed' && normalized(answer.value) !== null;
  });
  const base = buildBrief({ ...analysis, items: safeItems }, safeAnswers);
  const sections = base.sections.map((section): PresentedSection => {
    const sourceItem = itemsByTopic.get(section.topicId);
    const verifiedOriginal = sourceItem?.label === 'confirmed'
      ? verifiedQuote(analysis.text, sourceItem)?.text
      : undefined;
    if (verifiedOriginal && section.source === 'client-quote') section.value = verifiedOriginal;
    const hasOverride = Object.prototype.hasOwnProperty.call(editedValues, section.topicId);
    const editorValue = hasOverride ? editedValues[section.topicId] : section.value ?? TO_BE_CONFIRMED;
    const hasDraft = hasOverride && normalized(editorValue) !== normalized(section.value);
    return {
      ...section,
      ...(hasDraft ? { value: null, source: 'tbc' as const, quote: undefined } : {}),
      editorValue,
      hasDraft,
      previousValue: section.value,
      previousSource: section.source,
      priority: itemsByTopic.get(section.topicId)?.priority ?? 3,
    };
  });
  const checklist = sections.filter((section) =>
    section.value !== null && deliverableTopics[analysis.projectType].has(section.topicId))
    .map((section) => `${section.topic}: ${section.value}`);

  const questions = sections.filter((section) => section.value === null)
    .sort((a, b) => a.priority - b.priority)
    .map((section): OpenBriefQuestion => {
      const item = itemsByTopic.get(section.topicId);
      const originalItem = originalItemsByTopic.get(section.topicId);
      const baseQuestion = item ? getQuestion(item, analysis.projectType) : null;
      const draft = normalized(section.editorValue);
      const text = section.hasDraft
        ? draft
          ? `Please confirm the proposed change for ${section.topic}: "${draft}".`
          : `Please reconfirm ${section.topic}; the previous value was removed from the draft.`
        : baseQuestion?.text ?? `Please confirm ${section.topic}.`;
      return {
        topicId: section.topicId,
        priority: section.priority,
        text,
        options: !section.hasDraft ? baseQuestion?.options : undefined,
        // Only link to questions that actually exist in the Decide workflow.
        itemId: originalItem?.label !== 'confirmed' ? originalItem?.id : undefined,
      };
    });
  return { projectType: analysis.projectType, sections, checklist, questions };
}

export function priorityLabel(priority: Item['priority']): string {
  return priority === 1 ? 'High' : priority === 2 ? 'Medium' : 'Low';
}

// Escape Markdown metacharacters in user text and keep each field on its own
// paragraph, preventing pasted text from masquerading as generated headings.
function mdText(text: string): string {
  return text.replace(/[\\`*_{}\[\]()<>#+!|~&.=-]/g, '\\$&').replace(/\r\n|\r|\n/g, ' ');
}

export function presentedBriefToMarkdown(brief: PresentedBrief): string {
  const label = brief.projectType === 'website' ? 'Website' : 'Logo & Branding';
  const lines = [
    `# Draft Project Brief — ${label}`, '',
    'Confirmed scope comes from original wording or explicit choices. Draft edits require client confirmation.', '',
    '## Project scope', '',
  ];
  for (const section of brief.sections) {
    lines.push(`### ${mdText(section.topic)}`, '');
    lines.push(section.value === null ? TO_BE_CONFIRMED : mdText(section.value));
    if (section.source === 'client-quote' && section.quote) {
      lines.push('', `Source: original wording — “${mdText(section.quote.text)}”`);
    } else if (section.source === 'answer') {
      lines.push('', 'Source: explicitly confirmed choice');
    }
    lines.push('');
  }
  lines.push('## Deliverables and scope exclusions checklist', '');
  lines.push(...(brief.checklist.length
    ? brief.checklist.map((item) => `- [ ] ${mdText(item)}`)
    : ['No confirmed deliverables yet.']), '');
  const drafts = brief.sections.filter((section) => section.hasDraft);
  if (drafts.length) {
    lines.push('## Draft edits — not confirmed', '');
    for (const section of drafts) {
      lines.push(`- **${mdText(section.topic)}:** ${mdText(normalized(section.editorValue) ?? '(value removed)')}`);
      if (section.previousValue !== null) lines.push(`  - Previous ${section.previousSource === 'client-quote' ? 'original wording' : 'confirmed choice'}: ${mdText(section.previousValue)}`);
    }
    lines.push('');
  }
  lines.push('## Open questions for the client', '');
  lines.push(...(brief.questions.length
    ? brief.questions.map((question, index) => `${index + 1}. [${priorityLabel(question.priority)} priority] ${mdText(question.text)}`)
    : ['No open questions.']), '');
  return lines.join('\n');
}

export function presentedQuestionsToText(
  questions: OpenBriefQuestion[],
  format: 'email' | 'chat' | 'list',
): string {
  if (!questions.length) return 'No open questions.';
  const list = questions.map((question, index) =>
    `${index + 1}. [${priorityLabel(question.priority)} priority] ${question.text}` +
    (question.options ? `\n   A: ${question.options[0].title}\n   B: ${question.options[1].title}\n   Or your own preference.` : '')).join('\n');
  if (format === 'email') return `Hi there,\n\nBefore we agree on the project scope, could you clarify these points?\n\n${list}\n\nThanks!`;
  if (format === 'chat') return `Hey! Could you clarify these project details so we don't have to guess?\n\n${list}`;
  return list;
}
