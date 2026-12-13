import { upsertFreelancerProfile } from './repo';
import type { FreelancerProfileInput } from './schema';

export interface DemoFreelancerSeed {
  userId: string;
  name: string;
  email: string;
  profile: FreelancerProfileInput;
}

export const DEMO_FREELANCERS: readonly DemoFreelancerSeed[] = [
  {
    userId: 'demo_freelancer_a',
    name: 'Demo freelancer A',
    email: 'demo-a@example.invalid',
    profile: {
      displayName: 'Demo freelancer A',
      headline: 'Hospitality & local cafe websites',
      bio: 'Automated demo profile for testing brief requests.',
      industries: ['Hospitality & Food', 'Local Services'],
      services: ['Design', 'Full Website'],
      hourlyRate: 65,
      currency: 'USD',
      availability: 'available',
      showInDirectory: true,
      hoursPerPageOverride: null,
    },
  },
  {
    userId: 'demo_freelancer_b',
    name: 'Demo freelancer B',
    email: 'demo-b@example.invalid',
    profile: {
      displayName: 'Demo freelancer B',
      headline: 'Clean studio & portfolio builds',
      bio: 'Automated demo profile for testing brief requests.',
      industries: ['Creative & Portfolio', 'Education'],
      services: ['Design', 'Frontend Build'],
      hourlyRate: 75,
      currency: 'EUR',
      availability: 'available',
      showInDirectory: true,
      hoursPerPageOverride: null,
    },
  },
  {
    userId: 'demo_freelancer_c',
    name: 'Demo freelancer C',
    email: 'demo-c@example.invalid',
    profile: {
      displayName: 'Demo freelancer C',
      headline: 'Booking & clinic web experiences',
      bio: 'Automated demo profile for testing brief requests.',
      industries: ['Health & Wellness', 'Local Services'],
      services: ['Full Website', 'Booking Setup'],
      hourlyRate: 55,
      currency: 'GBP',
      availability: 'limited',
      showInDirectory: true,
      hoursPerPageOverride: null,
    },
  },
  {
    userId: 'demo_freelancer_d',
    name: 'Demo freelancer D',
    email: 'demo-d@example.invalid',
    profile: {
      displayName: 'Demo freelancer D',
      headline: 'SaaS & startup landing pages',
      bio: 'Automated demo profile for testing brief requests.',
      industries: ['Tech & SaaS'],
      services: ['Design', 'Frontend Build'],
      hourlyRate: 3500,
      currency: 'INR',
      availability: 'available',
      showInDirectory: true,
      hoursPerPageOverride: null,
    },
  },
  {
    userId: 'demo_freelancer_e',
    name: 'Demo freelancer E',
    email: 'demo-e@example.invalid',
    profile: {
      displayName: 'Demo freelancer E',
      headline: 'Retail & boutique storefronts',
      bio: 'Automated demo profile for testing brief requests.',
      industries: ['Retail & E-commerce'],
      services: ['E-commerce', 'Full Website'],
      hourlyRate: 85,
      currency: 'USD',
      availability: 'available',
      showInDirectory: true,
      hoursPerPageOverride: null,
    },
  },
  {
    userId: 'demo_freelancer_f',
    name: 'Demo freelancer F',
    email: 'demo-f@example.invalid',
    profile: {
      displayName: 'Demo freelancer F',
      headline: 'Nonprofit & community hubs',
      bio: 'Automated demo profile for testing brief requests.',
      industries: ['Nonprofit', 'Education'],
      services: ['Design', 'Full Website'],
      hourlyRate: null,
      currency: 'USD',
      availability: 'available',
      showInDirectory: true,
      hoursPerPageOverride: null,
    },
  },
  {
    userId: 'demo_freelancer_g',
    name: 'Demo freelancer G',
    email: 'demo-g@example.invalid',
    profile: {
      displayName: 'Demo freelancer G',
      headline: 'Brand identity & logos',
      bio: 'Automated demo profile for testing brief requests.',
      industries: ['Hospitality & Food', 'Creative & Portfolio'],
      services: ['Branding & Logo', 'Design'],
      hourlyRate: 70,
      currency: 'EUR',
      availability: 'limited',
      showInDirectory: true,
      hoursPerPageOverride: null,
    },
  },
  {
    userId: 'demo_freelancer_h',
    name: 'Demo freelancer H',
    email: 'demo-h@example.invalid',
    profile: {
      displayName: 'Demo freelancer H',
      headline: 'Fast frontend & accessible builds',
      bio: 'Automated demo profile for testing brief requests.',
      industries: ['Tech & SaaS', 'Local Services'],
      services: ['Frontend Build', 'Full Website'],
      hourlyRate: 60,
      currency: 'GBP',
      availability: 'booked',
      showInDirectory: true,
      hoursPerPageOverride: null,
    },
  },
];

export function assertSeedAllowed(env: Record<string, string | undefined>): void {
  if (env.NODE_ENV === 'production' && env.SEED_DEMO !== 'true') {
    throw new Error('Refusing to seed demo data in production unless SEED_DEMO=true.');
  }
}

export async function seedDemoFreelancers(): Promise<number> {
  assertSeedAllowed(process.env);
  for (const item of DEMO_FREELANCERS) {
    await upsertFreelancerProfile(item.userId, item.profile, { isDemo: true });
  }
  return DEMO_FREELANCERS.length;
}
