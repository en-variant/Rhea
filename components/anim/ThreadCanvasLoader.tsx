'use client';

import dynamic from 'next/dynamic';

const ThreadCanvas = dynamic(() => import('@/components/ThreadCanvas'), {
  ssr: false,
});

export function ThreadCanvasLoader() {
  return <ThreadCanvas />;
}
