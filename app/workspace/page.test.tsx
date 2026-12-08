import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createSessionToken, type AuthUser } from '@/lib/auth';
import WorkspacePage from './page';

const { connection, cookies, redirect } = vi.hoisted(() => ({
  connection: vi.fn<() => Promise<void>>(),
  cookies: vi.fn(),
  redirect: vi.fn((path: string): never => { throw new Error(`redirect:${path}`); }),
}));
vi.mock('next/server', () => ({ connection }));
vi.mock('next/headers', () => ({ cookies }));
vi.mock('next/navigation', () => ({ redirect }));
vi.mock('@/components/WorkspaceClient', () => ({ default: () => null }));

const client: AuthUser = { email: 'client@example.test', name: 'Client', role: 'client' };

function session(token?: string) {
  cookies.mockResolvedValue({ get: () => token ? { value: token } : undefined });
}

beforeEach(() => {
  vi.clearAllMocks();
  connection.mockResolvedValue(undefined);
});

describe('workspace request-time session validation', () => {
  it('waits for the actual request before reading cookies or rendering the workspace', async () => {
    let release!: () => void;
    connection.mockReturnValueOnce(new Promise<void>(resolve => { release = resolve; }));
    session(createSessionToken(client));
    const page = WorkspacePage();
    expect(connection).toHaveBeenCalledOnce();
    expect(cookies).not.toHaveBeenCalled();
    release();
    expect((await page).props.user).toEqual(client);
    expect(cookies).toHaveBeenCalledOnce();
  });

  it('keeps unauthenticated and expired sessions outside the workspace', async () => {
    session();
    await expect(WorkspacePage()).rejects.toThrow('redirect:/choose');
    session(createSessionToken(client, 1));
    await expect(WorkspacePage()).rejects.toThrow('redirect:/choose');
  });

  it('preserves the freelancer launching-soon redirect', async () => {
    session(createSessionToken({ ...client, role: 'freelancer' }));
    await expect(WorkspacePage()).rejects.toThrow('redirect:/choose?freelancer=launching-soon');
  });
});
