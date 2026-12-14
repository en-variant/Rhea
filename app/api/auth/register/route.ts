import { randomUUID } from 'node:crypto';
import type { NextRequest } from 'next/server';
import { setAuthCookies } from '@/lib/auth/cookies';
import {
  authError,
  authJson,
  getClientIp,
  getUserAgent,
  parseJsonBody,
  validateOriginAndContentType,
} from '@/lib/auth/http';
import { hashPassword, validatePasswordPolicy } from '@/lib/auth/password';
import {
  checkRateLimit,
  makeRateLimitKey,
  recordRateLimitFailure,
  REGISTER_MAX_ATTEMPTS,
  REGISTER_WINDOW_MS,
} from '@/lib/auth/rate-limit';
import { DuplicateEmailError, getAuthRepo } from '@/lib/auth/repo';
import { RegisterSchema } from '@/lib/auth/schemas';
import {
  hashRefreshToken,
  signAccessToken,
  signRefreshToken,
} from '@/lib/auth/tokens';
import { toPublicUser, type Currency, type FreelancerProfile } from '@/lib/auth/types';
import { upsertFreelancerProfile } from '@/lib/freelancers/repo';
import type { FREELANCER_CURRENCIES } from '@/lib/freelancers/schema';

const EMPTY_FREELANCER_PROFILE: FreelancerProfile = {
  headline: '',
  bio: '',
  skills: [],
  experienceYears: 0,
  availability: 'available',
  portfolioUrl: '',
  completedProjects: 0,
  portfolioProjects: [],
  published: false,
};

export async function POST(request: NextRequest) {
  const originError = validateOriginAndContentType(request);
  if (originError) return originError;

  const repo = await getAuthRepo();
  if (!repo) {
    return authError(
      503,
      'disabled',
      'Accounts are unavailable right now. You can continue as a guest.',
    );
  }

  const ip = getClientIp(request);
  const rateKey = makeRateLimitKey(ip, 'register');
  const limit = await checkRateLimit(repo, rateKey, REGISTER_MAX_ATTEMPTS);
  if (!limit.allowed) {
    return authError(
      429,
      'rate_limited',
      'Too many registration attempts. Please try again later.',
      { 'Retry-After': String(limit.retryAfterSeconds) },
    );
  }

  const parsedBody = await parseJsonBody(request);
  if (!parsedBody.ok) return parsedBody.response;

  const parsed = RegisterSchema.safeParse(parsedBody.data);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? 'Invalid registration details.';
    return authError(400, 'invalid_input', firstIssue);
  }

  const input = parsed.data;
  const policy = validatePasswordPolicy(input.password, input.email);
  if (!policy.valid) {
    return authError(400, 'invalid_input', policy.reason ?? 'Password does not meet requirements.');
  }

  await recordRateLimitFailure(repo, rateKey, REGISTER_WINDOW_MS);

  const passwordHash = await hashPassword(input.password);

  try {
    const user = await repo.createUser({
      name: input.name,
      email: input.email,
      passwordHash,
      role: input.role,
      business: input.business,
      focus: input.focus,
      hourlyRate: input.hourlyRate
        ? {
            amount: input.hourlyRate.amount,
            currency: input.hourlyRate.currency as Currency,
          }
        : undefined,
      ...(input.role === 'freelancer'
        ? { freelancerProfile: EMPTY_FREELANCER_PROFILE }
        : {}),
    });

    if (user.role === 'freelancer') {
      const rateCurrency = user.hourlyRate?.currency;
      const supportedCurrency: (typeof FREELANCER_CURRENCIES)[number] =
        rateCurrency === 'USD' ||
        rateCurrency === 'EUR' ||
        rateCurrency === 'GBP' ||
        rateCurrency === 'INR'
          ? rateCurrency
          : 'INR';
      await upsertFreelancerProfile(user._id, {
        displayName: user.name,
        headline: user.focus === 'branding' ? 'Brand & visual designer' : 'Web designer & developer',
        bio: '',
        industries: ['Creative & Portfolio'],
        services: [user.focus === 'branding' ? 'Branding & Logo' : 'Full Website'],
        hourlyRate: user.hourlyRate?.amount ?? null,
        currency: supportedCurrency,
        availability: 'available',
        showInDirectory: true,
        hoursPerPageOverride: null,
        location: '',
        languages: ['English'],
        portfolio: [],
        servicePrices: [],
      }).catch(() => {});
    }

    const family = randomUUID();
    const accessToken = await signAccessToken({ sub: user._id, role: user.role });
    const refresh = await signRefreshToken({ sub: user._id, family });

    await repo.createSession({
      userId: user._id,
      refreshHash: hashRefreshToken(refresh.token),
      family,
      expiresAt: refresh.expiresAt,
      userAgent: getUserAgent(request),
    });

    const response = authJson({ ok: true, user: toPublicUser(user) }, { status: 201 });
    setAuthCookies(response, {
      accessToken,
      refreshToken: refresh.token,
      remember: false,
    });
    return response;
  } catch (error) {
    if (error instanceof DuplicateEmailError) {
      return authError(409, 'email_taken', 'An account with that email already exists.');
    }
    throw error;
  }
}
