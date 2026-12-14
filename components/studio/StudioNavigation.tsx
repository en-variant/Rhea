'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Logo } from '@/components/Logo';
import { AppHeader } from '@/components/AppHeader';
import { useOptionalAuth } from '@/components/auth/AuthProvider';
import { useRheaStore } from '@/lib/store';

export function StudioNavigation() {
  const auth = useOptionalAuth();
  const user = auth?.user ?? null;
  const router = useRouter();

  const currentStep = useRheaStore((s) => s.currentStep);
  const analysis = useRheaStore((s) => s.analysis);
  const text = useRheaStore((s) => s.text);
  const projectType = useRheaStore((s) => s.projectType);
  const setCurrentStep = useRheaStore((s) => s.setCurrentStep);
  const resetFlow = useRheaStore((s) => s.resetFlow);
  const aiConsent = useRheaStore((s) => s.aiConsent);
  const aiEnabled = useRheaStore((s) => s.aiEnabled);
  const setAiEnabled = useRheaStore((s) => s.setAiEnabled);

  if (user) {
    return (
      <AppHeader
        user={user}
        currentStep={currentStep}
        hasAnalysis={analysis !== null}
        canReset={analysis !== null || text.length > 0 || projectType !== 'website'}
        onSelectStep={(step) => {
          setCurrentStep(step);
          router.push('/workspace');
        }}
        onReset={() => {
          resetFlow();
          router.push('/workspace');
        }}
        onLogout={async () => {
          if (auth?.logout) {
            await auth.logout();
          } else {
            await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
          }
          router.push('/');
        }}
        aiConsent={aiConsent}
        aiEnabled={aiEnabled}
        onSetAiEnabled={setAiEnabled}
      />
    );
  }

  return (
    <header className="shrink-0 border-b border-forest/15 bg-cream text-forestDeep">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-3 py-2 sm:px-5">
        <Link href="/workspace" aria-label="Rhea workspace">
          <Logo variant="light" width={110} />
        </Link>
        <nav aria-label="Main navigation" className="flex items-center gap-2">
          <Link
            href="/workspace"
            className="rounded-xl px-3 py-2 text-sm font-medium hover:bg-forest/8"
          >
            Workspace
          </Link>
          <Link
            href="/login"
            className="rounded-xl border border-forest/20 px-3 py-2 text-sm font-medium hover:bg-forest/5"
          >
            Sign in
          </Link>
        </nav>
      </div>
    </header>
  );
}
