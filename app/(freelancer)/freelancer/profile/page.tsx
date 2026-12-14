import { connection } from 'next/server';
import { requireSessionOrRefresh } from '@/lib/auth/session';
import { FreelancerProfileEditor } from '@/components/freelancers/FreelancerProfileEditor';

export const instant = false;

export default async function FreelancerProfilePage() {
  await connection();
  const user = await requireSessionOrRefresh('/freelancer/profile');
  return (
    <main className="space-y-4">
      <div>
        <p className="font-mono text-xs uppercase tracking-widest text-coralText">
          Freelancer profile
        </p>
        <h1 className="mt-1 font-display text-3xl font-semibold text-forestDeep">
          Your profile &amp; availability
        </h1>
        <p className="mt-1 text-sm text-forestDeep/80">
          Clients see your public profile when reviewing proposals or browsing the directory.
        </p>
      </div>
      <FreelancerProfileEditor defaultName={user.name} />
    </main>
  );
}
