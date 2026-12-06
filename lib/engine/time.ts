import { parseQuantities } from './quantity';

export type TimeframeKind = 'relative' | 'absolute' | 'vague' | 'flexible';
export interface Timeframe {
  kind: TimeframeKind;
  amount?: number;
  unit?: string;
  date?: string;
  start: number;
  end: number;
}

export interface RejectedTimeCandidate {
  text: string;
  start: number;
  end: number;
  reason: string;
}

export interface TimeframeParseResult {
  matches: Timeframe[];
  rejected: RejectedTimeCandidate[];
}

const DEFAULT_NOW = new Date('2026-12-06T00:00:00.000Z');
const UNIT_SOURCE = 'days?|weeks?|wks?|wk|fortnights?|months?|mos?|mo|years?';
const UNITS: Record<string, string> = {
  day: 'day', days: 'day',
  week: 'week', weeks: 'week', wk: 'week', wks: 'week',
  fortnight: 'fortnight', fortnights: 'fortnight',
  month: 'month', months: 'month', mo: 'month', mos: 'month',
  year: 'year', years: 'year',
};
const VAGUE_PHRASES = [
  'quickly', 'quick', 'asap', 'soon', 'urgent', 'urgently', 'rush', 'fast',
  'right away', 'immediately', 'shortly', 'a few weeks', 'few weeks',
  'a month or two', 'month or two', 'before diwali',
];
const MONTHS: Record<string, number> = {
  january: 0, jan: 0, february: 1, feb: 1, march: 2, mar: 2, april: 3, apr: 3,
  may: 4, june: 5, jun: 5, july: 6, jul: 6, august: 7, aug: 7, september: 8,
  sep: 8, sept: 8, october: 9, oct: 9, november: 10, nov: 10, december: 11, dec: 11,
};
const WEEKDAYS: Record<string, number> = {
  sunday: 0, monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6,
};

function utcDate(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function addUnit(now: Date, amount: number, unit: string): Date {
  const result = utcDate(now);
  if (unit === 'day') result.setUTCDate(result.getUTCDate() + amount);
  if (unit === 'week') result.setUTCDate(result.getUTCDate() + amount * 7);
  if (unit === 'fortnight') result.setUTCDate(result.getUTCDate() + amount * 14);
  if (unit === 'month') {
    const day = result.getUTCDate();
    result.setUTCDate(1);
    result.setUTCMonth(result.getUTCMonth() + amount);
    const lastDay = new Date(Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0)).getUTCDate();
    result.setUTCDate(Math.min(day, lastDay));
  }
  if (unit === 'year') result.setUTCFullYear(result.getUTCFullYear() + amount);
  return result;
}

function iso(date: Date): string {
  return utcDate(date).toISOString().slice(0, 10);
}

function candidate(text: string, kind: TimeframeKind, start: number, end: number, fields: Partial<Timeframe> = {}): Timeframe {
  return { kind, start, end, ...fields };
}

