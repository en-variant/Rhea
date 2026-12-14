'use client';

import { useState } from 'react';
import { RheaIllusionLoader } from './RheaIllusionLoader';

export function RheaIllusionLoaderGate() {
  const [showLoader, setShowLoader] = useState(true);

  if (!showLoader) return null;

  return (
    <RheaIllusionLoader
      isReady
      minDurationMs={2100}
      onFinished={() => setShowLoader(false)}
    />
  );
}
