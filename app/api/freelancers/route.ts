import { authJson } from '@/lib/auth/http';
import { listPublicFreelancerProfiles } from '@/lib/freelancers/repo';

export async function GET() {
  const profiles = await listPublicFreelancerProfiles();
  return authJson({ ok: true, profiles });
}
