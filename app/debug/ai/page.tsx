import { notFound } from 'next/navigation';
import { AiDebugClient } from './panel';

export default function AiDebugPage() {
  if (process.env.NODE_ENV === 'production') notFound();
  return <AiDebugClient />;
}
