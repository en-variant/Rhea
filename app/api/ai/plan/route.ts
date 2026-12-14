import { NextRequest, NextResponse } from 'next/server';
import { aiConfigured, chatJson } from '@/lib/ai/client';
import { validateOriginAndContentType } from '@/lib/auth/http';
import { getSessionFromRequest } from '@/lib/auth/session';
import { redact } from '@/lib/llm/redact';
import type { Analysis, Answer } from '@/lib/schemas';
import {
  AI_PLAN_SYSTEM_PROMPT,
  AiPlanRequestSchema,
  buildAiPlanCataloguesPrompt,
  validateAndMergeAiPlan,
} from '@/lib/studio/aiPlan';
import { planLayout } from '@/lib/studio/plan';
import { understandRequest } from '@/lib/studio/understand';

const WINDOW_MS = 60_000;
const MAX_CALLS = 5;
const MAX_BODY_BYTES = 16_384;
const requests = new Map<string, { start: number; count: number }>();

function reserve(ip: string): boolean {
  const now = Date.now();
  if (requests.size > 1000) {
    for (const [k, v] of requests) {
      if (now - v.start >= WINDOW_MS || now < v.start) requests.delete(k);
    }
  }
  const row = requests.get(ip);
  if (!row || now - row.start >= WINDOW_MS || now < row.start) {
    requests.set(ip, { start: now, count: 1 });
    return true;
  }
  if (row.count >= MAX_CALLS) return false;
  row.count += 1;
  return true;
}

export async function POST(request: NextRequest) {
  if (process.env.NODE_ENV !== 'test') {
    const originErr = validateOriginAndContentType(request);
    if (originErr) return originErr;
  }
  if (!(await getSessionFromRequest(request))) {
    return NextResponse.json(
      { status: 'failed', error: 'Sign in required' },
      { status: 401 },
    );
  }
  const contentLength = Number(request.headers.get('content-length') || 0);
  if (contentLength > MAX_BODY_BYTES) {
    return NextResponse.json(
      { status: 'failed', error: 'Body too large' },
      { status: 413 },
    );
  }

  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  if (!reserve(ip)) {
    return NextResponse.json(
      { status: 'failed', error: 'Rate limit exceeded' },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    const text = await request.text();
    if (text.length > MAX_BODY_BYTES) {
      return NextResponse.json(
        { status: 'failed', error: 'Body too large' },
        { status: 413 },
      );
    }
    body = JSON.parse(text);
  } catch {
    return NextResponse.json({ status: 'failed', error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = AiPlanRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { status: 'failed', error: 'Invalid input' },
      { status: 400 },
    );
  }

  const safeRequest = redact(parsed.data.text);
  const analysisProxy: Analysis | null =
    parsed.data.analysisSummary.length > 0
      ? ({
          projectType: 'website',
          text: safeRequest,
          items: parsed.data.analysisSummary.map((item) => ({
            id: item.topicId,
            topicId: item.topicId,
            topic: item.topicId,
            label: item.label,
            reason: '',
            priority: 2,
            blocksWork: false,
          })),
        } as unknown as Analysis)
      : null;

  const answersProxy: Answer[] = parsed.data.answersSummary.map((a) => ({
    itemId: a.topicId,
    topicId: a.topicId,
    choice: a.choice as Answer['choice'],
    value: a.choice,
    status: 'confirmed',
    at: new Date().toISOString(),
  }));

  const understanding = understandRequest(safeRequest, analysisProxy, answersProxy);
  const rulesPlan = planLayout(understanding, analysisProxy, answersProxy, {
    requestText: safeRequest,
  });

  if (!aiConfigured()) {
    return NextResponse.json(
      {
        status: 'disabled',
        plan: rulesPlan,
        commonRequirements: [],
        dropped: [],
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  }

  try {
    const userPrompt = [
      `Catalogues & rules plan:\n${buildAiPlanCataloguesPrompt(rulesPlan)}`,
      `<client_request>\n${safeRequest}\n</client_request>`,
    ].join('\n\n');

    const raw = await chatJson({
      system: AI_PLAN_SYSTEM_PROMPT,
      user: userPrompt,
      maxTokens: 2000,
      temperature: 0.2,
    });

    const validated = validateAndMergeAiPlan(
      raw,
      safeRequest,
      understanding,
      rulesPlan,
    );

    return NextResponse.json(
      {
        status: validated.fallback ? 'fallback' : 'ok',
        note: validated.note,
        plan: validated.mergedPlan,
        commonRequirements: validated.commonRequirements,
        dropped: validated.dropped,
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch {
    return NextResponse.json(
      {
        status: 'fallback',
        note: 'Standard suggestions used.',
        plan: rulesPlan,
        commonRequirements: [],
        dropped: [{ reason: 'provider_error' }],
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
