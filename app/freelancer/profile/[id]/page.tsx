import { connection } from 'next/server';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireSessionOrRefresh } from '@/lib/auth/session';
import { getMyFreelancerProfile } from '@/lib/freelancers/repo';
import { toPublicFreelancerProfile } from '@/lib/freelancers/schema';
import { ClientProfileView } from '@/components/freelancer/ClientProfileView';
import { getAuthRepo } from '@/lib/auth/repo';
import { countCompletedProjects, publishedFreelancerProfile } from '@/lib/freelancer-profile';

export const instant = false;

export default async function FreelancerProfilePage({params}: {params: Promise<{id:string}>}) {
  await connection();
  const { id } = await params;
  if (!id || id.length > 100) notFound();
  const viewer = await requireSessionOrRefresh('/freelancer/profile/' + encodeURIComponent(id));
  if (viewer.guest) return <main className="mx-auto max-w-3xl px-6 py-16"><h1 className="font-display text-3xl">Sign in to view this profile</h1><Link className="mt-4 inline-block underline" href={'/login?next=' + encodeURIComponent('/freelancer/profile/' + id)}>Sign in</Link></main>;
  const record = await getMyFreelancerProfile(id);
  if (!record || !record.showInDirectory) {
    const repo = await getAuthRepo();
    const user = repo ? await repo.findUserById(id) : null;
    if (!user || !publishedFreelancerProfile(user)) notFound();
    const legacy = publishedFreelancerProfile(user, countCompletedProjects(repo ? await repo.listBriefsByUserId(id) : []));
    if (!legacy) notFound();
    return <main className="mx-auto max-w-5xl space-y-5 px-4 py-8 sm:px-6"><Link href="/workspace" className="text-sm font-semibold underline">← Back to workspace</Link><ClientProfileView profile={legacy}/></main>;
  }
  const publicProfile = toPublicFreelancerProfile(record);
  const profile = {
    id,
    name: publicProfile.displayName,
    headline: publicProfile.headline,
    bio: publicProfile.bio,
    location: publicProfile.location,
    languages: [...publicProfile.languages],
    servicePrices: publicProfile.servicePrices.map((sp) => ({
      service: sp.service,
      amount: sp.amount,
      currency: publicProfile.currency,
    })),
    skills: publicProfile.services as unknown as string[],
    experienceYears: 0,
    availability: (publicProfile.availability === 'booked' ? 'unavailable' : publicProfile.availability) as 'available' | 'limited' | 'unavailable',
    portfolioUrl: '',
    hourlyRate: publicProfile.hourlyRate ? { amount: publicProfile.hourlyRate, currency: publicProfile.currency } : undefined,
    completedProjects: 0,
    rheaCompleted: 0,
    portfolioProjects: publicProfile.portfolio.map((item) => ({
      title: item.title,
      description: item.description,
      url: item.link,
      role: item.role,
      images: item.images,
    })),
  };
  return <main className="mx-auto max-w-5xl space-y-5 px-4 py-8 sm:px-6">
    <Link href={viewer.role === 'freelancer' ? '/freelancer' : '/freelancers'} className="text-sm font-semibold underline">
      {viewer.role === 'freelancer' ? '← Back to freelancer home' : '← Back to freelancers'}
    </Link>
    <ClientProfileView profile={profile}/>
  </main>;
}
