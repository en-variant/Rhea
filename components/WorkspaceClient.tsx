'use client';

import { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import AuthenticatedWorkspace from '@/components/AuthenticatedWorkspace';
import type { AuthUser } from '@/lib/auth';
import { useRheaStore } from '@/lib/store';

export default function WorkspaceClient({ user }: { user: AuthUser }) {
  const router = useRouter();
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
    setUser(null);
    setAuthChecked(true);
    router.replace('/choose');
  }, [router, setAuthChecked, setUser]);

  return <AuthenticatedWorkspace user={user} onLogout={handleLogout} />;
}
