import type { ReactNode } from 'react';
import { StudioAppShell } from '@/components/studio/StudioAppShell';

export default function StudioLayout({ children }: { children: ReactNode }) {
  return <StudioAppShell>{children}</StudioAppShell>;
}
