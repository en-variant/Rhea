import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { POST as briefsPost } from '@/app/api/briefs/route';
import { GET as snapshotsGet, POST as snapshotsPost } from '@/app/api/snapshots/route';
import { GET as myFreelancerGet } from '@/app/api/freelancers/me/route';
import { PATCH as profilePatch } from '@/app/api/auth/profile/route';
import { GET as jobsGet, POST as jobsPost } from '@/app/api/jobs/route';
import { GET as jobByIdGet } from '@/app/api/jobs/[id]/route';
import { GET as proposalsGet } from '@/app/api/proposals/route';
import { PATCH as projectPatch } from '@/app/api/projects/[id]/route';
import { getAccessCookieName } from '@/lib/auth/cookies';
import { setAuthRepoForTests } from '@/lib/auth/repo';
import { MemoryAuthRepo } from '@/lib/auth/repo.memory';
import { signAccessToken } from '@/lib/auth/tokens';
import { createBriefSnapshot } from '@/lib/snapshots/repo';
import { acceptProposal, createJob, createProposal } from '@/lib/marketplace/repo';
import { proxy } from '@/proxy';

const repo = new MemoryAuthRepo();

function authedRequest(
  url: string,
  method: 'GET' | 'POST' | 'PATCH',
  token: string,
  body?: unknown,
) {
  return new NextRequest(url, {
    method,
    headers: {
      cookie: `${getAccessCookieName()}=${token}`,
      ...(method !== 'GET'
        ? {
            Origin: 'http://localhost:3000',
            'Content-Type': 'application/json',
          }
        : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
}

let clientAToken = '';
let clientBToken = '';
let freelancerToken = '';

beforeEach(async () => {
  repo.clear();
  setAuthRepoForTests(repo);

  await repo.createUser({
    _id: 'client-a',
    name: 'Client A',
    email: 'clienta@example.test',
    passwordHash: 'hash',
    role: 'client',
  });
  await repo.createUser({
    _id: 'client-b',
    name: 'Client B',
    email: 'clientb@example.test',
    passwordHash: 'hash',
    role: 'client',
  });
  await repo.createUser({
    _id: 'freelancer-1',
    name: 'Freelancer One',
    email: 'fl1@example.test',
    passwordHash: 'hash',
    role: 'freelancer',
  });

  clientAToken = await signAccessToken({ sub: 'client-a', role: 'client' });
  clientBToken = await signAccessToken({ sub: 'client-b', role: 'client' });
  freelancerToken = await signAccessToken({ sub: 'freelancer-1', role: 'freelancer' });
});

afterEach(() => {
  setAuthRepoForTests(null);
  vi.restoreAllMocks();
});

describe('Phase 1: Role separation, IDOR prevention, and proxy guards', () => {
  it('blocks freelancers from client-only snapshot and brief endpoints (403)', async () => {
    const getSnapRes = await snapshotsGet(
      authedRequest('http://localhost:3000/api/snapshots', 'GET', freelancerToken),
    );
    expect(getSnapRes.status).toBe(403);

    const postSnapRes = await snapshotsPost(
      authedRequest('http://localhost:3000/api/snapshots', 'POST', freelancerToken, {}),
    );
    expect(postSnapRes.status).toBe(403);

    const postClientBriefRes = await briefsPost(
      authedRequest('http://localhost:3000/api/briefs', 'POST', freelancerToken, {
        title: 'Test',
        ownerId: 'freelancer-1',
        state: {
          kind: 'client-project-v1',
          draft: { text: 'Hi', projectType: 'website', answers: [], currentStep: 1 },
          design: null,
        },
      }),
    );
    expect(postClientBriefRes.status).toBe(403);
  });

  it('blocks clients from freelancer-only profile, rate, jobs, and proposals endpoints (403)', async () => {
    const meRes = await myFreelancerGet(
      authedRequest('http://localhost:3000/api/freelancers/me', 'GET', clientAToken),
    );
    expect(meRes.status).toBe(403);

    const rateRes = await profilePatch(
      authedRequest('http://localhost:3000/api/auth/profile', 'PATCH', clientAToken, {
        hourlyRate: { amount: 1500, currency: 'INR' },
      }),
    );
    expect(rateRes.status).toBe(403);

    const jobsRes = await jobsGet(
      authedRequest('http://localhost:3000/api/jobs', 'GET', clientAToken),
    );
    expect(jobsRes.status).toBe(403);

    const createJobRes = await jobsPost(
      authedRequest('http://localhost:3000/api/jobs', 'POST', freelancerToken, {}),
    );
    expect(createJobRes.status).toBe(403);
  });

  it('prevents cross-client IDOR on job proposals, single jobs, and brief ID overwrites', async () => {
    const snap = await createBriefSnapshot('client-a', {
      briefKey: 'bk-1',
      title: 'Bakery site',
      isPublic: false,
      state: {
        projectType: 'website',
        text: 'Build a small bakery website with menu and contact.',
        analysisItems: [],
        answers: [],
        editedBriefValues: {},
        design: null,
      },
    });
    expect(snap.ok).toBe(true);
    if (!snap.ok) return;

    const job = await createJob({
      clientUserId: 'client-a',
      snapshotId: snap.snapshot.id,
      title: 'Bakery Website',
      summary: 'Need a clean 5-page bakery site with menu and enquiry form.',
      projectType: 'website',
      scope: '5 pages, Menu, Contact',
      timeline: '4 weeks',
    });

    const propRes = await proposalsGet(
      authedRequest(
        `http://localhost:3000/api/proposals?jobId=${encodeURIComponent(job.id)}`,
        'GET',
        clientBToken,
      ),
    );
    expect(propRes.status).toBe(403);

    const jobRes = await jobByIdGet(
      authedRequest(
        `http://localhost:3000/api/jobs/${encodeURIComponent(job.id)}`,
        'GET',
        clientBToken,
      ),
      { params: Promise.resolve({ id: job.id }) },
    );
    expect(jobRes.status).toBe(403);

    await repo.saveBrief({
      _id: 'brief-owned-by-a',
      userId: 'client-a',
      title: 'Client A Draft',
      state: { kind: 'other' },
    });
    const overwriteRes = await briefsPost(
      authedRequest('http://localhost:3000/api/briefs', 'POST', clientBToken, {
        id: 'brief-owned-by-a',
        title: 'Stolen',
        state: { kind: 'other' },
      }),
    );
    expect(overwriteRes.status).toBe(403);
  });

  it('enforces role-specific transitions on projects', async () => {
    const job = await createJob({
      clientUserId: 'client-a',
      snapshotId: 'snap_test_transition',
      title: 'Studio Website',
      summary: 'Simple architectural portfolio website with contact page.',
      projectType: 'website',
      scope: '5 pages',
      timeline: '3 weeks',
    });
    const prop = await createProposal({
      jobId: job.id,
      clientUserId: 'client-a',
      freelancerUserId: 'freelancer-1',
      freelancerName: 'Freelancer One',
      price: 25000,
      currency: 'INR',
      timeline: '3 weeks',
      message: 'Happy to build this clean portfolio website with clear milestones.',
      portfolioLinks: [],
    });
    expect(prop.ok).toBe(true);
    if (!prop.ok) return;

    const accepted = await acceptProposal(job.id, prop.proposal.id, 'client-a');
    expect(accepted.ok).toBe(true);
    if (!accepted.ok) return;
    const replay = await acceptProposal(job.id, prop.proposal.id, 'client-a');
    expect(replay.ok).toBe(true);
    if (!replay.ok) return;
    expect(replay.project.id).toBe(accepted.project.id);

    // Freelancer cannot accept on behalf of client (403)
    const flAccept = await projectPatch(
      authedRequest(
        `http://localhost:3000/api/projects/${accepted.project.id}`,
        'PATCH',
        freelancerToken,
        { status: 'accepted' },
      ),
      { params: Promise.resolve({ id: accepted.project.id }) },
    );
    expect(flAccept.status).toBe(403);

    // Client moves discussion -> accepted
    const clAccept = await projectPatch(
      authedRequest(
        `http://localhost:3000/api/projects/${accepted.project.id}`,
        'PATCH',
        clientAToken,
        { status: 'accepted' },
      ),
      { params: Promise.resolve({ id: accepted.project.id }) },
    );
    expect(clAccept.status).toBe(200);

    // Client cannot move accepted -> in_progress (freelancer only -> 403)
    const clStart = await projectPatch(
      authedRequest(
        `http://localhost:3000/api/projects/${accepted.project.id}`,
        'PATCH',
        clientAToken,
        { status: 'in_progress' },
      ),
      { params: Promise.resolve({ id: accepted.project.id }) },
    );
    expect(clStart.status).toBe(403);
  });

  it('enforces proxy role redirects and logged-out blocks', async () => {
    const flToClient = await proxy(
      authedRequest('http://localhost:3000/client', 'GET', freelancerToken),
    );
    expect(flToClient.headers.get('location')).toContain('/403');

    const flToWorkspace = await proxy(
      authedRequest('http://localhost:3000/workspace', 'GET', freelancerToken),
    );
    expect(flToWorkspace.headers.get('location')).toContain('/freelancer');

    const clientToFreelancer = await proxy(
      authedRequest('http://localhost:3000/freelancer', 'GET', clientAToken),
    );
    expect(clientToFreelancer.headers.get('location')).toContain('/403');

    const clientToPublicProfile = await proxy(
      authedRequest('http://localhost:3000/freelancer/profile/freelancer-1', 'GET', clientAToken),
    );
    expect(clientToPublicProfile.status).toBe(200);

    const loggedOut = await proxy(
      new NextRequest('http://localhost:3000/freelancer'),
    );
    expect(loggedOut.headers.get('location')).toContain('/login');
  });
});
