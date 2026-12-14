import { NextRequest, NextResponse } from 'next/server';
import { validateOriginAndContentType } from '@/lib/auth/http';
import { getSessionFromRequest } from '@/lib/auth/session';
import { analyze, getTopicsForProject } from '@/lib/engine';
import type { Question, ChecklistOption } from '@/lib/schemas';
import { redact } from '@/lib/llm/redact';
import { AiClassifyRequestSchema, AiClassifyResultSchema, AiRequestSchema } from '@/lib/ai/schemas';
import { aiConfigured, chatJson } from '@/lib/ai/client';
import { generateAiQuestions } from '@/lib/ai/pipeline';
import { createOfflineAiQuestions } from '@/lib/ai/fallback';
import { stripCodeFences } from '@/lib/ai/validate';
import { BUSINESS_TYPE_IDS, MOOD_IDS } from '@/lib/studio/understand';

const WINDOW_MS = 60_000;
const MAX_CALLS = 5;
const MAX_BODY_BYTES = 20_000;
const requests = new Map<string, { start: number; count: number }>();

function refund(ip: string): void {
  const row = requests.get(ip);
  if (row && row.count > 0) {
    row.count -= 1;
  }
}

function reserve(ip: string): boolean {
  const now = Date.now();
  if (requests.size > 1000) {
    for (const [key, value] of requests) if (now - value.start >= WINDOW_MS || now < value.start) requests.delete(key);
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

async function readBoundedJson(request: Request): Promise<unknown> {
  const reader = request.body?.getReader();
  if (!reader) throw new Error('Missing body');
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let size = 0;
  let body = '';
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY_BYTES) {
        void reader.cancel().catch(() => {});
        throw new Error('Body too large');
      }
      body += decoder.decode(value, { stream: true });
    }
    body += decoder.decode();
    return JSON.parse(body);
  } finally {
    reader.releaseLock();
  }
}

function optionText(value: string): string {
  return ({ shorter: 'Usually shorter', similar: 'Usually similar', longer: 'Usually longer', depends: 'Depends on the freelancer' })[value] ?? 'Depends on the freelancer';
}

function toQuestion(ai: import('@/lib/ai/schemas').AiQuestion): Question {
  const options: ChecklistOption[] = ai.options.map((option, index) => ({
    id: index === 0 ? 'A' : 'B',
    title: option.title,
    time: optionText(option.time),
    work: `${option.plain} ${option.whatChanges}`.trim(),
    cost: optionText(option.cost),
    effort: option.effort,
    ...(option.reference && 'component' in option.reference ? { preview: { component: option.reference.component, props: option.reference.props } } : {}),
    ...(option.reference ? { reference: option.reference } : {}),
    ...(option.reference && 'kind' in option.reference && option.reference.kind === 'process' ? { process: option.reference } : {}),
    typicalHours: undefined,
    hoursVerified: false,
    aiDrafted: true,
  }));
  return {
    itemId: ai.id,
    topicId: ai.id,
    topic: ai.topic,
    text: ai.question,
    whyItMatters: ai.whyItMatters,
    options,
    origin: 'ai',
    basis: ai.basis,
  };
}

