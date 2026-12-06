'use client';

import { SiteCanvas } from '@/components/canvas/SiteCanvas';

export function DecisionBoard(props: { onOpenTopic: (topicId: string) => void }) {
  void props.onOpenTopic;
  return <SiteCanvas />;
}
