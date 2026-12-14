import { FreelancerProfileSchema } from '@/lib/auth/schemas';
import type { FreelancerDirectoryUser } from '@/lib/auth/repo';
import type { AuthUser, FreelancerProfile, HourlyRate } from '@/lib/auth/types';

export type ClientFreelancerProfile = {
  id: string;
  name: string;
  hourlyRate?: HourlyRate;
  headline: string;
  bio: string;
  location?: string;
  languages?: string[];
  servicePrices?: Array<{ service: string; amount: number; currency?: string }>;
  skills: string[];
  experienceYears: number;
  availability: FreelancerProfile['availability'];
  portfolioUrl: string;
  avatar?: string;
  completedProjects: number;
  portfolioProjects: Array<{
    title: string;
    description: string;
    url?: string;
    role?: string;
    images?: string[];
  }>;
  rheaCompleted: number;
};

// An explicit client-facing projection. Never return account credentials,
// email, private project titles or internal profile settings.
export function freelancerProfilePreview(user: Pick<AuthUser, 'id' | 'name' | 'hourlyRate' | 'freelancerProfile'>, rheaCompleted = 0): ClientFreelancerProfile {
  const profile = user.freelancerProfile;
  return {
    id: user.id, name: user.name,
    ...(user.hourlyRate ? { hourlyRate: { ...user.hourlyRate } } : {}),
    headline: profile?.headline ?? '',
    bio: profile?.bio ?? '',
    skills: profile?.skills ?? [],
    experienceYears: profile?.experienceYears ?? 0,
    availability: profile?.availability ?? 'available',
    portfolioUrl: profile?.portfolioUrl ?? '',
    ...(profile?.avatar ? { avatar: profile.avatar } : {}),
    completedProjects: profile?.completedProjects ?? 0,
    portfolioProjects: profile?.portfolioProjects ?? [],
    rheaCompleted,
  };
}

export function publishedFreelancerProfile(user: FreelancerDirectoryUser, rheaCompleted = 0): ClientFreelancerProfile | null {
  if (user.role !== 'freelancer') return null;
  const parsed = FreelancerProfileSchema.safeParse(user.freelancerProfile);
  if (!parsed.success || !parsed.data.published) return null;
  return freelancerProfilePreview({ id: user._id, name: user.name, hourlyRate: user.hourlyRate, freelancerProfile: parsed.data }, rheaCompleted);
}

export function countCompletedProjects(records: {state: unknown}[]): number {
  return records.filter(({state}) => !!state && typeof state === 'object' && 'kind' in state && state.kind === 'freelancer-import-v1' && 'status' in state && state.status === 'completed').length;
}