export async function POST(request: NextRequest) {
  if (process.env.NODE_ENV !== 'test') {
    const originErr = validateOriginAndContentType(request);
    if (originErr) return originErr;
  }
  if (!(await getSessionFromRequest(request))) {
    return failureResponse(401, 'Sign in is required to prepare extra questions.', 'unauthorized');
  }
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return failureResponse(415, 'Send the request as JSON.', 'unsupported_media_type');
  }
  const contentLength = Number(request.headers.get('content-length') || 0);
  if (contentLength > MAX_BODY_BYTES) return failureResponse(413, 'The request is too large to prepare extra questions.', 'body_too_large');
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  if (!reserve(ip)) return failureResponse(429, 'Please wait a minute before asking for more questions.', 'rate_limited');
  try {
    const body = await readBoundedJson(request);
    if (body && typeof body === 'object' && 'consent' in body && (body as { consent?: unknown }).consent === false) {
      refund(ip);
      return NextResponse.json({ status: 'disabled', stageReason: 'no_consent', questions: [], dropped: [], meta: { model: null, ms: 0, critic: 'skipped' } }, { headers: { 'Cache-Control': 'no-store' } });
    }
    if (body && typeof body === 'object' && 'mode' in body && (body as { mode?: unknown }).mode === 'classify') {
      const classifyParsed = AiClassifyRequestSchema.safeParse(body);
      if (!classifyParsed.success) {
        refund(ip);
        return failureResponse(400, 'The classification request was invalid.', 'invalid_request');
      }
      if (!aiConfigured()) {
        refund(ip);
        return NextResponse.json({ status: 'disabled', stageReason: 'disabled', classification: null }, { headers: { 'Cache-Control': 'no-store' } });
      }
      const safeRequest = redact(classifyParsed.data.text);
      const system = [
        'Classify the website request into one businessType and up to 3 moods.',
        `businessType must be one of: ${BUSINESS_TYPE_IDS.join(', ')}.`,
        `moods must be 0 to 3 of: ${MOOD_IDS.join(', ')}.`,
        'confidence must be low, medium, or high.',
        'Return strict JSON: {"businessType":"...","moods":[...],"confidence":"..."} and nothing else.',
      ].join(' ');
      const raw = await chatJson({ system, user: safeRequest, maxTokens: 160, temperature: 0 });
      const parsedJson = JSON.parse(stripCodeFences(raw)) as unknown;
      const valid = AiClassifyResultSchema.safeParse(parsedJson);
      if (!valid.success) {
        refund(ip);
        return NextResponse.json({ status: 'failed', stageReason: 'schema_failed', classification: null }, { headers: { 'Cache-Control': 'no-store' } });
      }
      return NextResponse.json({ status: 'ok', stageReason: 'ok', classification: valid.data }, { headers: { 'Cache-Control': 'no-store' } });
    }
    const parsed = AiRequestSchema.safeParse(body);
    if (!parsed.success) return failureResponse(400, 'The request details were invalid. Review your request and try again.', 'invalid_request');
    const safeRequest = redact(parsed.data.text);
    const existingTopics = getTopicsForProject(parsed.data.projectType).map(({ id, topic, question }) => ({ id, topic, question }));
    const pipeline = await generateAiQuestions({ request: safeRequest, existingTopics });
    if (pipeline.status === 'disabled') {
      const questions = createOfflineAiQuestions(analyze(safeRequest, parsed.data.projectType));
      if (questions.length >= 3) {
        return NextResponse.json({
          status: 'ok',
          source: 'fallback',
          message: 'Offline suggestions based on details that are missing or unclear in your request. No external AI service was contacted.',
          questions,
          dropped: [],
          meta: { model: null, ms: pipeline.meta.ms, critic: 'skipped' },
        }, { headers: { 'Cache-Control': 'no-store' } });
      }
      return NextResponse.json({
        status: 'disabled',
        source: 'fallback',
        message: 'An AI key is not configured, and there are not enough unresolved topics to make useful offline suggestions.',
        questions: [],
        dropped: [],
        meta: { model: null, ms: pipeline.meta.ms, critic: 'skipped' },
      }, { headers: { 'Cache-Control': 'no-store' } });
    }
    if (pipeline.status === 'failed') {
      console.error('[AI questions] generation failed', {
        model: pipeline.meta.model,
        ms: pipeline.meta.ms,
        stageReason: pipeline.stageReason,
        reasons: pipeline.dropped.map(({ stage, reason }) => `${stage}:${reason}`),
        validationErrors: pipeline.debug.validation.flatMap((entry) => entry.schemaError ? [entry.schemaError] : []),
      });
    }
    if (pipeline.status === 'unsupported_language') {
      return NextResponse.json({
        status: 'unsupported_language',
        source: 'ai',
        message: 'Extra questions are not available for this language yet.',
        questions: [],
        dropped: pipeline.dropped,
        meta: pipeline.meta,
      }, { headers: { 'Cache-Control': 'no-store' } });
    }
    return NextResponse.json({
      status: pipeline.status,
      source: 'ai',
      ...(pipeline.status === 'failed' ? { message: 'The question service could not prepare enough reliable suggestions. Try again.' } : {}),
      questions: pipeline.questions.map(toQuestion),
      dropped: pipeline.dropped,
      meta: pipeline.meta,
      ...(isDebugAllowed() ? { debug: pipeline.debug } : {}),
    }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('[AI questions] request failed', error);
    if (error instanceof Error && error.message === 'Body too large') {
      return failureResponse(413, 'The request is too large to prepare extra questions.', 'body_too_large');
    }
    if (error instanceof SyntaxError || (error instanceof Error && error.message === 'Missing body')) {
      return failureResponse(400, 'The request could not be processed. Check your request and try again.', 'invalid_request');
    }
    return failureResponse(500, 'The question service encountered a problem. Please retry.', 'internal_error');
  }
}

function failureResponse(status: number, message: string, reason: string) {
  return NextResponse.json({
    status: 'failed',
    source: 'ai',
    questions: [],
    dropped: [{ index: -1, stage: 'request', reason }],
    meta: { model: null, ms: 0, critic: 'skipped' },
    message,
  }, { status, headers: { 'Cache-Control': 'no-store' } });
}

function isDebugAllowed(): boolean {
  return process.env.AI_DEBUG?.trim().toLowerCase() === 'true';
}
