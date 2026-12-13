'use client';

import { useParams } from 'next/navigation';
import { InboxView } from '@/components/chat/InboxView';

export default function ConversationPage() {
  const params = useParams<{ id: string }>();
  return <InboxView initialConversationId={params?.id ?? null} />;
}
