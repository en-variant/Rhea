import { useRef } from 'react';
import type { PhotoRef } from '@/lib/studio/schema';

export interface BlockRenderContext {
  pageNames: readonly string[];
  activePageName: string;
  preview: boolean;
  onNavigatePage?: (pageName: string) => void;
  photos?: readonly PhotoRef[];
  photosEnabled?: boolean;
  onPickPhoto?: (slotId: string) => void;
}

export function useRenderCountAttr(): Record<string, number> {
  const countRef = useRef(0);
  // eslint-disable-next-line react-hooks/refs -- test-only render counter instrumentation
  countRef.current += 1;
  if (process.env.NODE_ENV === 'test') {
    // eslint-disable-next-line react-hooks/refs -- test-only render counter instrumentation
    return { 'data-render-count': countRef.current };
  }
  return {};
}
