'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { BrandLoader } from '@/components/BrandLoader';
import IntroOverlay from './IntroOverlay';

export default function IntroOverlayHost() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(pathname === '/');
  const [loading, setLoading] = useState(pathname === '/');
  const [previousPathname, setPreviousPathname] = useState(pathname);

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
  if (loading) return <BrandLoader onComplete={() => setLoading(false)} />;

  return <IntroOverlay onComplete={() => setVisible(false)} />;
}