function addAbsoluteDate(
  text: string,
  now: Date,
  start: number,
  end: number,
  year: number,
  month: number,
  day: number
): { match?: Timeframe; rejected?: RejectedTimeCandidate } {
  const date = new Date(Date.UTC(year, month, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month || date.getUTCDate() !== day) {
    return { rejected: { text: text.slice(start, end), start, end, reason: 'Invalid calendar date.' } };
  }
  if (date < utcDate(now)) {
    return { rejected: { text: text.slice(start, end), start, end, reason: 'The date is in the past.' } };
  }
  return { match: candidate(text, 'absolute', start, end, { date: iso(date) }) };
}

function findAll(regex: RegExp, text: string): RegExpExecArray[] {
  const results: RegExpExecArray[] = [];
  const matcher = new RegExp(regex.source, regex.flags.includes('g') ? regex.flags : `${regex.flags}g`);
  let match: RegExpExecArray | null;
  while ((match = matcher.exec(text))) {
    results.push(match);
    if (!match[0].length) matcher.lastIndex += 1;
  }
  return results;
}

export function parseTimeframeDetailed(text: string, now: Date = DEFAULT_NOW): TimeframeParseResult {
  if (!text) return { matches: [], rejected: [] };
  const matches: Timeframe[] = [];
  const rejected: RejectedTimeCandidate[] = [];
  const occupiedVague: Array<{ start: number; end: number }> = [];

  for (const phrase of ['no rush', 'no deadline']) {
    for (const match of findAll(new RegExp(`\\b${phrase.replace(/ /g, '\\s+')}\\b`, 'gi'), text)) {
      matches.push(candidate(text, 'flexible', match.index, match.index + match[0].length));
    }
  }

  for (const phrase of VAGUE_PHRASES) {
    const regex = new RegExp(`\\b${phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+')}\\b`, 'gi');
    for (const match of findAll(regex, text)) {
      const start = match.index;
      const end = start + match[0].length;
      matches.push(candidate(text, 'vague', start, end));
      occupiedVague.push({ start, end });
    }
  }

  const monthNames = Object.keys(MONTHS).join('|');
  const weekdays = Object.keys(WEEKDAYS).join('|');

  for (const match of findAll(/\b(?:by\s+)?end\s+of\s+(?:the\s+)?month\b/gi, text)) {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0));
    matches.push(candidate(text, 'absolute', match.index, match.index + match[0].length, { date: iso(date) }));
  }

  for (const match of findAll(new RegExp(`\\b(?:by\\s+)?end\\s+of\\s+(?:the\\s+)?(${monthNames})\\b`, 'gi'), text)) {
    const monthName = match[1].toLowerCase();
    let year = now.getUTCFullYear();
    const month = MONTHS[monthName];
    if (month < now.getUTCMonth() || (month === now.getUTCMonth() && now.getUTCDate() > 1)) year += 1;
    const day = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const parsed = addAbsoluteDate(text, now, match.index, match.index + match[0].length, year, month, day);
    if (parsed.match) matches.push(parsed.match);
    if (parsed.rejected) rejected.push(parsed.rejected);
  }

  for (const match of findAll(new RegExp(`\\b(?:by|before|on)\\s+(\\d{1,2})\\s+(${monthNames})(?:\\s*,?\\s*(\\d{4}))?\\b`, 'gi'), text)) {
    const day = Number(match[1]);
    const month = MONTHS[match[2].toLowerCase()];
    let year = match[3] ? Number(match[3]) : now.getUTCFullYear();
    const proposed = new Date(Date.UTC(year, month, day));
    if (!match[3] && proposed < utcDate(now)) year += 1;
    const parsed = addAbsoluteDate(text, now, match.index, match.index + match[0].length, year, month, day);
    if (parsed.match) matches.push(parsed.match);
    if (parsed.rejected) rejected.push(parsed.rejected);
  }

  for (const match of findAll(new RegExp(`\\b(?:(?:by|before|on)\\s+)?(\\d{1,2})[/-](\\d{1,2})(?:[/-](\\d{2,4}))?\\b`, 'gi'), text)) {
    const day = Number(match[1]);
    const month = Number(match[2]) - 1;
    let year = match[3] ? Number(match[3]) : now.getUTCFullYear();
    if (year < 100) year += year >= 70 ? 1900 : 2000;
    const proposed = new Date(Date.UTC(year, month, day));
    if (!match[3] && proposed < utcDate(now)) year += 1;
    const parsed = addAbsoluteDate(text, now, match.index, match.index + match[0].length, year, month, day);
    if (parsed.match) matches.push(parsed.match);
    if (parsed.rejected) rejected.push(parsed.rejected);
  }

  for (const match of findAll(new RegExp(`\\bby\\s+(${weekdays})\\b`, 'gi'), text)) {
    const day = WEEKDAYS[match[1].toLowerCase()];
    const date = utcDate(now);
    const delta = ((day - date.getUTCDay() + 7) % 7) || 7;
    date.setUTCDate(date.getUTCDate() + delta);
    matches.push(candidate(text, 'absolute', match.index, match.index + match[0].length, { date: iso(date) }));
  }

  for (const match of findAll(/\b(?:by\s+)?tomorrow\b/gi, text)) {
    const date = addUnit(now, 1, 'day');
    matches.push(candidate(text, 'relative', match.index, match.index + match[0].length, { amount: 1, unit: 'day', date: iso(date) }));
  }

  for (const match of findAll(/\b(?:by\s+)?(next|this)\s+(week|month)\b/gi, text)) {
    const modifier = match[1].toLowerCase();
    const unit = match[2].toLowerCase();
    const prefix = text.slice(Math.max(0, match.index - 45), match.index);
    if (modifier === 'next' && !/\bby\s*$/i.test(prefix) && /\b(?:send|provide|supply|share|deliver)\s+(?:the\s+)?(?:photos?|images?|assets|content|text)\s*$/i.test(prefix)) {
      const start = match.index;
      const end = match.index + match[0].length;
      matches.push(candidate(text, 'vague', start, end));
      rejected.push({ text: match[0], start, end, reason: 'This describes when materials will be provided, not the project deadline.' });
      continue;
    }
    if (modifier === 'this') {
      const date = addUnit(now, 1, unit);
      matches.push(candidate(text, 'relative', match.index, match.index + match[0].length, { amount: 1, unit, date: iso(date) }));
    } else {
      const date = addUnit(now, 1, unit);
      matches.push(candidate(text, 'relative', match.index, match.index + match[0].length, { amount: 1, unit, date: iso(date) }));
    }
  }

  for (const quantity of parseQuantities(text)) {
    if (occupiedVague.some((span) => quantity.start >= span.start && quantity.end <= span.end)) continue;
    const after = text.slice(quantity.end, Math.min(text.length, quantity.end + 45));
    const unitMatch = new RegExp(`^\\s*(?:-\\s*)?(${UNIT_SOURCE})\\b`, 'i').exec(after);
    if (!unitMatch) continue;
    const unitKey = unitMatch[1].toLowerCase();
    const unit = UNITS[unitKey];
    if (!unit) continue;

    const fullEnd = quantity.end + unitMatch[0].length;
    const prefix = text.slice(Math.max(0, quantity.start - 30), quantity.start);
    const suffix = text.slice(fullEnd, Math.min(text.length, fullEnd + 30));

    if (/^\s*(?:ago|earlier|before)\b/i.test(suffix) || /^\s*of\s+experience\b/i.test(suffix)) {
      rejected.push({ text: text.slice(quantity.start, fullEnd), start: quantity.start, end: fullEnd, reason: /ago|earlier|before/i.test(suffix) ? 'Past reference, not a future deadline.' : 'Describes experience duration, not a delivery deadline.' });
      continue;
    }

    if (/^-to-month\b/i.test(suffix)) {
      rejected.push({ text: text.slice(quantity.start, fullEnd), start: quantity.start, end: fullEnd, reason: 'Recurring month-to-month term, not a project deadline.' });
      continue;
    }

    if (/^\s*or\s+(?:a\s+)?two\b/i.test(suffix)) {
      const end = fullEnd + suffix.match(/^\s*or\s+(?:a\s+)?two\b/i)![0].length;
      matches.push(candidate(text, 'vague', quantity.start, end));
      continue;
    }

    const start = /\b(?:no later than|within|inside|in|by|after|over|takes)\s*$/i.exec(prefix)?.index;
    const matchStart = start === undefined ? quantity.start : Math.max(0, quantity.start - prefix.length + start);
    const date = addUnit(now, quantity.value, unit);
    matches.push(candidate(text, 'relative', matchStart, fullEnd, {
      amount: quantity.value,
      unit,
      date: iso(date),
    }));
  }

  for (const match of findAll(/\bbefore\s+([A-Z][a-z]+)\b/g, text)) {
    const term = match[1].toLowerCase();
    if (MONTHS[term] !== undefined || WEEKDAYS[term] !== undefined) continue;
    const start = match.index;
    const end = start + match[0].length;
    matches.push(candidate(text, 'vague', start, end));
  }

  for (const match of findAll(/\b(?:last\s+month|month-to-month|monthly\s+updates)\b/gi, text)) {
    rejected.push({ text: match[0], start: match.index, end: match.index + match[0].length, reason: 'This is a past reference or recurring interval, not a project deadline.' });
  }

  const deduped = matches.filter((match, index) => {
    const hasLongerSameKind = matches.some((other, otherIndex) =>
      otherIndex !== index && other.kind === match.kind &&
      other.start <= match.start && other.end >= match.end &&
      (other.end - other.start) > (match.end - match.start)
    );
    return !hasLongerSameKind;
  }).sort((a, b) => a.start - b.start || b.end - a.end);

  return { matches: deduped, rejected };
}

export function parseTimeframe(text: string, now: Date = DEFAULT_NOW): Timeframe[] {
  return parseTimeframeDetailed(text, now).matches;
}
