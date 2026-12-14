'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useRouter } from 'next/navigation';
import type { AuthUser } from '@/lib/auth';

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  accountsAvailable: boolean;
  setUser: (user: AuthUser | null) => void;
  refreshSession: () => Promise<AuthUser | null>;
  logout: () => Promise<void>;
  authFetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function safeSameOriginNext(): string {
  if (typeof window === 'undefined') return '/workspace';
  const candidate = `${window.location.pathname}${window.location.search}`;
  if (!candidate.startsWith('/') || candidate.startsWith('//') || candidate.startsWith('/\\')) {
    return '/workspace';
  }
  return candidate;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [accountsAvailable, setAccountsAvailable] = useState(true);
  const refreshPromiseRef = useRef<Promise<AuthUser | null> | null>(null);

  const tryRefreshTokens = useCallback(async (): Promise<AuthUser | null> => {
    if (refreshPromiseRef.current) return refreshPromiseRef.current;
    const promise = (async () => {
      try {
        const res = await fetch('/api/auth/refresh', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: '{}',
        });
        if (!res.ok) return null;
        const data = (await res.json()) as { user?: AuthUser | null };
        if (data.user) setUser(data.user);
        return data.user ?? null;
      } catch {
        return null;
      } finally {
        refreshPromiseRef.current = null;
      }
    })();
    refreshPromiseRef.current = promise;
    return promise;
  }, []);

  const refreshSession = useCallback(async (): Promise<AuthUser | null> => {
    try {
      const response = await fetch('/api/auth/session', {
        cache: 'no-store',
      });
      if (!response.ok) {
        setUser(null);
        return null;
      }
      const data = (await response.json()) as {
        user?: AuthUser | null;
        accountsAvailable?: boolean;
        canRefresh?: boolean;
      };
      if (typeof data.accountsAvailable === 'boolean') {
        setAccountsAvailable(data.accountsAvailable);
      }
      const nextUser = data.user ?? (data.canRefresh ? await tryRefreshTokens() : null);
      setUser(nextUser);
      return nextUser;
    } catch {
      return null;
    } finally {
      setLoading(false);
    }
  }, [tryRefreshTokens]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void refreshSession();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [refreshSession]);

  const authFetch = useCallback(
    async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      const first = await fetch(input, init);
      if (first.status !== 401) return first;

      const refreshed = await tryRefreshTokens();
      if (refreshed) {
        return fetch(input, init);
      }

      setUser(null);
      const next = safeSameOriginNext();
      router.replace(`/login?next=${encodeURIComponent(next)}`);
      return first;
    },
    [router, tryRefreshTokens],
  );

  const logout = useCallback(async () => {
    await fetch('/api/auth/logout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    });
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      accountsAvailable,
      setUser,
      refreshSession,
      logout,
      authFetch,
    }),
    [accountsAvailable, authFetch, loading, logout, refreshSession, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useOptionalAuth(): AuthContextValue | null {
  return useContext(AuthContext);
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider.');
  }
  return ctx;
}
