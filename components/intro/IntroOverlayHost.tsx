'use client';

import dynamic from 'next/dynamic';
import { useCallback, useState } from 'react';
import { usePathname } from 'next/navigation';
import { BrandLoader } from '@/components/BrandLoader';

const IntroOverlay = dynamic(() => import('./IntroOverlay'), {
  ssr: false,
});

export default function IntroOverlayHost() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(pathname === '/');
  const [loading, setLoading] = useState(pathname === '/');
  const [previousPathname, setPreviousPathname] = useState(pathname);
  const completeLoading = useCallback(() => setLoading(false), []);
  const completeIntro = useCallback(() => setVisible(false), []);

  if (pathname !== previousPathname) {
    setPreviousPathname(pathname);
    if (pathname === '/') {
      setVisible(true);
      setLoading(true);
    } else if (loading) {
      setVisible(false);
      setLoading(false);
    }
  }

  if (!visible) return null;
  if (loading) return <BrandLoader onComplete={completeLoading} />;

  return <IntroOverlay onComplete={completeIntro} />;
}
