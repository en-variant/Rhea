import { z } from 'zod';
import { ALLOWED_CURRENCIES } from './types';

const EmailSchema = z
  .string()
  .trim()
  .min(3)
  .max(254)
  .email('Enter a valid email address.')
  .transform((value) => value.toLowerCase());

const RoleSchema = z.enum(['client', 'freelancer']);
const FocusSchema = z.enum(['websites', 'branding', 'both']);

const HourlyRateSchema = z
  .object({
    amount: z.number().min(1).max(100_000),
    currency: z.enum(ALLOWED_CURRENCIES as [string, ...string[]]),
  })
  .strict();

export const RegisterSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(60),
    email: EmailSchema,
    password: z.string().min(1).max(128),
    confirmPassword: z.string().min(1).max(128),
    role: RoleSchema,
    business: z.string().trim().min(1).max(80).optional(),
    focus: FocusSchema.optional(),
    hourlyRate: HourlyRateSchema.optional(),
    acceptedTerms: z.literal(true, {
      error: 'You must accept the terms to create an account.',
    }),
  })
  .strict()
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

export const LoginSchema = z
  .object({
    email: EmailSchema,
    password: z.string().min(1).max(128),
    remember: z.boolean().optional(),
    expectedRole: RoleSchema.optional(),
  })
  .strict();

const PortfolioUrlSchema = z.string().trim().max(500).refine(value => {
  if (!value) return true;
  try { const url = new URL(value); return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password; }
  catch { return false; }
}, 'Enter a valid http or https portfolio link.');

export const FreelancerProfileSchema = z.object({
  headline: z.string().trim().max(100),
  bio: z.string().trim().max(1200),
  skills: z.array(z.string().trim().min(1).max(40)).max(15)
    .transform(skills => Array.from(new Map(skills.map(skill => [skill.toLowerCase(), skill])).values())),
  experienceYears: z.number().int().min(0).max(70),
  availability: z.enum(['available', 'limited', 'unavailable']),
  portfolioUrl: PortfolioUrlSchema,
  avatar: z.string().max(16000).regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/).optional(),
  completedProjects: z.number().int().min(0).max(100000).optional(),
  portfolioProjects: z.array(z.object({
    title: z.string().trim().min(1).max(80),
    description: z.string().trim().max(300),
    url: PortfolioUrlSchema,
  }).strict()).max(5).optional(),
  published: z.boolean().optional(),
}).strict().refine(profile => !profile.published || (!!profile.headline && !!profile.bio && profile.skills.length > 0), {
  message: 'Add a headline, bio and at least one skill before publishing.',
});

export const ProfilePatchSchema = z
  .object({
    name: z.string().trim().min(2).max(60).optional(),
    business: z.string().trim().min(1).max(80).nullable().optional(),
    focus: FocusSchema.nullable().optional(),
    hourlyRate: HourlyRateSchema.nullable().optional(),
    freelancerProfile: FreelancerProfileSchema.optional(),
  })
  .strict()
  .refine(
    (data) =>
      data.name !== undefined ||
      data.business !== undefined ||
      data.focus !== undefined ||
      data.hourlyRate !== undefined || data.freelancerProfile !== undefined,
    { message: 'Provide at least one field to update.' },
  );

export const ChangePasswordSchema = z
  .object({
    currentPassword: z.string().min(1).max(128),
    newPassword: z.string().min(1).max(128),
    confirmNewPassword: z.string().min(1).max(128),
  })
  .strict()
  .refine((data) => data.newPassword === data.confirmNewPassword, {
    message: 'New passwords do not match.',
    path: ['confirmNewPassword'],
  });

export const DeleteAccountSchema = z
  .object({
    password: z.string().min(1).max(128),
  })
  .strict();

export const GuestSchema = z
  .object({
    role: RoleSchema,
  })
  .strict();

export const SaveBriefSchema = z
  .object({
    id: z.string().trim().min(1).max(100).optional(),
    title: z.string().trim().min(1).max(120),
    state: z.unknown(),
    ownerId: z.string().max(100).optional(),
  })
  .strict();
