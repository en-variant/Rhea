import { authJson } from '@/lib/auth/http';
import { isMongoConfigured } from '@/lib/auth/repo';
import { seedDemoFreelancers } from '@/lib/freelancers/demoSeed';
import { listPublicFreelancerProfiles } from '@/lib/freelancers/repo';

export async function GET() {
  let profiles = await listPublicFreelancerProfiles();
  if (
    profiles.length === 0 &&
    (process.env.NODE_ENV !== 'production' ||
      (process.env.SEED_DEMO === 'true' && isMongoConfigured()))
  ) {
    await seedDemoFreelancers();
    profiles = await listPublicFreelancerProfiles();
  }
  return authJson({ ok: true, profiles });
}
