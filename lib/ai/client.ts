import Anthropic from '@anthropic-ai/sdk';

export type AiClientErrorCode = 'disabled' | 'timeout' | 'http' | 'empty' | 'invalid_response' | 'configuration';
export class AiClientError extends Error {
  constructor(
    public readonly code: AiClientErrorCode,
    message: string,
    public readonly statusCode?: number,
  ) {
    super(message);
    this.name = 'AiClientError';
  }
}

export interface ChatJsonInput {
  system: string;
  user: string;
  maxTokens: number;
  temperature: number;
}

const DEFAULT_MODEL = 'claude-haiku-5-5';

function getApiKey(): string | undefined {
  return process.env.AI_API_KEY?.trim() || process.env.ANTHROPIC_API_KEY?.trim() || undefined;
}

export function aiModel(): string {
  return process.env.AI_MODEL?.trim() || process.env.ANTHROPIC_MODEL?.trim() || DEFAULT_MODEL;
}

export function aiConfigured(): boolean {
  return Boolean(getApiKey());
}

function getBaseUrl(): string | undefined {
  const rawBaseUrl = process.env.AI_BASE_URL?.trim();
  if (!rawBaseUrl) return undefined;

  let baseUrl: URL;
  try {
    baseUrl = new URL(rawBaseUrl);
  } catch {
    throw new AiClientError('configuration', 'AI_BASE_URL must be a valid HTTP or HTTPS URL');
  }
  if (!['http:', 'https:'].includes(baseUrl.protocol) || baseUrl.username || baseUrl.password || baseUrl.search || baseUrl.hash) {
    throw new AiClientError('configuration', 'AI_BASE_URL must be a valid HTTP or HTTPS base URL');
  }
  return baseUrl.toString().replace(/\/+$/, '');
}

export async function chatJson({ system, user, maxTokens, temperature }: ChatJsonInput): Promise<string> {
  const apiKey = getApiKey();
  if (!apiKey) throw new AiClientError('disabled', 'AI provider is not configured');
  const baseUrl = getBaseUrl();
  const model = aiModel();

  const timeoutMs = Math.max(1000, Math.min(60_000, Number(process.env.AI_TIMEOUT_MS) || 60_000));
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    if (!baseUrl) {
      const client = new Anthropic({ apiKey });
      const response = await client.messages.create({
        model,
        max_tokens: maxTokens,
        system,
        messages: [{ role: 'user', content: user }],
      }, { signal: controller.signal });
      const content = response.content
        .filter((block): block is Anthropic.TextBlock => block.type === 'text')
        .map((block) => block.text)
        .join('')
        .trim();
      if (!content) throw new AiClientError('empty', 'AI provider returned no content');
      return content;
    }

    const response = await fetch(`${baseUrl.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model,
        messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
        temperature,
        max_tokens: maxTokens,
        ...(process.env.AI_JSON_MODE?.trim().toLowerCase() === 'true' ? { response_format: { type: 'json_object' } } : {}),
      }),
      signal: controller.signal,
      cache: 'no-store',
    });
    if (!response.ok) throw new AiClientError('http', `AI provider returned HTTP ${response.status}`, response.status);
    let payload: unknown;
    try { payload = await response.json(); } catch { throw new AiClientError('invalid_response', 'AI provider returned invalid JSON'); }
    if (!payload || typeof payload !== 'object') throw new AiClientError('empty', 'AI provider returned no content');
    const choices = (payload as { choices?: unknown }).choices;
    const message = Array.isArray(choices) ? choices[0] : undefined;
    const content = message && typeof message === 'object' ? (message as { message?: { content?: unknown } }).message?.content : undefined;
    if (typeof content !== 'string' || !content.trim()) throw new AiClientError('empty', 'AI provider returned no content');
    return content.trim();
  } catch (error) {
    if (error instanceof AiClientError) throw error;
    if (controller.signal.aborted) throw new AiClientError('timeout', 'AI provider timed out');
    const message = error instanceof Error ? error.message : 'AI provider request failed';
    throw new AiClientError('http', message);
  } finally {
    clearTimeout(timer);
  }
}
