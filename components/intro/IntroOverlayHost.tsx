'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';
import IntroOverlay from './IntroOverlay';

export default function IntroOverlayHost() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(pathname === '/');
  const [previousPathname, setPreviousPathname] = useState(pathname);

  if (pathname !== previousPathname) {
    setPreviousPathname(pathname);
    if (pathname === '/') setVisible(true);
  }

  if (!visible) return null;

  return <IntroOverlay onComplete={() => setVisible(false)} />;
}
