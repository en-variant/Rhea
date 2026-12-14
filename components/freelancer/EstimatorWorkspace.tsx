'use client';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/auth/AuthProvider';
import type { AuthUser } from '@/lib/auth';
import { FreelancerDashboard } from './FreelancerDashboard';

export function EstimatorWorkspace({ user }: { user: AuthUser }) {
  const router = useRouter();
  const { setUser } = useAuth();
  async function logout() {
    const response = await fetch('/api/auth/logout', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}'
    });
    if (!response.ok) throw new Error('Could not sign out.');
    setUser(null);
    router.replace('/choose');
    router.refresh();
  }
  return <FreelancerDashboard user={user} onLogout={logout} projectTools />;
}
