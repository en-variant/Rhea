import type { FreelancerProfileRecord } from '@/lib/freelancers/schema';
import type { JobRecord } from '@/lib/marketplace/schema';

const SERVICE_TERMS: Record<FreelancerProfileRecord['services'][number], string[]> = {
  Design: ['design', 'visual', 'creative', 'layout', 'ui', 'ux'],
  'Frontend Build': ['frontend', 'front-end', 'development', 'developer', 'code', 'web'],
  'Full Website': ['website', 'web site', 'web design', 'web development', 'landing page'],
  'Branding & Logo': ['brand', 'branding', 'logo', 'identity'],
  'E-commerce': ['ecommerce', 'e-commerce', 'online store', 'shop', 'product'],
  'Booking Setup': ['booking', 'appointment', 'reservation', 'schedule'],
};

const INDUSTRY_TERMS: Record<FreelancerProfileRecord['industries'][number], string[]> = {
  'Hospitality & Food': ['hospitality', 'restaurant', 'food', 'cafe', 'catering'],
  'Local Services': ['local service', 'service business', 'contractor', 'plumber', 'electrician'],
  'Creative & Portfolio': ['creative', 'portfolio', 'artist', 'photography', 'photographer'],
  'Health & Wellness': ['health', 'wellness', 'fitness', 'clinic', 'therapy'],
  Education: ['education', 'school', 'course', 'learning', 'tutor'],
  'Tech & SaaS': ['tech', 'saas', 'software', 'startup', 'app'],
  'Retail & E-commerce': ['retail', 'ecommerce', 'e-commerce', 'online store', 'shop'],
  Nonprofit: ['nonprofit', 'non-profit', 'charity', 'community', 'fundraising'],
};

function matchesAny(text: string, terms: string[]) {
  return terms.some((term) => text.includes(term));
}

export function recommendJobs(
  jobs: JobRecord[],
  profile: FreelancerProfileRecord | null,
  limit = 3,
): JobRecord[] {
  const serviceTerms = profile?.services.flatMap((service) => SERVICE_TERMS[service]) ?? [];
  const industryTerms = profile?.industries.flatMap((industry) => INDUSTRY_TERMS[industry]) ?? [];

  return [...jobs]
    .map((job) => {
      const text = `${job.projectType} ${job.title} ${job.summary} ${job.scope}`.toLowerCase();
      const score =
        (serviceTerms.length > 0 && matchesAny(text, serviceTerms) ? 2 : 0) +
        (industryTerms.length > 0 && matchesAny(text, industryTerms) ? 1 : 0);
      return { job, score };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || b.job.updatedAt.localeCompare(a.job.updatedAt))
    .slice(0, limit)
    .map(({ job }) => job);
}
