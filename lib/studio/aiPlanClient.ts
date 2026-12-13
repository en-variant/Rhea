import type { Analysis, Answer } from '@/lib/schemas';
import type { AiCommonRequirement } from './aiPlan';
import type { LayoutPlan } from './plan';

export interface AiPlanFetchResult {
  status: 'ok' | 'disabled' | 'fallback' | 'failed';
  note?: string;
  plan?: LayoutPlan;
  commonRequirements: AiCommonRequirement[];
}

const planCache = new Map<string, AiPlanFetchResult>();
const inFlight = new Map<string, Promise<AiPlanFetchResult>>();

export function getCachedAiPlan(requestHash: string): AiPlanFetchResult | null {
  return planCache.get(requestHash) ?? null;
}

export function clearAiPlanCacheForTest(): void {
  planCache.clear();
  inFlight.clear();
}

export async function fetchAiPlan(
  analysis: Analysis | null,
  answers: Answer[],
  requestText: string,
  requestHash: string,
  options: { bypassCache?: boolean; timeoutMs?: number } = {},
): Promise<AiPlanFetchResult> {
  if (!options.bypassCache) {
    const hit = planCache.get(requestHash);
    if (hit && hit.status === 'ok') return hit;
    const pending = inFlight.get(requestHash);
    if (pending) return pending;
  }

  const controller = new AbortController();
  const timeoutId =
    typeof window !== 'undefined'
      ? window.setTimeout(() => controller.abort(), options.timeoutMs ?? 8000)
      : null;

  const task = (async (): Promise<AiPlanFetchResult> => {
    try {
      const res = await fetch('/api/ai/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: requestText.slice(0, 8000),
          analysisSummary: (analysis?.items ?? []).slice(0, 40).map((i) => ({
            topicId: i.topicId,
            label: i.label,
          })),
          answersSummary: answers
            .filter((a) => a.status === 'confirmed')
            .slice(0, 40)
            .map((a) => ({
              topicId: a.topicId,
              choice: String(a.choice ?? a.value ?? '').slice(0, 120) || 'A',
            })),
          requestHash,
        }),
        signal: controller.signal,
      });
      if (!res.ok) {
        return { status: 'failed', commonRequirements: [] };
      }
      const data = (await res.json()) as AiPlanFetchResult;
      if (data.status === 'ok' && data.plan) {
        planCache.set(requestHash, data);
      }
      return data;
    } catch {
      return {
        status: 'fallback',
        note: 'Standard suggestions used.',
        commonRequirements: [],
      };
    } finally {
      if (timeoutId !== null) window.clearTimeout(timeoutId);
      inFlight.delete(requestHash);
    }
  })();

  inFlight.set(requestHash, task);
  return task;
}
