import type { NextRequest } from 'next/server';
import { authError, authJson, parseJsonBody, validateOriginAndContentType } from '@/lib/auth/http';
import { getSessionFromRequest } from '@/lib/auth/session';
import { getBriefSnapshotById } from '@/lib/snapshots/repo';
import { getTopicsForProject } from '@/lib/engine/analyze';
import { CreateBaselineSchema } from '@/lib/scope-guard';
import {
  approveScopeBaseline,
  createScopeBaseline,
  listScopeGuard,
} from '@/lib/scope-guard/repo';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const user = await getSessionFromRequest(request);
  if (!user || user.guest) return authError(401, 'unauthorized', 'Sign in to view Scope Guard.');
  const { id } = await context.params;
  const result = await listScopeGuard(id, user.id);
  if (!result.ok) return authError(result.status, result.status === 404 ? 'not_found' : 'forbidden', result.error);
  const snapshot = await getBriefSnapshotById(result.project.snapshotId, user.id);
  const state = snapshot.ok ? snapshot.snapshot.state : null;
  const requirements = state ? getTopicsForProject(state.projectType).filter(topic => state.analysisItems.some(item => item.topicId === topic.id && item.label === 'confirmed') || !!state.editedBriefValues[topic.id]).map(topic => ({ id: topic.id, label: topic.topic, value: [...result.requests].reverse().find(row => row.status === 'approved' && row.affectedTopic === topic.id)?.description || state.editedBriefValues[topic.id] || state.analysisItems.find(item => item.topicId === topic.id)?.quote?.text || topic.topic })) : [];
  return authJson({
    requirements,
    ok: true,
    project: result.project,
    baseline: result.baseline,
    requests: result.requests,
    totals: result.totals,
  });
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const origin = validateOriginAndContentType(request);
  if (origin) return origin;
  const user = await getSessionFromRequest(request);
  if (!user || user.guest) return authError(401, 'unauthorized', 'Sign in to agree scope.');
  const parsed = await parseJsonBody(request, 16 * 1024);
  if (!parsed.ok) return parsed.response;
  const input = CreateBaselineSchema.safeParse(parsed.data);
  if (!input.success) {
    return authError(400, 'invalid_input', input.error.issues[0]?.message ?? 'Invalid baseline details.');
  }
  const { id } = await context.params;
  const result = await createScopeBaseline(id, user.id, input.data);
  if (!result.ok) return authError(result.status, result.status === 404 ? 'not_found' : result.status === 409 ? 'invalid_state' : 'invalid_input', result.error);
  return authJson({ ok: true, baseline: result.baseline }, { status: 201 });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const origin = validateOriginAndContentType(request);
  if (origin) return origin;
  const user = await getSessionFromRequest(request);
  if (!user || user.guest) return authError(401, 'unauthorized', 'Sign in to approve scope.');
  const parsed = await parseJsonBody(request, 8 * 1024);
  if (!parsed.ok) return parsed.response;
  const typedName = typeof parsed.data === 'object' && parsed.data !== null && 'typedName' in parsed.data
    ? (parsed.data as { typedName?: unknown }).typedName
    : undefined;
  if (typeof typedName !== 'string') return authError(400, 'invalid_input', 'Typed full name is required.');
  const { id } = await context.params;
  const result = await approveScopeBaseline(id, user.id, typedName);
  if (!result.ok) return authError(result.status, result.status === 404 ? 'not_found' : result.status === 400 ? 'invalid_input' : 'invalid_state', result.error);
  return authJson({ ok: true, baseline: result.baseline });
}
