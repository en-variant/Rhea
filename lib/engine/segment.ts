export interface SentenceSegment {
  text: string;
  start: number;
  end: number;
}

/**
 * Splits text into sentences while preserving exact character offsets into the original string.
 * Uses Intl.Segmenter when available, falling back to a punctuation-based regex splitter.
 */
export function segmentSentences(text: string): SentenceSegment[] {
  if (!text) return [];

  if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
    const segmenter = new Intl.Segmenter('en', { granularity: 'sentence' });
    const segments: SentenceSegment[] = [];

    for (const part of segmenter.segment(text)) {
      const start = part.index;
      const raw = part.segment;
      const trimmedLeft = raw.length - raw.trimStart().length;
      const trimmedRight = raw.length - raw.trimEnd().length;
      const adjStart = start + trimmedLeft;
      const adjEnd = start + raw.length - trimmedRight;
      if (adjEnd > adjStart) {
        segments.push({
          text: text.slice(adjStart, adjEnd),
          start: adjStart,
          end: adjEnd,
        });
      }
    }
    return segments;
  }

  // Regex fallback preserving exact offsets
  const segments: SentenceSegment[] = [];
  const regex = /[^.!?\n]+(?:[.!?]+|\n|$)/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    const raw = match[0];
    const trimmedLeft = raw.length - raw.trimStart().length;
    const trimmedRight = raw.length - raw.trimEnd().length;
    const start = match.index + trimmedLeft;
    const end = match.index + raw.length - trimmedRight;
    if (end > start) {
      segments.push({
        text: text.slice(start, end),
        start,
        end,
      });
    }
  }
  return segments;
}
