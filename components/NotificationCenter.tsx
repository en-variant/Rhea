'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bell } from 'lucide-react';
import type { AuthUser } from '@/lib/auth';
import type { NotificationRecord } from '@/lib/marketplace/schema';

export function NotificationCenter({ authFetch: providedFetch, user: providedUser }: { authFetch?: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>; user?: AuthUser | null } = {}) {
  const authFetch = providedFetch;
  const user = providedUser ?? null;
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!user || user.guest || !authFetch) return;
    let active = true;
    const load = async () => {
      try {
        const res = await authFetch('/api/notifications', { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        if (active) setNotifications(data.notifications ?? []);
      } catch {
        // Ignore network/test environment fetch errors
      }
    };
    void load();
    const timer = window.setInterval(() => void load(), 15_000);
    return () => { active = false; window.clearInterval(timer); };
  }, [authFetch, user]);

  const unread = notifications.filter((item) => !item.read).length;
  async function markRead() {
    if (authFetch) await authFetch('/api/notifications', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    setNotifications((items) => items.map((item) => ({ ...item, read: true })));
  }

  return <div className="relative"><button type="button" aria-label="Notifications" className="relative grid size-10 place-items-center rounded-xl border border-forest/20 bg-cream cursor-pointer" onClick={() => { setOpen((value) => !value); if (!open) void markRead(); }}><Bell size={18}/>{unread > 0 && <span className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-coral text-[10px] font-bold text-white">{unread}</span>}</button>{open && <aside className="absolute right-0 z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-forest/15 bg-cream p-3 shadow-xl"><h2 className="px-2 py-1 font-semibold">Notifications</h2><div className="mt-1 max-h-80 overflow-auto">{notifications.length ? notifications.map((item) => item.link ? <Link key={item.id} href={item.link} onClick={() => setOpen(false)} className="block rounded-xl px-2 py-3 text-sm hover:bg-forest/5"><strong>{item.title}</strong><p className="mt-1 text-forestDeep/70">{item.body}</p></Link> : <div key={item.id} className="rounded-xl px-2 py-3 text-sm"><strong>{item.title}</strong><p className="mt-1 text-forestDeep/70">{item.body}</p></div>) : <p className="px-2 py-4 text-sm text-forestDeep/70">No notifications yet.</p>}</div></aside>}</div>;
}
