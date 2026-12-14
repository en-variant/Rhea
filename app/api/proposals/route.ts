import type { NextRequest } from 'next/server';
import { authError, authJson, parseJsonBody, validateOriginAndContentType } from '@/lib/auth/http';
import { getSessionFromRequest } from '@/lib/auth/session';
import { getMyFreelancerProfile } from '@/lib/freelancers/repo';
import { isCompleteFreelancerProfile } from '@/lib/freelancers/schema';
import { CreateProposalSchema } from '@/lib/marketplace/schema';
import { createProposal, getJob, listProposalsForFreelancer, listProposalsForJob } from '@/lib/marketplace/repo';

export async function GET(request: NextRequest) {
  const user = await getSessionFromRequest(request);
  if (!user || user.guest) return authError(401, 'unauthorized', 'Sign in to view proposals.');
  const jobId = request.nextUrl.searchParams.get('jobId');
  if (jobId) {
    if (user.role !== 'client') return authError(403, 'unauthorized', 'Only clients can compare proposals.');
    const job = await getJob(jobId);
    if (!job) return authError(404, 'invalid_input', 'Job not found.');
    if (job.clientUserId !== user.id) return authError(403, 'unauthorized', 'You can only view proposals for your own jobs.');
    return authJson({ ok: true, proposals: await listProposalsForJob(jobId) });
  }
  if (user.role !== 'freelancer') return authError(403, 'unauthorized', 'Only freelancers have sent proposals.');
  return authJson({ ok: true, proposals: await listProposalsForFreelancer(user.id) });
}

export async function POST(request: NextRequest) {
  const originError = validateOriginAndContentType(request);
  if (originError) return originError;
  const user = await getSessionFromRequest(request);
  if (!user || user.guest) return authError(401, 'unauthorized', 'Sign in to submit a proposal.');
  if (user.role !== 'freelancer') return authError(403, 'unauthorized', 'Only freelancers can submit proposals.');
  const profile = await getMyFreelancerProfile(user.id);
  if (!profile || !isCompleteFreelancerProfile(profile)) return authError(403, 'unauthorized', 'Complete your freelancer profile before submitting proposals.');
  const parsedBody = await parseJsonBody(request, 16 * 1024);
  if (!parsedBody.ok) return parsedBody.response;
  const parsed = CreateProposalSchema.safeParse(parsedBody.data);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const field = issue?.path.length ? issue.path.join('.') : 'proposal';
    const message = issue
      ? `Check ${field}: ${issue.message}`
      : 'Please check the proposal fields.';
    return authError(400, 'invalid_input', message);
  }
  const result = await createProposal({ jobId: parsed.data.jobId, clientUserId: '', freelancerUserId: user.id, freelancerName: profile.displayName, price: parsed.data.price, currency: parsed.data.currency, timeline: parsed.data.timeline, message: parsed.data.message, portfolioLinks: parsed.data.portfolioLinks });
  if (!result.ok) return authError(result.status, 'invalid_input', result.error);
  return authJson({ ok: true, proposal: result.proposal }, { status: 201 });
}
