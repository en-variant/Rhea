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
import { parseQuantities, type QuantityMatch } from './quantity';
import { parseTimeframeDetailed, type RejectedTimeCandidate, type Timeframe } from './time';

const DEFAULT_NOW = new Date('2026-12-06T00:00:00.000Z');

export interface AnalyzeOptions {
  now: Date;
}

export interface AnalyzedItem extends Item {
  value?: string | number | string[];
}

export interface AnalysisWithValues extends Omit<Analysis, 'items'> {
  items: AnalyzedItem[];
}

export interface TopicTrace {
  topicId: string;
  label: Label;
  reason: string;
  matchedRuleIds: string[];
  vagueHits: Quote[];
  negationHits: Quote[];
  candidatesRejected: Array<{ text: string; start: number; end: number; reason: string }>;
}

export interface AnalysisTrace {
  analysis: AnalysisWithValues;
  topics: TopicTrace[];
}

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

function quoteFromSpan(text: string, start: number, end: number): Quote {
  return { text: text.slice(start, end), start, end };
}

function findQuantityTopicMatch(text: string, topicId: string): {
  quantity: QuantityMatch;
  quote: Quote;
  label?: Label;
  reason?: string;
} | null {
  const quantities = parseQuantities(text);
  if (topicId === 'budget') {
    for (const match of text.matchAll(/\d+(?:,\d{3})*(?:\.\d+)?[kKmM]\b/g)) {
      if (match.index === undefined) continue;
      const suffix = match[0].slice(-1).toLowerCase();
      const multiplier = suffix === 'k' ? 1_000 : 1_000_000;
      quantities.push({
        value: Number(match[0].slice(0, -1).replace(/,/g, '')) * multiplier,
        approx: false,
        start: match.index,
        end: match.index + match[0].length - 1,
      });
    }
    quantities.sort((left, right) => left.start - right.start);
  }

  for (const quantity of quantities) {
    const after = text.slice(quantity.end, quantity.end + 60);
    const before = text.slice(Math.max(0, quantity.start - 40), quantity.start);

    if (topicId === 'pages') {
      const unit = /^\s*-?\s*pages?\b/i.exec(after);
      if (unit) return { quantity, quote: quoteFromSpan(text, quantity.start, quantity.end + unit[0].length) };
    }

    if (topicId === 'revisions') {
      const unit = /^\s*(?:(?:rounds?\s+of)\s*)?revisions?\b/i.exec(after);
      if (unit) return { quantity, quote: quoteFromSpan(text, quantity.start, quantity.end + unit[0].length) };
    }

    if (topicId === 'budget') {
      if (!/\d/.test(text.slice(quantity.start, quantity.end))) continue;
      const precededByBudget = /\bbudget\b(?:\s+(?:is|of|around|about|under|up\s+to))?\s*[£$€₹]?\s*$/i.test(before);
      const precededByCurrency = /[£$€₹]\s*$/.test(before);
      const followedByMagnitude = /^\s*[kKmM]\b/.test(after);
      const sentenceStart = Math.max(
        text.lastIndexOf('.', quantity.start - 1),
        text.lastIndexOf('!', quantity.start - 1),
        text.lastIndexOf('?', quantity.start - 1),
        text.lastIndexOf(';', quantity.start - 1),
      ) + 1;
      const sentenceEndCandidates = ['.', '!', '?', ';']
        .map((punctuation) => text.indexOf(punctuation, quantity.end))
        .filter((index) => index >= 0);
      const sentenceEnd = sentenceEndCandidates.length ? Math.min(...sentenceEndCandidates) : text.length;
      const sentenceBefore = text.slice(sentenceStart, quantity.start);
      const sentenceAfter = text.slice(quantity.end, sentenceEnd);
      const nonMoneyUnit = /^\s*(?:pages?|days?|weeks?|months?|years?|revisions?|rounds?\s+of\s+revisions?|jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/i.test(after);
      if (nonMoneyUnit) continue;

      const currencyBefore = /(?:[£$€₹]|\b(?:rs\.?|inr|usd|eur|rupees?|dollars?))\s*$/i.exec(sentenceBefore);
      const currencyAfter = /^\s*(?:(?:rupees?|dollars?|rs\.?|inr|usd|eur|lakhs?)\b|[kKmM]\b)/i.exec(after);
      const bareAmountContext = /\b(?:around|about|budget|spend|pay|only)\b/i.test(`${sentenceBefore} ${sentenceAfter}`);
      if (currencyBefore || currencyAfter || precededByBudget || precededByCurrency || followedByMagnitude || bareAmountContext) {
        const currencyStart = currencyBefore
          ? sentenceStart + currencyBefore.index
          : precededByCurrency
            ? quantity.start - 1
            : quantity.start;
        const magnitude = /^\s*(?:[kKmM]\b|lakhs?\b)/i.exec(after);
        const suffixLength = currencyAfter?.[0].length ?? magnitude?.[0].length ?? 0;
        const hasCurrency = Boolean(currencyBefore || currencyAfter || precededByCurrency || followedByMagnitude);
        return {
          quantity,
          quote: quoteFromSpan(text, hasCurrency ? currencyStart : quantity.start, quantity.end + suffixLength),
          label: hasCurrency ? 'confirmed' : 'unclear',
          reason: hasCurrency
            ? 'A budget amount with its currency or unit was stated in your request.'
            : 'You gave an amount but not the currency or what it covers.',
        };
      }
    }
  }
  return null;
}

function humanAmount(amount: number): string {
  const words: Record<number, string> = {
    1: '1', 2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7', 8: '8', 9: '9', 10: '10',
    11: '11', 12: '12', 13: '13', 14: '14', 15: '15', 16: '16', 17: '17', 18: '18', 19: '19', 20: '20',
  };
  return words[amount] ?? String(amount);
}

function timeframeValue(timeframe: Timeframe, quote: Quote): string[] {
  if (timeframe.kind === 'relative' && timeframe.amount !== undefined && timeframe.unit) {
    const about = `About ${humanAmount(timeframe.amount)} ${timeframe.unit}${timeframe.amount === 1 ? '' : 's'}`;
    const suggestedDate = timeframe.date
      ? new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${timeframe.date}T00:00:00.000Z`))
      : '';
    return suggestedDate
      ? [about, `Suggested, not yet confirmed: approximately ${suggestedDate}`]
      : [about, `Your words: "${quote.text}"`];
  }
  return [quote.text];
}

export function analyze(text: string, projectType: ProjectType, options: AnalyzeOptions = { now: DEFAULT_NOW }): AnalysisWithValues {
  const topics = getTopicsForProject(projectType);
  const safeText = typeof text === 'string' ? text : '';
  const sentences = segmentSentences(safeText);
  const items: AnalyzedItem[] = [];
  const deadlineParse = parseTimeframeDetailed(safeText, options.now);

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

    if (topic.id === 'deadline') {
      const concrete = deadlineParse.matches.find((match) => match.kind === 'relative' || match.kind === 'absolute');
      const flexible = deadlineParse.matches.find((match) => match.kind === 'flexible');
      const timeframeVague = deadlineParse.matches.find((match) => match.kind === 'vague');
      const fallbackVague = findVagueMatchForTopic(safeText, topic.id, projectType);

      if (concrete) {
        const quote = quoteFromSpan(safeText, concrete.start, concrete.end);
        items.push({
          id: `${topic.id}-${quote.start}`,
          topicId: topic.id,
          topic: topic.topic,
          label: 'confirmed',
          quote,
          value: timeframeValue(concrete, quote),
          reason: 'A concrete timeframe was stated in your request.',
          priority: topic.priority,
          blocksWork,
        });
        continue;
      }

      if (flexible) {
        const quote = quoteFromSpan(safeText, flexible.start, flexible.end);
        items.push({
          id: `${topic.id}-${quote.start}`,
          topicId: topic.id,
          topic: topic.topic,
          label: 'confirmed',
          quote,
          value: [quote.text],
          reason: 'You said there is no fixed time pressure.',
          priority: topic.priority,
          blocksWork,
        });
        continue;
      }

      if (timeframeVague || fallbackVague) {
        const quote = timeframeVague
          ? quoteFromSpan(safeText, timeframeVague.start, timeframeVague.end)
          : fallbackVague!.quote;
        items.push({
          id: `${topic.id}-${quote.start}`,
          topicId: topic.id,
          topic: topic.topic,
          label: 'unclear',
          quote,
          reason: fallbackVague?.reason ?? 'This wording does not define a concrete deadline.',
          priority: topic.priority,
          blocksWork,
        });
        continue;
      }
    }

    // Preserve explicit monetary ranges, rather than taking the first amount.
    const range = topic.id === 'budget' ? /(?:[£$€₹]|\b(?:INR|USD|EUR|Rs\.?))\s*\d+(?:,\d{3})*(?:\.\d+)?\s*(?:to|[–—-])\s*(?:[£$€₹]|(?:INR|USD|EUR|Rs\.?)\s*)?\s*\d+(?:,\d{3})*(?:\.\d+)?(?:\s*(?:rupees|dollars))?/i.exec(safeText) : null;
    if (range) {
      const quote = quoteFromSpan(safeText, range.index, range.index + range[0].length);
      items.push({id: topic.id + '-' + quote.start, topicId: topic.id, topic: topic.topic, label: 'confirmed', quote, value: quote.text, reason: 'The client stated a budget range.', priority: topic.priority, blocksWork});
      continue;
    }

    // A feature mentioned as optional, undecided or merely a possibility is
    // not a confirmed requirement. Preserve the entire supporting sentence.
    const tentative = sentences.find(sentence =>
      findFirstMatch(sentence.text, [...topic.patterns, ...topic.negations]) &&
      /\b(?:not (?:yet )?(?:decided|sure)|undecided|might|maybe|possibly|whether|haven['’]t decided|may want|still deciding)\b/i.test(sentence.text)
    );
    if (tentative && topic.id !== 'budget') {
      const quote = quoteFromSpan(safeText, tentative.start, tentative.end);
      items.push({id: topic.id + '-' + quote.start, topicId: topic.id, topic: topic.topic, label: 'unclear', quote, reason: 'The client mentioned this but has not made a final decision.', priority: topic.priority, blocksWork});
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
    let patternQuote = findFirstMatch(safeText, topic.patterns);
    if (!patternQuote && projectType === 'website') {
      const explicit = topic.id === 'contact_form' ? ['\\b(?:a |the )?reservation form\\b'] :
        topic.id === 'integrations' ? ['\\b(?:address|location) and (?:a |the )?map\\b'] :
        topic.id === 'mobile_responsive' ? ['\\bresponsive layout\\b'] : [];
      // Only affirmative feature evidence; a new phrase must not bypass an
      // explicit exclusion, a conditional request or a hypothetical.
      const candidate = findFirstMatch(safeText, explicit);
      const sentence = candidate && findSentenceForOffset(sentences, candidate.start);
      if (candidate && sentence && !/\b(?:no|not|without|might|maybe|possibly|whether|if|may|could|consider|optional)\b/i.test(sentence.text)) patternQuote = candidate;
    }
    if (projectType === 'website' && topic.id === 'menu' && patternQuote && /^(?:(?:a|the) )?menu$/i.test(patternQuote.text.trim())) {
      // A restaurant menu is content; it does not specify the navigation.
      const following = safeText.slice(patternQuote.end, patternQuote.end + 35);
      const preceding = safeText.slice(Math.max(0, patternQuote.start - 25), patternQuote.start);
      if (/^\s+(?:page|text|items?|organis|organiz)/i.test(following) || /\b(?:our|café|cafe|restaurant|browse)\s*$/i.test(preceding)) {
        patternQuote = findFirstMatch(safeText, ['\\b(?:navigation(?: bar)?|navbar|header links|navigation menu|nav menu)\\b']);
      }
    }

    const quantityMatch = findQuantityTopicMatch(safeText, topic.id);

    if (quantityMatch) {
      items.push({
        id: `${topic.id}-${quantityMatch.quote.start}`,
        topicId: topic.id,
        topic: topic.topic,
        label: quantityMatch.label ?? 'confirmed',
        quote: quantityMatch.quote,
        value: quantityMatch.quantity.value,
        reason: quantityMatch.reason ?? 'A specific quantity was stated in your request.',
        priority: topic.priority,
        blocksWork,
      });
      continue;
    }

    // Capture explicit page names and existing assets without pretending that
    // the total page count or the delivery responsibility has been agreed.
    const partial = projectType === 'website' && topic.id === 'pages'
      ? /(?:^|\n)[ \t]*(?:a |the )?(?:home\s?page|menu page|contact page)\b[^\n.?!]*(?:[.!?]?\n[ \t]*(?:a |the )?(?:home\s?page|menu page|contact page)\b[^\n.?!]*)*/im.exec(safeText)
      : projectType === 'website' && topic.id === 'media_provider'
      ? /\b(?:we|I) (?:already )?have (?:a |our |my )?(?:logo|photographs?|photos?|images?)\b(?: and (?:photographs?|photos?|images?|(?:a )?logo)\b)?/i.exec(safeText)
      : null;
    if (partial && !patternQuote) {
      const original = partial[0].trim();
      const start = partial.index + partial[0].indexOf(original);
      const quote = quoteFromSpan(safeText, start, start + original.length);
      items.push({id: topic.id + '-' + start, topicId: topic.id, topic: topic.topic, label: 'unclear', quote, reason: topic.id === 'pages' ? 'Named pages are requested, but the final page count needs confirmation.' : 'The client owns assets; confirm delivery and any additional assets needed.', priority: topic.priority, blocksWork});
      continue;
    }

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

function findQuotes(text: string, sources: string[]): Quote[] {
  const hits: Quote[] = [];
  for (const source of sources) {
    for (const match of text.matchAll(new RegExp(source, 'gi'))) {
      if (match.index === undefined || !match[0]) continue;
      hits.push(quoteFromSpan(text, match.index, match.index + match[0].length));
    }
  }
  return hits.sort((a, b) => a.start - b.start);
}

export function analyzeWithTrace(
  text: string,
  projectType: ProjectType,
  options: AnalyzeOptions = { now: DEFAULT_NOW }
): AnalysisTrace {
  const analysis = analyze(text, projectType, options);
  const topics = getTopicsForProject(projectType);
  const deadlineParse = parseTimeframeDetailed(text, options.now);
  const traces: TopicTrace[] = topics.map((topic) => {
    const item = analysis.items.find((candidate) => candidate.topicId === topic.id);
    const vagueEntries = VAGUE_ENTRIES.filter((entry) => {
      const aliases = VAGUE_TOPIC_ALIASES[projectType][entry.topicId] ?? [];
      return entry.topicId === topic.id || aliases.includes(topic.id);
    });
    const vagueHits = findQuotes(text, vagueEntries.map((entry) => buildVagueRegex(entry.term).source));
    const negationHits = findQuotes(text, topic.negations);
    const matchedRuleIds = item?.label === 'confirmed' && item.quote
      ? topic.patterns.flatMap((source, index) => {
          const match = new RegExp(source, 'i').exec(text);
          return match && match.index === item.quote?.start ? [`${topic.id}.pattern.${index}`] : [];
        })
      : [];

    const quantity = findQuantityTopicMatch(text, topic.id);
    if (quantity && quantity.quote.start === item?.quote?.start) {
      matchedRuleIds.push(`${topic.id}.quantity`);
    }

    if (topic.id === 'deadline') {
      const timeMatch = deadlineParse.matches.find((match) => match.start === item?.quote?.start && match.end === item?.quote?.end);
      if (timeMatch) matchedRuleIds.push(`deadline.time.${timeMatch.kind}`);
    }

    const allVagueHits = topic.id === 'deadline'
      ? [...vagueHits, ...deadlineParse.matches.filter((match) => match.kind === 'vague').map((match) => quoteFromSpan(text, match.start, match.end))]
      : vagueHits;
    const uniqueVagueHits = allVagueHits.filter((hit, index) =>
      allVagueHits.findIndex((other) => other.start === hit.start && other.end === hit.end) === index
    );

    const candidatesRejected: RejectedTimeCandidate[] = topic.id === 'deadline' ? deadlineParse.rejected : [];
    if (topic.id !== 'deadline') {
      for (const quantity of parseQuantities(text)) {
        if (quantity.value > 0 && !findQuantityTopicMatch(text, topic.id)) {
          const raw = text.slice(quantity.start, quantity.end);
          if (raw) candidatesRejected.push({ text: raw, start: quantity.start, end: quantity.end, reason: `Quantity is not followed by a ${topic.id} unit or context.` });
        }
      }
    }

    return {
      topicId: topic.id,
      label: item?.label ?? 'missing',
      reason: item?.reason ?? 'Not mentioned in your request.',
      matchedRuleIds,
      vagueHits: uniqueVagueHits,
      negationHits,
      candidatesRejected,
    };
  });

  return { analysis, topics: traces };
}
