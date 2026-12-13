export type AiClientErrorCode = 'disabled' | 'timeout' | 'http' | 'empty' | 'invalid_response';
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

export function aiConfigured(): boolean {
  return Boolean(process.env.AI_BASE_URL?.trim() && process.env.AI_API_KEY?.trim() && process.env.AI_MODEL?.trim());
}

export async function chatJson({ system, user, maxTokens, temperature }: ChatJsonInput): Promise<string> {
  const baseUrl = process.env.AI_BASE_URL?.trim();
  const apiKey = process.env.AI_API_KEY?.trim();
  const model = process.env.AI_MODEL?.trim();
  if (!baseUrl || !apiKey || !model) throw new AiClientError('disabled', 'AI provider is not configured');

  const timeoutMs = Math.max(1000, Math.min(60_000, Number(process.env.AI_TIMEOUT_MS) || 60_000));
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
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
    throw new AiClientError('http', 'AI provider request failed');
  } finally {
    clearTimeout(timer);
  }
}
