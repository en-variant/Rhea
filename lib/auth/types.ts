export type UserRole = 'client' | 'freelancer';
export type FocusArea = 'websites' | 'branding' | 'both';
export type Currency = 'USD' | 'EUR' | 'GBP' | 'INR' | 'CAD' | 'AUD';

export const ALLOWED_CURRENCIES: readonly Currency[] = [
  'USD',
  'EUR',
  'GBP',
  'INR',
  'CAD',
  'AUD',
] as const;

export interface HourlyRate {
  amount: number;
  currency: Currency;
}

export interface PortfolioProject {
  title: string;
  description: string;
  url: string;
}

export interface FreelancerProfile {
  headline: string;
  bio: string;
  skills: string[];
  experienceYears: number;
  availability: 'available' | 'limited' | 'unavailable';
  portfolioUrl: string;
  avatar?: string;
  completedProjects?: number;
  portfolioProjects?: PortfolioProject[];
  published?: boolean;
}

export const EMPTY_FREELANCER_PROFILE: FreelancerProfile = {
  headline: '',
  bio: '',
  skills: [],
  experienceYears: 0,
  availability: 'available',
  portfolioUrl: '',
  published: false,
};

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  business?: string;
  focus?: FocusArea;
  hourlyRate?: HourlyRate;
  freelancerProfile?: FreelancerProfile;
  guest?: boolean;
}

export interface UserRecord {
  _id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  business?: string;
  focus?: FocusArea;
  hourlyRate?: HourlyRate;
  freelancerProfile?: FreelancerProfile;
  createdAt: Date;
  updatedAt: Date;
}

export interface SessionRecord {
  _id: string;
  userId: string;
  refreshHash: string;
  family: string;
  expiresAt: Date;
  createdAt: Date;
  userAgent: string;
}

export interface RateLimitRecord {
  key: string;
  count: number;
  expiresAt: Date;
}

export interface BriefRecord {
  _id: string;
  userId: string;
  title: string;
  state: unknown;
  updatedAt: Date;
}

export type AuthErrorCode =
  | 'invalid_input'
  | 'email_taken'
  | 'invalid_credentials'
  | 'rate_limited'
  | 'unauthorized'
  | 'forbidden'
  | 'not_found'
  | 'invalid_state'
  | 'disabled'
  | 'service_unavailable';

export function toPublicUser(user: UserRecord): AuthUser {
  return {
    id: user._id,
    email: user.email,
    name: user.name,
    role: user.role,
    ...(user.business ? { business: user.business } : {}),
    ...(user.focus ? { focus: user.focus } : {}),
    ...(user.hourlyRate ? { hourlyRate: user.hourlyRate } : {}),
    ...(user.role === 'freelancer'
      ? {
          freelancerProfile: user.freelancerProfile ?? {
            headline: '',
            bio: '',
            skills: [],
            experienceYears: 0,
            availability: 'available',
            portfolioUrl: '',
            published: false,
          },
        }
      : {}),
  };
}
