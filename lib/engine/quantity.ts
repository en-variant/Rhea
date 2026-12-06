export interface QuantityMatch {
  value: number;
  approx: boolean;
  start: number;
  end: number;
}

const NUMBER_WORDS: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
  twenty: 20,
};

const NUMBER_WORD_SOURCE = Object.keys(NUMBER_WORDS).join('|');
const QUANTITY_SOURCE = `(?:half\\s+a|a\\s+couple\\s+of|an?(?!\\s+(?:${NUMBER_WORD_SOURCE})\\b)|\\d+(?:,\\d{3})*(?:\\.\\d+)?|${NUMBER_WORD_SOURCE})`;
const QUANTITY_REGEX = new RegExp(`\\b${QUANTITY_SOURCE}\\b`, 'gi');

function parseMatchedQuantity(raw: string): { value: number; approx: boolean } | null {
  const normalized = raw.toLowerCase().replace(/\s+/g, ' ').trim();
  if (normalized === 'half a') return { value: 0.5, approx: true };
  if (normalized === 'a couple of') return { value: 2, approx: true };
  if (normalized === 'a' || normalized === 'an') return { value: 1, approx: true };
  if (Object.prototype.hasOwnProperty.call(NUMBER_WORDS, normalized)) {
    return { value: NUMBER_WORDS[normalized], approx: false };
  }
  const parsed = Number(normalized.replace(/,/g, ''));
  return Number.isFinite(parsed) ? { value: parsed, approx: false } : null;
}

export function parseQuantities(text: string): QuantityMatch[] {
  if (!text) return [];
  const quantities: QuantityMatch[] = [];
  const regex = new RegExp(QUANTITY_REGEX.source, QUANTITY_REGEX.flags);
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text))) {
    const parsed = parseMatchedQuantity(match[0]);
    if (!parsed) continue;
    quantities.push({
      ...parsed,
      start: match.index,
      end: match.index + match[0].length,
    });
    if (match[0].length === 0) regex.lastIndex += 1;
  }

  return quantities;
}

export function parseQuantity(text: string): QuantityMatch | null {
  return parseQuantities(text)[0] ?? null;
}

export function quantitySource(): string {
  return QUANTITY_SOURCE;
}
