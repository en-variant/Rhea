'use client';

import { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { FreelancerDashboard } from '@/components/freelancer/FreelancerDashboard';
import { useAuth } from '@/components/auth/AuthProvider';
import AuthenticatedWorkspace from '@/components/AuthenticatedWorkspace';
import ClientProjects from '@/components/ClientProjects';
import type { AuthUser } from '@/lib/auth';
import { useRheaStore } from '@/lib/store';

export default function WorkspaceClient({ user }: { user: AuthUser }) {
  const router = useRouter();
  const { setUser: setAuthUser } = useAuth();
  const setUser = useRheaStore((state) => state.setUser);
  const setAuthChecked = useRheaStore((state) => state.setAuthChecked);

  const handleLogout = useCallback(async () => {
    const response = await fetch('/api/auth/logout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    });
    if (!response.ok) {
      throw new Error('Sign out request failed.');
    }
    if (user.guest && user.role === 'freelancer') {
      window.sessionStorage.removeItem(`rhea-freelancer-guest:${user.id}`);
    }
    setAuthUser(null);
    setUser(null);
    setAuthChecked(true);
    router.replace('/choose');
  }, [router, setAuthChecked, setAuthUser, setUser, user.guest, user.id, user.role]);

  if (user.role === 'freelancer') return <FreelancerDashboard key={user.id} user={user} onLogout={handleLogout} />;

  if (!user.guest) return <ClientProjects key={user.id} user={user} onLogout={handleLogout} />;
  return <AuthenticatedWorkspace user={user} onLogout={handleLogout} />;
}
