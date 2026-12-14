import Anthropic from '@anthropic-ai/sdk';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { redact } from '@/lib/llm/redact';
import type { NextRequest } from 'next/server';
import { authError, validateOriginAndContentType } from '@/lib/auth/http';
import { getSessionFromRequest } from '@/lib/auth/session';

const AuditRequestSchema = z.object({
  items: z.array(z.object({ itemId: z.string(), text: z.string().max(500) })).max(100),
  elements: z.array(z.object({ id: z.string(), tag: z.string(), text: z.string().max(80) })).max(500),
});

const AuditResultSchema = z.object({
  results: z.array(z.object({
    itemId: z.string(),
    verdict: z.enum(['found', 'partial', 'not_found']),
    elementIds: z.array(z.string()).max(10),
  })).max(100),
});

export async function POST(request: NextRequest) {
  const originError = validateOriginAndContentType(request);
  if (originError) return originError;
  const user = await getSessionFromRequest(request);
  if (!user || user.guest) return authError(401, 'unauthorized', 'Sign in to run an audit.');
  try {
    const body = AuditRequestSchema.parse(await request.json());
    const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
    if (!apiKey) return NextResponse.json({ results: [], source: 'missing-key' });

    const validIds = new Set(body.elements.map((element) => element.id));
    const safeItems = body.items.map((item) => ({ itemId: item.itemId, text: redact(item.text) }));
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    try {
      const client = new Anthropic({ apiKey });
      const message = await client.messages.create({
        model: process.env.ANTHROPIC_MODEL?.trim() || 'claude-haiku-5-5',
        max_tokens: 900,
        system: 'Match each brief item only to the supplied page elements. Choose ids only from the supplied list. Never invent ids or facts. Return JSON only: {"results":[{"itemId":string,"verdict":"found|partial|not_found","elementIds":string[]}]}',
        messages: [{ role: 'user', content: JSON.stringify({ items: safeItems, elements: body.elements }) }],
      }, { signal: controller.signal });

      const raw = message.content.filter((block): block is Anthropic.TextBlock => block.type === 'text').map((block) => block.text).join('').trim().replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```$/i, '').trim();
      const parsed = AuditResultSchema.safeParse(JSON.parse(raw));
      if (!parsed.success) return NextResponse.json({ results: [], source: 'invalid-response' });

      const results = parsed.data.results.map((result) => {
        const elementIds = result.elementIds.filter((id) => validIds.has(id));
        return elementIds.length === 0
          ? { ...result, verdict: 'not_found' as const, elementIds: [] }
          : { ...result, elementIds };
      });
      return NextResponse.json({ results, source: 'claude' });
    } catch {
      return NextResponse.json({ results: [], source: 'timeout-or-error' });
    } finally {
      clearTimeout(timeout);
    }
  } catch {
    return NextResponse.json({ error: 'Invalid audit payload' }, { status: 400 });
  }
}
