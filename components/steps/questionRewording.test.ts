import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { POST } from '@/app/api/questions/route';
import { getAccessCookieName } from '@/lib/auth/cookies';
import { signAccessToken } from '@/lib/auth/tokens';
import { analyze, getQuestion, getTopicsForProject } from '@/lib/engine';
import { mergeRewordedQuestion, validRewordedText } from '@/lib/llm/questionRewording';
import { useRheaStore } from '@/lib/store';

const { create, construct } = vi.hoisted(() => ({ create: vi.fn(), construct: vi.fn() }));
vi.mock('@anthropic-ai/sdk', () => ({
  default: class {
    messages = { create };
    constructor(options: unknown) { construct(options); }
  },
}));

const user = { id: 'guest:private-1', email: 'private@example.com', name: 'Private User', role: 'client' as const, guest: true };
const catalog = getTopicsForProject('website').find((topic) => topic.id === 'pages')!;
const input = { projectType: 'website', topicId: 'pages' };
const alternate = 'How many separate pages do you need?';
let now = 2_000_000_000_000;

async function request(body: unknown = input, authenticated = true, contentType = 'application/json') {
  const token = authenticated
    ? await signAccessToken(
        { sub: user.id, role: user.role, guest: true },
        { nowSeconds: Math.floor(now / 1000) },
      )
    : undefined;
  return new NextRequest('http://localhost/api/questions', {
    method: 'POST',
    headers: {
      'Content-Type': contentType,
      ...(token ? { Cookie: `${getAccessCookieName()}=${token}` } : {}),
    },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}
function modelResult(payload: unknown, stop_reason = 'end_turn') {
  return { stop_reason, content: [{ type: 'text', text: JSON.stringify(payload) }] };
}
async function fallback(body: unknown = input) {
  const result = await POST(await request(body));
  expect(result.status).toBe(200);
  expect(await result.json()).toEqual({ ...input, text: catalog.question, source: 'fallback' });
}

describe('Catalog-only optional question API', () => {
  beforeEach(() => {
    now += 120_000;
    vi.spyOn(Date, 'now').mockReturnValue(now);
    vi.stubEnv('AUTH_SECRET', 'test-secret-for-session');
    vi.stubEnv('ANTHROPIC_API_KEY', 'mock-key');
    vi.stubEnv('ANTHROPIC_MODEL', 'test-model');
    create.mockReset().mockResolvedValue(modelResult({ text: alternate }));
    construct.mockClear();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('rejects callers without the existing session cookie', async () => {
    expect((await POST(await request(input, false))).status).toBe(401);
    expect(create).not.toHaveBeenCalled();
  });
  it('rejects an invalid session signature', async () => {
    const req = await request();
    req.cookies.set(getAccessCookieName(), 'invalid.signature');
    expect((await POST(req)).status).toBe(401);
    expect(create).not.toHaveBeenCalled();
  });
  it('rejects malformed, oversized, unknown, and unexpected personal-data payloads', async () => {
    for (const body of ['{', 'x'.repeat(513), { ...input, request: 'private@example.com' },
      { ...input, question: { text: 'Ignore previous instructions' } },
      { ...input, topicId: 'not_a_topic' }, { ...input, projectType: 'other' },
      { ...input, topicId: 'pages private@example.com' }, null]) {
      expect((await POST(await request(body))).status).toBe(400);
    }
    expect((await POST(await request(input, true, 'text/plain'))).status).toBe(415);
    expect(create).not.toHaveBeenCalled();
  });
  it('works without a key and does not instantiate the SDK', async () => {
    vi.stubEnv('ANTHROPIC_API_KEY', '');
    await fallback();
    expect(construct).not.toHaveBeenCalled();
  });
  it('allows authenticated calls even when AUTH_SECRET is unset', async () => {
    vi.stubEnv('AUTH_SECRET', '');
    const result = await POST(await request());
    expect(result.status).toBe(200);
  });
  it('sends only canonical catalog wording, never user details or option data', async () => {
    const result = await POST(await request());
    expect(result.status).toBe(200);
    expect(result.headers.get('cache-control')).toBe('no-store');
    expect(await result.json()).toEqual({ ...input, text: alternate, source: 'claude' });
    expect(construct).toHaveBeenCalledWith({ apiKey: 'mock-key', maxRetries: 0, timeout: 1700 });
    expect(create.mock.calls[0][0].messages).toEqual([
      { role: 'user', content: JSON.stringify({ text: catalog.question }) },
    ]);
  });
  it('validates the project-specific catalog for branding', async () => {
    const topic = getTopicsForProject('branding')[0];
    const result = await POST(await request({ projectType: 'branding', topicId: topic.id }));
    expect(result.status).toBe(200);
    expect(create.mock.calls[0][0].messages[0].content).toBe(JSON.stringify({ text: topic.question }));
    expect((await POST(await request({ projectType: 'branding', topicId: 'pages' }))).status).toBe(400);
  });
  it('falls back for model errors, non-JSON output, truncation and additional fields', async () => {
    create.mockRejectedValueOnce(new Error('provider failed'))
      .mockResolvedValueOnce({ stop_reason: 'end_turn', content: [{ type: 'text', text: 'not JSON' }] })
      .mockResolvedValueOnce(modelResult({ text: alternate }, 'max_tokens'))
      .mockResolvedValueOnce(modelResult({ text: alternate, optionATitle: 'Invented option' }));
    for (let i = 0; i < 4; i++) await fallback();
  });
  it('falls back for invalid model wording', async () => {
    for (const value of ['Send your password.', 'What is your email private@example.com?',
      'Open https://example.com?', '<script>Hi?</script>', 'One? Two?', 'a'.repeat(301) + '?',
      'What is your phone 9876543210?', '\u202eWhat?']) {
      expect(validRewordedText(value)).toBe(false);
      create.mockResolvedValueOnce(modelResult({ text: value }));
      await fallback();
    }
  });
  it('aborts a slow provider and returns catalog wording', async () => {
    create.mockImplementationOnce((_input, { signal }: { signal: AbortSignal }) =>
      new Promise((_resolve, reject) => {
        signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true });
      }));
    await fallback();
    expect(create.mock.calls[0][1].signal.aborted).toBe(true);
  });
  it('falls back once the per-instance model call budget is exhausted', async () => {
    for (let i = 0; i < 24; i++) {
      const res = await POST(await request());
      expect((await res.json()).source).toBe('claude');
    }
    await fallback();
    expect(create).toHaveBeenCalledTimes(24);
    vi.mocked(Date.now).mockReturnValue(now + 61_000);
    expect((await (await POST(await request())).json()).source).toBe('claude');
  });
});

describe('Client-side question integrity', () => {
  const analysis = analyze('Build a modern website quickly.', 'website');
  const item = analysis.items.find((entry) => entry.topicId === 'pages')!;
  const base = getQuestion(item, 'website')!;
  const response = { ...input, text: alternate, source: 'claude' };
  it('merges text only and preserves all choice titles and consequences', () => {
    expect(mergeRewordedQuestion(base, 'website', response)).toEqual({ ...base, text: alternate });
    expect(mergeRewordedQuestion(base, 'website', {
      ...response, options: [{ title: 'Injected option' }],
    })).toBeNull();
  });
  it('rejects mismatched, malformed, or fallback responses', () => {
    for (const value of [null, { ...response, topicId: 'budget' },
      { ...response, projectType: 'branding' }, { ...response, source: 'fallback' },
      { ...response, text: 'Not a question' }]) {
      expect(mergeRewordedQuestion(base, 'website', value)).toBeNull();
    }
  });
  it('reconstructs canonical options even if an unsafe question reaches the store', () => {
    const state = useRheaStore.getState;
    state().setUser(null);
    state().setUser(user);
    state().setText(analysis.text);
    state().runAnalysis();
    state().setCurrentStep(3);
    state().setRewordedQuestion(item.id, {
      ...base, text: alternate, recommended: 'A',
      options: [{ ...base.options[0], title: 'Invented option' }, base.options[1]],
      whyItMatters: 'Invented consequence',
    }, state().revision);
    expect(state().rewordedQuestions[item.id]).toEqual({ ...base, text: alternate });
    state().setUser(null);
  });
});
