'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { LogIn, LogOut, MessageSquare, User, UserCircle2, UserPlus } from 'lucide-react';
import { useOptionalAuth } from '@/components/auth/AuthProvider';

export function ProfileMenu({ unreadCount = 0 }: { unreadCount?: number }) {
  const auth = useOptionalAuth();
  const user = auth?.user ?? null;
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const closeOnPointer = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', closeOnPointer);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnPointer);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [open]);

  async function signOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
      auth?.setUser(null);
      setOpen(false);
      window.location.replace('/');
    } finally {
      setSigningOut(false);
    }
  }

  const itemClass = 'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-forestDeep transition-colors hover:bg-creamSoft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest';

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        aria-label="Open profile menu"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="grid size-10 place-items-center rounded-full border border-forest/20 bg-cream text-forestDeep transition-colors hover:border-forest/40 hover:bg-creamSoft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
      >
        {user?.name ? <User className="size-5" aria-hidden="true" /> : <UserCircle2 className="size-5" aria-hidden="true" />}
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Profile actions"
          className="absolute right-0 top-full z-50 mt-2 w-60 rounded-2xl border border-forest/15 bg-cream p-1.5 shadow-xl"
        >
          {user && !user.guest ? (
            <>
              <Link href="/account" role="menuitem" onClick={() => setOpen(false)} className={itemClass}>
                <UserCircle2 className="size-4 text-forest" aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate">{user.name}</span>
              </Link>
              {user.role === 'freelancer' && (
                <Link href="/freelancer/profile" role="menuitem" onClick={() => setOpen(false)} className={itemClass}>
                  <User className="size-4 text-forest" aria-hidden="true" />
                  <span>Profile setup</span>
                </Link>
              )}
              <Link href="/inbox" role="menuitem" onClick={() => setOpen(false)} className={itemClass}>
                <MessageSquare className="size-4 text-forest" aria-hidden="true" />
                <span className="flex-1">Inbox &amp; chat</span>
                {unreadCount > 0 && <span className="rounded-full bg-coralText px-1.5 py-0.5 text-[10px] font-bold text-white">{unreadCount}</span>}
              </Link>
              <div className="my-1 border-t border-forest/10" />
              <button type="button" role="menuitem" disabled={signingOut} onClick={() => void signOut()} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-coralText transition-colors hover:bg-coral/10 disabled:opacity-60">
                <LogOut className="size-4" aria-hidden="true" />
                <span>{signingOut ? 'Signing out...' : 'Sign out'}</span>
              </button>
            </>
          ) : (
            <>
              <Link href="/login" role="menuitem" onClick={() => setOpen(false)} className={itemClass}>
                <LogIn className="size-4 text-forest" aria-hidden="true" />
                <span>Sign in</span>
              </Link>
              <Link href="/register" role="menuitem" onClick={() => setOpen(false)} className={itemClass}>
                <UserPlus className="size-4 text-forest" aria-hidden="true" />
                <span>Create account</span>
              </Link>
            </>
          )}
        </div>
      )}
    </div>
  );
}
