'use client';

import { lazy, Suspense, useState } from 'react';
import { usePathname } from 'next/navigation';

const IntroOverlay = lazy(() => import('./IntroOverlay'));

export default function IntroOverlayHost() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(pathname === '/');
  const [previousPathname, setPreviousPathname] = useState(pathname);

  if (pathname !== previousPathname) {
    setPreviousPathname(pathname);
    if (pathname === '/') setVisible(true);
  }

  if (!visible) return null;

  return (
    <Suspense fallback={null}>
      <IntroOverlay onComplete={() => setVisible(false)} />
    </Suspense>
  );
}
