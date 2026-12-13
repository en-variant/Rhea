import { z } from 'zod';

export const FREELANCER_INDUSTRIES = [
  'Hospitality & Food',
  'Local Services',
  'Creative & Portfolio',
  'Health & Wellness',
  'Education',
  'Tech & SaaS',
  'Retail & E-commerce',
  'Nonprofit',
] as const;

export const FREELANCER_SERVICES = [
  'Design',
  'Frontend Build',
  'Full Website',
  'Branding & Logo',
  'E-commerce',
  'Booking Setup',
] as const;

export const FREELANCER_CURRENCIES = ['USD', 'EUR', 'GBP', 'INR'] as const;
export const FREELANCER_AVAILABILITY = ['available', 'limited', 'booked'] as const;

export const FreelancerProfileInputSchema = z
  .object({
    displayName: z.string().trim().min(2).max(60),
    headline: z.string().trim().min(2).max(100),
    bio: z.string().trim().max(300).default(''),
    industries: z.array(z.enum(FREELANCER_INDUSTRIES)).min(1).max(5),
    services: z.array(z.enum(FREELANCER_SERVICES)).min(1).max(6),
    hourlyRate: z.number().int().min(5).max(1000).nullable().default(null),
    currency: z.enum(FREELANCER_CURRENCIES).default('USD'),
    availability: z.enum(FREELANCER_AVAILABILITY).default('available'),
    showInDirectory: z.boolean().default(false),
    hoursPerPageOverride: z.number().int().min(1).max(20).nullable().default(null),
  })
  .strict();

export type FreelancerProfileInput = z.infer<typeof FreelancerProfileInputSchema>;

export interface FreelancerProfileRecord extends FreelancerProfileInput {
  userId: string;
  isDemo: boolean;
  updatedAt: string;
}

export interface PublicFreelancerProfile {
  userId: string;
  displayName: string;
  headline: string;
  bio: string;
  industries: readonly (typeof FREELANCER_INDUSTRIES)[number][];
  services: readonly (typeof FREELANCER_SERVICES)[number][];
  hourlyRate: number | null;
  currency: (typeof FREELANCER_CURRENCIES)[number];
  availability: (typeof FREELANCER_AVAILABILITY)[number];
  hoursPerPageOverride: number | null;
  isDemo: boolean;
}

export function toPublicFreelancerProfile(
  record: FreelancerProfileRecord,
): PublicFreelancerProfile {
  return {
    userId: record.userId,
    displayName: record.displayName,
    headline: record.headline,
    bio: record.bio,
    industries: record.industries,
    services: record.services,
    hourlyRate: record.hourlyRate,
    currency: record.currency,
    availability: record.availability,
    hoursPerPageOverride: record.hoursPerPageOverride,
    isDemo: record.isDemo,
  };
}
