import type { Item, Quote } from '@/lib/schemas';

export interface EvidenceSegment {
  start: number;
  end: number;
  text: string;
  items: Item[];
}

/** A source link is valid only when its offsets AND exact text match the input. */
export function verifiedQuote(originalText: string, item: Item): Quote | undefined {
  const quote = item.quote;
  if (item.label === 'missing' || !quote ||
    !Number.isInteger(quote.start) || !Number.isInteger(quote.end) ||
    quote.start < 0 || quote.end > originalText.length || quote.start >= quote.end ||
    originalText.slice(quote.start, quote.end) !== quote.text) return undefined;
  return quote;
}

/**
 * Partition the source at all verified quote boundaries, preserving every character
 * exactly once. One segment can link to multiple requirements without losing any.
 */
export function buildEvidenceSegments(originalText: string, items: Item[]): EvidenceSegment[] {
  const evidence = items.flatMap((item) => {
    const quote = verifiedQuote(originalText, item);
    return quote ? [{ item, quote }] : [];
  });
  const boundaries = [...new Set([0, originalText.length,
    ...evidence.flatMap(({ quote }) => [quote.start, quote.end])])].sort((a, b) => a - b);

  return boundaries.slice(0, -1).map((start, index) => {
    const end = boundaries[index + 1];
    return {
      start,
      end,
      text: originalText.slice(start, end),
      items: evidence.filter(({ quote }) => quote.start <= start && end <= quote.end)
        .map(({ item }) => item),
    };
  });
}

export function questionIndexForItem(items: Item[], itemId: string): number {
  // Same order as Decide and the Zustand question index: the engine orders priority.
  return items.filter((item) => item.label !== 'confirmed').findIndex((item) => item.id === itemId);
}
