import { afterEach, describe, expect, it, vi } from 'vitest';
import { GET as healthGet } from '@/app/api/health/route';
import * as aiClient from '@/lib/ai/client';
import { generateAiQuestions } from '@/lib/ai/pipeline';
import { useRheaStore } from '@/lib/store';

function makeValidQuestion(id: string, topic: string, quote: string) {
  return {
    id,
    topic,
    question: `How should ${topic.toLowerCase()} work on your site?`,
    whyItMatters: `Helps plan ${topic.toLowerCase()} clearly.`,
    priority: 2 as const,
    basis: { quote },
    options: [
      {
        title: 'Simple setup',
        plain: `Keep ${topic.toLowerCase()} quick to scan.`,
        time: 'shorter' as const,
        work: 'shorter' as const,
        cost: 'shorter' as const,
        whatChanges: 'Uses a compact section.',
        effort: 1 as const,
        reference: { kind: 'tradeoff' as const },
      },
      {
        title: 'Detailed layout',
        plain: `Give ${topic.toLowerCase()} extra space and filters.`,
        time: 'longer' as const,
        work: 'longer' as const,
        cost: 'longer' as const,
        whatChanges: 'Adds dedicated sub-views.',
        effort: 2 as const,
        reference: { kind: 'tradeoff' as const },
      },
    ],
  };
}

describe('Prompt 9: AI questions reliability & stage reasons', () => {
  const prevEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...prevEnv };
    vi.restoreAllMocks();
    useRheaStore.setState({
      analysis: null,
      aiConsent: 'unset',
      aiEnabled: false,
      aiQuestions: { status: 'idle', questions: [], requestHash: null },
      aiRegeneratedHash: null,
      aiTryCount: 0,
    });
  });

  it('/api/health reports ok and ai boolean', async () => {
    delete process.env.AI_BASE_URL;
    const res1 = await healthGet();
    const json1 = await res1.json();
    expect(json1.ok).toBe(true);
    expect(json1.ai).toBe(false);

    process.env.AI_BASE_URL = 'https://example.com/v1';
    process.env.AI_API_KEY = 'secret';
    process.env.AI_MODEL = 'model-x';
    const res2 = await healthGet();
    const json2 = await res2.json();
    expect(json2.ok).toBe(true);
    expect(json2.ai).toBe(true);
  });

  it('returns stageReason disabled when AI env vars are absent', async () => {
    delete process.env.AI_BASE_URL;
    const result = await generateAiQuestions({
      request: 'We run a neighbourhood cafe with pastries and brunch.',
      existingTopics: [],
    });
    expect(result.status).toBe('disabled');
    expect(result.stageReason).toBe('disabled');
  });

  it('maps HTTP errors and timeouts to provider_http_<code> and provider_timeout', async () => {
    process.env.AI_BASE_URL = 'https://example.com/v1';
    process.env.AI_API_KEY = 'secret';
    process.env.AI_MODEL = 'model-x';

    vi.spyOn(aiClient, 'chatJson').mockRejectedValueOnce(
      new aiClient.AiClientError('http', 'HTTP 502', 502),
    );
    const httpFail = await generateAiQuestions({
      request: 'We run a neighbourhood cafe with pastries and brunch.',
      existingTopics: [],
    });
    expect(httpFail.status).toBe('failed');
    expect(httpFail.stageReason).toBe('provider_http_502');

    vi.spyOn(aiClient, 'chatJson').mockRejectedValueOnce(
      new aiClient.AiClientError('timeout', 'Timed out'),
    );
    const timeoutFail = await generateAiQuestions({
      request: 'We run a neighbourhood cafe with pastries and brunch.',
      existingTopics: [],
    });
    expect(timeoutFail.status).toBe('failed');
    expect(timeoutFail.stageReason).toBe('provider_timeout');
  });

  it('recovers from prose + code fences and top-level array, and drops one bad question without hiding good ones', async () => {
    process.env.AI_BASE_URL = 'https://example.com/v1';
    process.env.AI_API_KEY = 'secret';
    process.env.AI_MODEL = 'model-x';

    const request =
      'Our cosy cafe serves seasonal pastries, specialty coffee, weekend brunch reservations, and private events.';
    const payload = [
      makeValidQuestion('ai-pastries', 'Pastry menu', 'seasonal pastries'),
      { id: 'bad-missing-fields' }, // 1 invalid item must not hide good ones
      makeValidQuestion('ai-brunch', 'Brunch booking', 'weekend brunch reservations'),
      makeValidQuestion('ai-events', 'Private events', 'private events'),
    ];

    vi.spyOn(aiClient, 'chatJson')
      .mockResolvedValueOnce(
        `Here is your JSON:\n\`\`\`json\n${JSON.stringify(payload)}\n\`\`\`\nDone!`,
      )
      .mockResolvedValueOnce(
        JSON.stringify([
          { id: 'ai-pastries', verdict: 'pass', reasons: [], note: 'ok' },
          { id: 'ai-brunch', verdict: 'pass', reasons: [], note: 'ok' },
          { id: 'ai-events', verdict: 'pass', reasons: [], note: 'ok' },
        ]),
      );

    const res = await generateAiQuestions({ request, existingTopics: [] });
    expect(res.status).toBe('ok');
    expect(res.stageReason).toBe('ok');
    expect(res.questions).toHaveLength(3);
    expect(res.dropped).toEqual([
      { index: 1, stage: 'validate', reason: 'schema_invalid' },
    ]);
  });

  it('allows up to 3 manual Try again attempts and never caches failed/empty as ready', () => {
    useRheaStore.setState({
      analysis: {
        text: 'Cafe request',
        projectType: 'website',
        items: [],
      } as never,
      aiConsent: 'accepted',
      aiEnabled: true,
    });

    const hash = 'hash-1';
    expect(useRheaStore.getState().startAiQuestions(hash, false)).toBe(true);
    useRheaStore.getState().completeAiQuestions(hash, 'ready', []); // < 3 must fail
    expect(useRheaStore.getState().aiQuestions.status).toBe('failed');

    expect(useRheaStore.getState().startAiQuestions(hash, true)).toBe(true);
    useRheaStore.getState().completeAiQuestions(hash, 'failed', []);
    expect(useRheaStore.getState().startAiQuestions(hash, true)).toBe(true);
    useRheaStore.getState().completeAiQuestions(hash, 'failed', []);
    expect(useRheaStore.getState().startAiQuestions(hash, true)).toBe(true);
    useRheaStore.getState().completeAiQuestions(hash, 'failed', []);
    expect(useRheaStore.getState().startAiQuestions(hash, true)).toBe(false);
  });
});
