'use client';

import { useCallback, useState } from 'react';
import { usePathname } from 'next/navigation';
import { BrandLoader } from '@/components/BrandLoader';

export default function IntroOverlayHost() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(pathname === '/');
  const [previousPathname, setPreviousPathname] = useState(pathname);
  const completeLoading = useCallback(() => setVisible(false), []);

  if (pathname !== previousPathname) {
    setPreviousPathname(pathname);
    if (pathname === '/') {
      setVisible(true);
    } else if (visible) {
      setVisible(false);
    }
  }

  if (!visible) return null;
  return <BrandLoader onComplete={completeLoading} />;
}
