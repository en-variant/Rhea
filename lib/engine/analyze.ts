import type {
  Analysis,
  ChecklistTopic,
  Item,
  Label,
  ProjectType,
  Quote,
} from '@/lib/schemas';
import websiteTopics from '@/data/website.json';
import brandingTopics from '@/data/branding.json';
import vagueTerms from '@/data/vague.json';
import { segmentSentences, type SentenceSegment } from './segment';

interface VagueEntry {
  term: string;
  topicId: string;
  reason: string;
}

const VAGUE_ENTRIES = vagueTerms as VagueEntry[];

const TOPIC_MAP_BY_PROJECT: Record<ProjectType, ChecklistTopic[]> = {
  website: websiteTopics as ChecklistTopic[],
  branding: brandingTopics as ChecklistTopic[],
};

// Allow style vague terms ('modern', 'clean', etc.) to also flag branding's style_direction
const VAGUE_TOPIC_ALIASES: Record<ProjectType, Record<string, string[]>> = {
  website: {},
  branding: {
    visual_style: ['style_direction'],
  },
};

const LABEL_ORDER: Record<Label, number> = {
  missing: 0,
  unclear: 1,
  confirmed: 2,
};

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildVagueRegex(term: string): RegExp {
  const escaped = escapeRegex(term);
  return new RegExp(`\\b${escaped}\\b`, 'i');
}

function findFirstMatch(text: string, regexSources: string[]): Quote | null {
  let earliest: Quote | null = null;

  for (const source of regexSources) {
    const regex = new RegExp(source, 'i');
    const match = regex.exec(text);
    if (match && match[0].length > 0) {
      const start = match.index;
      const end = start + match[0].length;
      if (!earliest || start < earliest.start) {
        earliest = {
          text: text.slice(start, end),
          start,
          end,
        };
      }
    }
  }

  return earliest;
}

function findVagueMatchForTopic(
  text: string,
  topicId: string,
  projectType: ProjectType
): { quote: Quote; reason: string } | null {
  const aliases = VAGUE_TOPIC_ALIASES[projectType];
  let earliest: { quote: Quote; reason: string } | null = null;

  for (const entry of VAGUE_ENTRIES) {
    const mappedIds = [entry.topicId, ...(aliases[entry.topicId] ?? [])];
    if (!mappedIds.includes(topicId)) continue;

    const regex = buildVagueRegex(entry.term);
    const match = regex.exec(text);
    if (match && match[0].length > 0) {
      const start = match.index;
      const end = start + match[0].length;
      if (!earliest || start < earliest.quote.start) {
        earliest = {
          quote: {
            text: text.slice(start, end),
            start,
            end,
          },
          reason: entry.reason,
        };
      }
    }
  }

  return earliest;
}

function findSentenceForOffset(
  sentences: SentenceSegment[],
  offset: number
): SentenceSegment | null {
  for (const sentence of sentences) {
    if (offset >= sentence.start && offset < sentence.end) {
      return sentence;
    }
  }
  return null;
}

export function getTopicsForProject(projectType: ProjectType): ChecklistTopic[] {
  return TOPIC_MAP_BY_PROJECT[projectType] ?? TOPIC_MAP_BY_PROJECT.website;
}

export function analyze(text: string, projectType: ProjectType): Analysis {
  const topics = getTopicsForProject(projectType);
  const safeText = typeof text === 'string' ? text : '';
  const sentences = segmentSentences(safeText);
  const items: Item[] = [];

  for (const topic of topics) {
    const blocksWork = topic.priority === 1;

    // If empty input, fail safe immediately to missing
    if (!safeText.trim()) {
      items.push({
        id: `${topic.id}-none`,
        topicId: topic.id,
        topic: topic.topic,
        label: 'missing',
        reason: 'Not mentioned in your request.',
        priority: topic.priority,
        blocksWork,
      });
      continue;
    }

    // 1. Negation match -> confirmed ("You said you do not want this.")
    const negationQuote = findFirstMatch(safeText, topic.negations);
    if (negationQuote) {
      items.push({
        id: `${topic.id}-${negationQuote.start}`,
        topicId: topic.id,
        topic: topic.topic,
        label: 'confirmed',
        quote: negationQuote,
        reason: 'You said you do not want this.',
        priority: topic.priority,
        blocksWork,
      });
      continue;
    }

    // 2. Vague-term match mapped to this topic -> unclear
    const vagueMatch = findVagueMatchForTopic(safeText, topic.id, projectType);

    // 3. Pattern match -> confirmed (unless a vague term for the same topic is present)
    const patternQuote = findFirstMatch(safeText, topic.patterns);

    if (vagueMatch && patternQuote) {
      const patternSentence = findSentenceForOffset(sentences, patternQuote.start);
      const vagueInSameSentence =
        patternSentence !== null &&
        vagueMatch.quote.start >= patternSentence.start &&
        vagueMatch.quote.end <= patternSentence.end;

      // Per spec: if a vague term for the same topic appears (especially in the same sentence), prefer 'unclear'
      if (vagueInSameSentence || vagueMatch.quote.start <= patternQuote.start) {
        items.push({
          id: `${topic.id}-${vagueMatch.quote.start}`,
          topicId: topic.id,
          topic: topic.topic,
          label: 'unclear',
          quote: vagueMatch.quote,
          reason: vagueMatch.reason,
          priority: topic.priority,
          blocksWork,
        });
        continue;
      }
    }

    if (vagueMatch) {
      items.push({
        id: `${topic.id}-${vagueMatch.quote.start}`,
        topicId: topic.id,
        topic: topic.topic,
        label: 'unclear',
        quote: vagueMatch.quote,
        reason: vagueMatch.reason,
        priority: topic.priority,
        blocksWork,
      });
      continue;
    }

    if (patternQuote) {
      items.push({
        id: `${topic.id}-${patternQuote.start}`,
        topicId: topic.id,
        topic: topic.topic,
        label: 'confirmed',
        quote: patternQuote,
        reason: 'Clearly stated in your request.',
        priority: topic.priority,
        blocksWork,
      });
      continue;
    }

    // 4. Otherwise -> missing (fail safe: unknown phrasing never marked confirmed)
    items.push({
      id: `${topic.id}-none`,
      topicId: topic.id,
      topic: topic.topic,
      label: 'missing',
      reason: 'Not mentioned in your request.',
      priority: topic.priority,
      blocksWork,
    });
  }

  // Sort by priority ascending (1 first), then missing -> unclear -> confirmed
  items.sort((a, b) => {
    if (a.priority !== b.priority) return a.priority - b.priority;
    return LABEL_ORDER[a.label] - LABEL_ORDER[b.label];
  });

  return {
    text: safeText,
    projectType,
    items,
  };
}
