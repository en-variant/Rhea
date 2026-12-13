import { notFound } from 'next/navigation';
import { AiDebugClient } from './panel';

export default function AiDebugPage() {
  const allowed =
    process.env.NODE_ENV !== 'production' || process.env.VERCEL_ENV === 'preview';
  if (!allowed) notFound();
  return <AiDebugClient />;
}
