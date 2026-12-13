import { connection } from 'next/server';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireSessionOrRefresh } from '@/lib/auth/session';
import { getAuthRepo } from '@/lib/auth/repo';
import { countCompletedProjects, publishedFreelancerProfile } from '@/lib/freelancer-profile';
import { ClientProfileView } from '@/components/freelancer/ClientProfileView';

export const instant = false;

export default async function FreelancerProfilePage({params}: {params: Promise<{id:string}>}) {
  await connection();
  const { id } = await params;
  if (!id || id.length > 100) notFound();
  const viewer = await requireSessionOrRefresh('/freelancer/profile/' + encodeURIComponent(id));
  if (viewer.guest) return <main className="mx-auto max-w-3xl px-6 py-16"><h1 className="font-display text-3xl">Sign in to view this profile</h1><Link className="mt-4 inline-block underline" href={'/login?next=' + encodeURIComponent('/freelancer/profile/' + id)}>Sign in</Link></main>;
  const repo = await getAuthRepo();
  if (!repo) return <main className="mx-auto max-w-3xl px-6 py-16">Profiles are temporarily unavailable. Please try again.</main>;
  const user = await repo.findUserById(id);
  if (!user || !publishedFreelancerProfile(user)) notFound();
  const profile = publishedFreelancerProfile(user, countCompletedProjects(await repo.listBriefsByUserId(id)));
  if (!profile) notFound();
  return <main className="mx-auto max-w-5xl space-y-5 px-4 py-8 sm:px-6">
    <Link href="/workspace" className="text-sm font-semibold underline">← Back to workspace</Link>
    <ClientProfileView profile={profile}/>
  </main>;
}
