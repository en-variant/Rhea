import { beforeEach, describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { MemoryAuthRepo } from '@/lib/auth/repo.memory';
import { setAuthRepoForTests } from '@/lib/auth/repo';
import { getAccessCookieName } from '@/lib/auth/cookies';
import { signAccessToken } from '@/lib/auth/tokens';
import { ensureDirectBriefProject } from '@/lib/marketplace/repo';
import { createBriefSnapshot, _resetSnapshotMemoryForTest } from '@/lib/snapshots/repo';
import { _resetChatMemoryForTest } from '@/lib/chat/repo';
import { _resetScopeGuardMemoryForTest } from '@/lib/scope-guard/repo';
import { GET as getScope, POST as createBaseline, PATCH as approveBaseline } from '@/app/api/projects/[id]/scope/route';
import { POST as createRequest } from '@/app/api/projects/[id]/scope/change-requests/route';
import { PATCH as updateRequest } from '@/app/api/projects/[id]/scope/change-requests/[requestId]/route';
import { GET as exportScope } from '@/app/api/projects/[id]/scope/export/route';

const repo = new MemoryAuthRepo();
const params = (id: string) => ({ params: Promise.resolve({ id }) });

async function request(path: string, userId: string, role: 'client' | 'freelancer', method = 'GET', body?: unknown) {
  const token = await signAccessToken({ sub: userId, role });
  return new NextRequest(`http://localhost:3000${path}`, {
    method,
    headers: {
      cookie: `${getAccessCookieName()}=${token}`,
      ...(method === 'GET' ? {} : { origin: 'http://localhost:3000', 'content-type': 'application/json' }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

describe('Scope Guard API integration', () => {
  let projectId: string;

  beforeEach(async () => {
    delete process.env.MONGODB_URI;
    repo.clear();
    setAuthRepoForTests(repo);
    _resetChatMemoryForTest();
    _resetSnapshotMemoryForTest();
    _resetScopeGuardMemoryForTest();
    await repo.createUser({ _id: 'client-1', name: 'Alex Lee', email: 'client@example.test', passwordHash: 'x', role: 'client' });
    await repo.createUser({ _id: 'freelancer-1', name: 'Jordan Kim', email: 'free@example.test', passwordHash: 'x', role: 'freelancer' });
    await repo.createUser({ _id: 'outsider-1', name: 'Sam Roe', email: 'outsider@example.test', passwordHash: 'x', role: 'client' });
    const snapshot = await createBriefSnapshot('client-1', {
      briefKey: 'scope-api',
      title: 'Scope API project',
      isPublic: false,
      state: {
        projectType: 'website',
        text: 'Build a five-page website.',
        analysisItems: [{ id: 'pages', topicId: 'pages', label: 'confirmed', quote: { start: 0, end: 23, text: 'five-page website' }, evidence: 'Five pages.' }],
        answers: [],
        editedBriefValues: { pages: 'Home, Menu, Booking, About, Contact' },
        design: null,
      },
    });
    if (!snapshot.ok) throw new Error(snapshot.error);
    const project = await ensureDirectBriefProject({
      conversationId: 'conv_scope_api',
      snapshotId: snapshot.snapshot.id,
      clientUserId: 'client-1',
      freelancerUserId: 'freelancer-1',
    });
    projectId = project.id;
  });

  it('blocks outsiders, enforces typed names, and supports concurrent approvals', async () => {
    const outsider = await getScope(
      await request(`/api/projects/${projectId}/scope`, 'outsider-1', 'client'),
      params(projectId),
    );
    expect(outsider.status).toBe(404);

    const wrongName = await createBaseline(
      await request(`/api/projects/${projectId}/scope`, 'client-1', 'client', 'POST', {
        typedName: 'Wrong Name',
        estimateVersion: 1,
        originalEstimate: { min: 5000, max: 7000 },
        originalHours: { min: 40, max: 56 },
        currency: 'USD',
      }),
      params(projectId),
    );
    expect(wrongName.status).toBe(400);

    const baseline = await createBaseline(
      await request(`/api/projects/${projectId}/scope`, 'client-1', 'client', 'POST', {
        typedName: 'Alex Lee',
        estimateVersion: 1,
        originalEstimate: { min: 5000, max: 7000 },
        originalHours: { min: 40, max: 56 },
        currency: 'USD',
      }),
      params(projectId),
    );
    expect(baseline.status).toBe(201);

    const freelancerBaseline = await approveBaseline(
      await request(`/api/projects/${projectId}/scope`, 'freelancer-1', 'freelancer', 'PATCH', { typedName: 'Jordan Kim' }),
      params(projectId),
    );
    expect(freelancerBaseline.status).toBe(200);

    const created = await createRequest(
      await request(`/api/projects/${projectId}/scope/change-requests`, 'client-1', 'client', 'POST', {
        idempotencyKey: 'booking-api-1',
        title: 'Booking page',
        description: 'Add a new booking page for appointments.',
        type: 'new_page',
        affectedTopic: 'pages',
        affectedTopicLabel: 'Pages',
      }),
      params(projectId),
    );
    expect(created.status).toBe(201);
    const requestId = (await created.json()).request.id;
    const requestParams = { params: Promise.resolve({ id: projectId, requestId }) };

    const clientPrice = await updateRequest(
      await request(`/api/projects/${projectId}/scope/change-requests/${requestId}`, 'client-1', 'client', 'PATCH', {
        action: 'price',
        extraHours: { min: 8, max: 12 },
        extraCost: { min: 800, max: 1200 },
        currency: 'USD',
      }),
      requestParams,
    );
    expect(clientPrice.status).toBe(403);

    const priced = await updateRequest(
      await request(`/api/projects/${projectId}/scope/change-requests/${requestId}`, 'freelancer-1', 'freelancer', 'PATCH', {
        action: 'price',
        extraHours: { min: 8, max: 12 },
        extraCost: { min: 800, max: 1200 },
        currency: 'USD',
      }),
      requestParams,
    );
    expect(priced.status).toBe(200);

    const [clientApproval, freelancerApproval] = await Promise.all([
      updateRequest(
        await request(`/api/projects/${projectId}/scope/change-requests/${requestId}`, 'client-1', 'client', 'PATCH', {
          action: 'approve',
          typedName: 'Alex Lee',
          version: 1,
        }),
        requestParams,
      ),
      updateRequest(
        await request(`/api/projects/${projectId}/scope/change-requests/${requestId}`, 'freelancer-1', 'freelancer', 'PATCH', {
          action: 'approve',
          typedName: 'Jordan Kim',
          version: 1,
        }),
        requestParams,
      ),
    ]);
    expect(clientApproval.status).toBe(200);
    expect(freelancerApproval.status).toBe(200);
    const finalRequest = (await getScope(
      await request(`/api/projects/${projectId}/scope`, 'client-1', 'client'),
      params(projectId),
    ).then((response) => response.json()));
    expect(finalRequest.requests[0].status).toBe('approved');
    expect(finalRequest.requests[0].approvals).toHaveLength(2);

    const exportResponse = await exportScope(
      await request(`/api/projects/${projectId}/scope/export`, 'client-1', 'client'),
      params(projectId),
    );
    expect(exportResponse.status).toBe(200);
    const html = await exportResponse.text();
    expect(html).toContain('Original agreed scope');
    expect(html).toContain('Changes since agreement');
    expect(html).toContain('typed-name acknowledgements');

    const outsiderExport = await exportScope(
      await request(`/api/projects/${projectId}/scope/export`, 'outsider-1', 'client'),
      params(projectId),
    );
    expect(outsiderExport.status).toBe(404);
  });
});
