'use client';

import { useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { RoleRefusal } from '@/components/auth/RoleRefusal';
import { useAuth } from '@/components/auth/AuthProvider';
import AuthenticatedWorkspace from '@/components/AuthenticatedWorkspace';
import ClientProjects from '@/components/ClientProjects';
import type { AuthUser } from '@/lib/auth';
import { clearClientProjectCache, closeClientProject } from '@/lib/client-projects';
import { useRheaStore } from '@/lib/store';
import { useDesignStore } from '@/lib/studio/store';

export default function WorkspaceClient({ user }: { user: AuthUser }) {
  const router = useRouter();
  const { setUser: setAuthUser } = useAuth();
  const setUser = useRheaStore((state) => state.setUser);
  const setAuthChecked = useRheaStore((state) => state.setAuthChecked);

  // This user has been verified by the server on /workspace. Synchronize
  // the shared client auth context before navigating to the public directory.
  useEffect(() => { setAuthUser(user); }, [setAuthUser, user]);

  const handleLogout = useCallback(async () => {
    const response = await fetch('/api/auth/logout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    });
    if (!response.ok) {
      throw new Error('Sign out request failed.');
    }
    closeClientProject();
    clearClientProjectCache(user.id);
    useDesignStore.getState().clearAll();
    try {
      window.localStorage.removeItem('rhea-workflow-v1');
      window.localStorage.removeItem('rhea-design-v1');
    } catch {
      // Storage unavailable
    }
    setAuthUser(null);
    setUser(null);
    setAuthChecked(true);
    router.replace('/');
  }, [router, setAuthChecked, setAuthUser, setUser, user.id]);

  if (user.role === 'freelancer') {
    return <RoleRefusal requiredRole="client" currentUser={user} />;
  }

  if (!user.guest) return <ClientProjects key={user.id} user={user} onLogout={handleLogout} />;
  return <AuthenticatedWorkspace user={user} onLogout={handleLogout} />;
}
