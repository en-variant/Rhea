import Link from 'next/link';
import { connection } from 'next/server';
import { redirect } from 'next/navigation';
import { ScopeGuardPanel } from '@/components/ScopeGuardPanel';
import { requireSessionOrRefresh } from '@/lib/auth/session';

export const instant = false;
export default async function ProjectScopePage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const path = `/projects/${encodeURIComponent(id)}/scope`;
  const user = await requireSessionOrRefresh(path);
  if (user.guest) redirect(`/login?next=${encodeURIComponent(path)}`);
  return <main className="mx-auto max-w-5xl space-y-5 px-4 py-6">
    <Link href="/inbox" className="text-sm font-semibold text-forest">Back to inbox</Link>
    <h1 className="font-display text-3xl font-semibold">Project scope agreement</h1>
    <ScopeGuardPanel key={id} projectId={id} />
  </main>;
}
