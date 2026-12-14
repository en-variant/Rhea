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

export const FREELANCER_CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD'] as const;
export const FREELANCER_AVAILABILITY = ['available', 'limited', 'booked'] as const;

const ServicePriceSchema = z.object({
  service: z.enum(FREELANCER_SERVICES),
  amount: z.number().int().min(1).max(100_000),
}).strict();

const PortfolioItemSchema = z.object({
  title: z.string().trim().min(1).max(80),
  description: z.string().trim().max(300).default(''),
  images: z.array(z.string().trim().min(1).max(16000)).max(10).default([]),
  link: z.string().trim().max(500).default(''),
  role: z.string().trim().max(80).default(''),
}).strict();

export const FreelancerProfileInputSchema = z
  .object({
    displayName: z.string().trim().min(2).max(60),
    headline: z.string().trim().min(2).max(100),
    bio: z.string().trim().max(300).default(''),
    industries: z.array(z.enum(FREELANCER_INDUSTRIES)).min(1).max(5),
    services: z.array(z.enum(FREELANCER_SERVICES)).min(1).max(6),
    hourlyRate: z.number().int().min(5).max(100_000).nullable().default(null),
    currency: z.enum(FREELANCER_CURRENCIES).default('INR'),
    availability: z.enum(FREELANCER_AVAILABILITY).default('available'),
    showInDirectory: z.boolean().default(false),
    hoursPerPageOverride: z.number().int().min(1).max(20).nullable().default(null),
    location: z.string().trim().min(2).max(100).default(''),
    languages: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
    portfolio: z.array(PortfolioItemSchema).max(10).default([]),
    servicePrices: z.array(ServicePriceSchema).max(6).default([]),
  })
  .strict();

export interface FreelancerProfileInput {
  displayName: string;
  headline: string;
  bio: string;
  industries: (typeof FREELANCER_INDUSTRIES)[number][];
  services: (typeof FREELANCER_SERVICES)[number][];
  hourlyRate: number | null;
  currency: (typeof FREELANCER_CURRENCIES)[number];
  availability: (typeof FREELANCER_AVAILABILITY)[number];
  showInDirectory: boolean;
  hoursPerPageOverride: number | null;
  location?: string;
  languages?: string[];
  portfolio?: Array<{ title: string; description?: string; images?: string[]; link?: string; role?: string }>;
  servicePrices?: Array<{ service: (typeof FREELANCER_SERVICES)[number]; amount: number }>;
}

export interface FreelancerProfileRecord extends Omit<FreelancerProfileInput, 'location' | 'languages' | 'portfolio' | 'servicePrices'> {
  location: string;
  languages: string[];
  portfolio: Array<{ title: string; description: string; images: string[]; link: string; role: string }>;
  servicePrices: Array<{ service: (typeof FREELANCER_SERVICES)[number]; amount: number }>;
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
  skills?: readonly string[];
  hourlyRate: number | null;
  currency: (typeof FREELANCER_CURRENCIES)[number];
  availability: (typeof FREELANCER_AVAILABILITY)[number];
  hoursPerPageOverride: number | null;
  location: string;
  languages: readonly string[];
  portfolio: ReadonlyArray<{ title: string; description: string; images: string[]; link: string; role: string }>;
  servicePrices: ReadonlyArray<{ service: (typeof FREELANCER_SERVICES)[number]; amount: number }>;
  isDemo: boolean;
}

export function isCompleteFreelancerProfile(record: FreelancerProfileRecord): boolean {
  return Boolean(
    record.displayName.trim() &&
    record.headline.trim() &&
    record.bio.trim() &&
    record.location?.trim() &&
    record.languages?.length &&
    record.industries.length &&
    record.services.length &&
    (record.hourlyRate !== null || record.servicePrices?.length)
  );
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
    location: record.location ?? '',
    languages: record.languages ?? [],
    portfolio: record.portfolio ?? [],
    servicePrices: record.servicePrices ?? [],
    isDemo: record.isDemo,
  };
}
