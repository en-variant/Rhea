import { afterEach, describe, expect, it, vi } from 'vitest';
import { analyze } from '@/lib/engine';
import { fetchAiQuestions } from './browser';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('AI question browser client', () => {
  it('keeps the loading state visible for fast offline fallback responses', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-13T00:00:00Z'));
    const startedAt = Date.now();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        status: 'ok',
        source: 'fallback',
        message: 'Offline suggestions.',
        questions: [1, 2, 3].map((id) => ({
          itemId: `ai-offline-${id}`,
          topicId: `ai-offline-${id}`,
          text: 'Question?',
          whyItMatters: 'Reason',
          options: [],
        })),
      }),
    }));

    const resultPromise = fetchAiQuestions(analyze('Build a modern website quickly.', 'website'), 'request-hash');
    await vi.advanceTimersByTimeAsync(500);
    const result = await resultPromise;

    expect(result).toMatchObject({
      status: 'ready',
      source: 'fallback',
      message: 'Offline suggestions.',
    });
    expect(Date.now() - startedAt).toBeGreaterThanOrEqual(500);
  });
});
