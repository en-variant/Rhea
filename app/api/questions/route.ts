import Anthropic from '@anthropic-ai/sdk';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/auth';
import { getTopicsForProject } from '@/lib/engine';
import { RewordRequestSchema, validRewordedText } from '@/lib/llm/questionRewording';

const MAX_BODY_BYTES = 512;
const MODEL_TIMEOUT_MS = 1700;
const ModelOutputSchema = z.strictObject({ text: z.string() });

// Best-effort, per-instance cost ceiling. Not a distributed rate limiter.
const WINDOW_MS = 60_000;
const MAX_MODEL_CALLS = 24;
let windowStart = 0;
let modelCalls = 0;
function reserveModelCall() {
  const now = Date.now();
  if (now - windowStart >= WINDOW_MS || now < windowStart) {
    windowStart = now;
    modelCalls = 0;
  }
  if (modelCalls >= MAX_MODEL_CALLS) return false;
  modelCalls += 1;
  return true;
import { redact } from '@/lib/llm/redact';
import { ChecklistOptionSchema } from '@/lib/schemas';
import type { Question } from '@/lib/schemas';



const QuestionSchema = z.object({
  itemId: z.string().min(1),
  topicId: z.string().min(1),
  text: z.string().min(1),
  whyItMatters: z.string().min(1),
  options: z.array(ChecklistOptionSchema).min(1),
  recommended: z.enum(['A', 'B', 'C']),
});

const RequestBodySchema = z.object({
  question: QuestionSchema,
});

const RewordedPayloadSchema = z.object({
  text: z.string().min(5).max(300),
  optionATitle: z.string().min(3).max(200),
  optionBTitle: z.string().min(3).max(200),
});

function redactQuestion(question: Question): Question {
  return {
    ...question,
    text: redact(question.text),
    whyItMatters: redact(question.whyItMatters),
    options: question.options.map((option) => ({ ...option, title: redact(option.title) })),
  };
}

async function readSmallBody(request: Request): Promise<unknown> {
  const reader = request.body?.getReader();
  if (!reader) throw new Error('Missing body');
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let length = 0;
  let body = '';
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > MAX_BODY_BYTES) {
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

export async function POST(request: NextRequest) {
  if (!verifySessionToken(request.cookies.get(SESSION_COOKIE_NAME)?.value)) {
    return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  }
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return NextResponse.json({ error: 'Expected JSON' }, { status: 415 });
  }

  let body: unknown;
  try {
    body = await readSmallBody(request);
  } catch {
    return NextResponse.json({ error: 'Invalid question request' }, { status: 400 });
  }
  const parsed = RewordRequestSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Invalid question request' }, { status: 400 });
  const { projectType, topicId } = parsed.data;
  const topic = getTopicsForProject(projectType).find((entry) => entry.id === topicId);
  if (!topic) return NextResponse.json({ error: 'Unknown topic' }, { status: 400 });

  const respond = (text: string, source: 'claude' | 'fallback') =>
    NextResponse.json({ projectType, topicId, text, source }, {
      headers: { 'Cache-Control': 'no-store' },
    });
  const fallback = () => respond(topic.question, 'fallback');

  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
  // Never enable paid model calls with the demo's hardcoded session secret.
  if (!apiKey || !process.env.AUTH_SECRET?.trim() || !topic.verified ||
    request.signal.aborted || !reserveModelCall()) return fallback();

  const controller = new AbortController();
  const onAbort = () => controller.abort();
  request.signal.addEventListener('abort', onAbort, { once: true });
  if (request.signal.aborted) controller.abort();
  const timer = setTimeout(onAbort, MODEL_TIMEOUT_MS);
  try {
    const client = new Anthropic({ apiKey, maxRetries: 0, timeout: MODEL_TIMEOUT_MS });
    const message = await client.messages.create({
      model: process.env.ANTHROPIC_MODEL?.trim() || 'claude-haiku-5-5',
      max_tokens: 180,
      system: 'Rewrite the supplied catalog question in warm, plain language without changing its meaning. Do not add any facts, choices, estimates or requests for personal details. Return only JSON {"text":"one question ending with a question mark"}.',
      messages: [{ role: 'user', content: JSON.stringify({ text: topic.question }) }],
    }, { signal: controller.signal });

    if (controller.signal.aborted || message.stop_reason !== 'end_turn') return fallback();
    const raw = message.content
      .filter((block): block is Anthropic.TextBlock => block.type === 'text')
      .map((block) => block.text).join('').trim();
    const result = ModelOutputSchema.safeParse(JSON.parse(raw));
    if (!result.success || !validRewordedText(result.data.text)) return fallback();
    return respond(result.data.text, 'claude');
      .map((block) => block.text)
      .join('')
      .trim();

    const cleanedJson = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();

    const reworded = RewordedPayloadSchema.safeParse(JSON.parse(cleanedJson));
    if (!reworded.success) {
      return NextResponse.json({ question: safeQuestion, source: 'fallback' });
    }

    const updatedQuestion: Question = {
      ...safeQuestion,
      text: redact(reworded.data.text),
      options: safeQuestion.options.map((option) => ({
        ...option,
        title: option.id === 'A'
          ? redact(reworded.data.optionATitle)
          : option.id === 'B'
            ? redact(reworded.data.optionBTitle)
            : option.title,
      })),
    };

    return NextResponse.json({ question: updatedQuestion, source: 'claude' });
  } catch {
    return fallback();
  } finally {
    clearTimeout(timer);
    request.signal.removeEventListener('abort', onAbort);
  }
}
