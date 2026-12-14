'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { useAuth } from '@/components/auth/AuthProvider';
import { activeClientProject, openClientProject, storedActiveProject } from '@/lib/client-projects';

const StudioClient = dynamic(() => import('@/components/studio/StudioClient'), {
  ssr: false,
  loading: () => (
    <div className="flex min-h-0 flex-1 items-center justify-center bg-cream text-forestDeep">
      <p className="text-sm font-medium">Loading Studio...</p>
    </div>
  ),
});

export function StudioLoader() {
  const { user, loading } = useAuth();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (loading) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
    if (user?.role === 'client' && !user.guest && !activeClientProject(user.id)) {
      const project = storedActiveProject(user.id);
      if (project) openClientProject(user, project);
    }
    setReady(true);
    });
    return () => { cancelled = true; };
  }, [user, loading]);
  if (!ready) return <div className="flex h-dvh items-center justify-center">Loading Studio…</div>;
  return <StudioClient />;
}
