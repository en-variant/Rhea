'use client';

import dynamic from 'next/dynamic';

const StudioClient = dynamic(() => import('@/components/studio/StudioClient'), {
  ssr: false,
  loading: () => (
    <div className="flex h-dvh items-center justify-center bg-cream text-forestDeep">
      <p className="text-sm font-medium">Loading Studio...</p>
    </div>
  ),
});

export function StudioLoader() {
  return <StudioClient />;
}
