import Anthropic from '@anthropic-ai/sdk';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { redact } from '@/lib/llm/redact';
import type { Question } from '@/lib/schemas';

const ChecklistOptionSchema = z.object({
  id: z.enum(['A', 'B']),
  title: z.string().min(1),
  time: z.string().min(1),
  work: z.string().min(1),
  cost: z.string().min(1),
});

const QuestionSchema = z.object({
  itemId: z.string().min(1),
  topicId: z.string().min(1),
  text: z.string().min(1),
  whyItMatters: z.string().min(1),
  options: z.tuple([ChecklistOptionSchema, ChecklistOptionSchema]),
  recommended: z.enum(['A', 'B']),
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
    options: [
      { ...question.options[0], title: redact(question.options[0].title) },
      { ...question.options[1], title: redact(question.options[1].title) },
    ],
  };
}

export async function POST(request: Request) {
  let bodyJson: unknown;
  try {
    bodyJson = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const parsedBody = RequestBodySchema.safeParse(bodyJson);
  if (!parsedBody.success) {
    return NextResponse.json({ error: 'Invalid question schema' }, { status: 400 });
  }

  const safeQuestion = redactQuestion(parsedBody.data.question);
  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();

  if (!apiKey) {
    return NextResponse.json({ question: safeQuestion, source: 'fallback' });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);

  try {
    const client = new Anthropic({ apiKey });
    const model = process.env.ANTHROPIC_MODEL?.trim() || 'claude-haiku-5-5';

    const message = await client.messages.create(
      {
        model,
        max_tokens: 600,
        system:
          'You rewrite project clarification questions and option titles in warm, plain language for a non-technical small-business owner. Do NOT change the meaning of the options. Do NOT add new facts, prices, currency amounts, or consequences. Return ONLY raw JSON matching {"text": string, "optionATitle": string, "optionBTitle": string}.',
        messages: [
          {
            role: 'user',
            content: JSON.stringify({
              text: safeQuestion.text,
              optionATitle: safeQuestion.options[0].title,
              optionBTitle: safeQuestion.options[1].title,
            }),
          },
        ],
      },
      { signal: controller.signal }
    );

    const rawText = message.content
      .filter((block): block is Anthropic.TextBlock => block.type === 'text')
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
      options: [
        { ...safeQuestion.options[0], title: redact(reworded.data.optionATitle) },
        { ...safeQuestion.options[1], title: redact(reworded.data.optionBTitle) },
      ],
    };

    return NextResponse.json({ question: updatedQuestion, source: 'claude' });
  } catch {
    return NextResponse.json({ question: safeQuestion, source: 'fallback' });
  } finally {
    clearTimeout(timeout);
  }
}
