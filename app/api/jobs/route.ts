import type { NextRequest } from 'next/server';
import { authError, authJson, parseJsonBody, validateOriginAndContentType } from '@/lib/auth/http';
import { getSessionFromRequest } from '@/lib/auth/session';
import { CreateJobSchema } from '@/lib/marketplace/schema';
import { listPublicFreelancerProfiles } from '@/lib/freelancers/repo';
import { createJob, createNotification, listOpenJobs } from '@/lib/marketplace/repo';
import { getBriefSnapshotById } from '@/lib/snapshots/repo';

export async function GET(request: NextRequest) {
  const user = await getSessionFromRequest(request);
  if (!user || user.guest) return authError(401, 'unauthorized', 'Sign in to view jobs.');
  if (user.role !== 'freelancer') return authError(403, 'unauthorized', 'Only freelancer accounts can view the job board.');
  return authJson({ ok: true, jobs: await listOpenJobs() });
}

export async function POST(request: NextRequest) {
  const originError = validateOriginAndContentType(request);
  if (originError) return originError;
  const user = await getSessionFromRequest(request);
  if (!user || user.guest) return authError(401, 'unauthorized', 'Sign in to publish a job.');
  if (user.role !== 'client') return authError(403, 'unauthorized', 'Only client accounts can publish jobs.');
  const parsedBody = await parseJsonBody(request, 16 * 1024);
  if (!parsedBody.ok) return parsedBody.response;
  const parsed = CreateJobSchema.safeParse(parsedBody.data);
  if (!parsed.success) return authError(400, 'invalid_input', 'Please check the job fields.');
  const snapshot = await getBriefSnapshotById(parsed.data.snapshotId, user.id);
  if (!snapshot.ok) return authError(snapshot.status, 'invalid_input', snapshot.error);
  if (snapshot.snapshot.ownerUserId !== user.id) return authError(403, 'unauthorized', 'You can only publish your own brief.');
  const job = await createJob({ clientUserId: user.id, snapshotId: parsed.data.snapshotId, title: parsed.data.title, summary: parsed.data.summary, projectType: parsed.data.projectType, scope: parsed.data.scope, timeline: parsed.data.timeline });
  const freelancers = await listPublicFreelancerProfiles().catch(() => []);
  await Promise.all(
    freelancers
      .filter((fl) => !fl.isDemo && fl.userId !== user.id)
      .map((fl) =>
        createNotification(
          fl.userId,
          'job',
          'New client brief posted',
          `${job.title} · ${job.projectType} · ${job.timeline}`,
          '/freelancer/find-work',
        ).catch(() => {}),
      ),
  );
  return authJson({ ok: true, job }, { status: 201 });
}
