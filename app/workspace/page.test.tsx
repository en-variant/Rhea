import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthUser } from '@/lib/auth';
import { getAccessCookieName } from '@/lib/auth/cookies';
import { setAuthRepoForTests } from '@/lib/auth/repo';
import { MemoryAuthRepo } from '@/lib/auth/repo.memory';
import { signAccessToken } from '@/lib/auth/tokens';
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

const repo = new MemoryAuthRepo();
let clientUser: AuthUser;
let freelancerUser: AuthUser;

function session(token?: string) {
  const cookieName = getAccessCookieName();
  cookies.mockResolvedValue({
    get: (name: string) => (name === cookieName && token ? { value: token } : undefined),
  });
}

beforeEach(async () => {
  vi.clearAllMocks();
  connection.mockResolvedValue(undefined);
  repo.clear();
  setAuthRepoForTests(repo);

  const createdClient = await repo.createUser({
    _id: 'client-1',
    name: 'Client',
    email: 'client@example.test',
    passwordHash: 'hash',
    role: 'client',
  });
  const createdFreelancer = await repo.createUser({
    _id: 'freelancer-1',
    name: 'Freelancer',
    email: 'freelancer@example.test',
    passwordHash: 'hash',
    role: 'freelancer',
  });
  clientUser = {
    id: createdClient._id,
    email: createdClient.email,
    name: createdClient.name,
    role: createdClient.role,
  };
  freelancerUser = {
    id: createdFreelancer._id,
    email: createdFreelancer.email,
    name: createdFreelancer.name,
    role: createdFreelancer.role,
    freelancerProfile: {
      headline: '',
      bio: '',
      skills: [],
      experienceYears: 0,
      availability: 'available',
      portfolioUrl: '',
      published: false,
    },
  };
});

afterEach(() => {
  setAuthRepoForTests(null);
});

describe('workspace request-time session validation', () => {
  it('waits for the actual request before reading cookies or rendering the workspace', async () => {
    let release!: () => void;
    connection.mockReturnValueOnce(new Promise<void>(resolve => { release = resolve; }));
    const token = await signAccessToken({ sub: clientUser.id, role: 'client' });
    session(token);
    const page = WorkspacePage();
    expect(connection).toHaveBeenCalledOnce();
    expect(cookies).not.toHaveBeenCalled();
    release();
    expect((await page).props.user).toEqual(clientUser);
    expect(cookies).toHaveBeenCalledOnce();
  });

  it('keeps unauthenticated and expired sessions outside the workspace', async () => {
    session();
    await expect(WorkspacePage()).rejects.toThrow('redirect:/login?next=%2Fworkspace');
    const expiredToken = await signAccessToken(
      { sub: clientUser.id, role: 'client' },
      { nowSeconds: 1, ttlSeconds: 10 },
    );
    session(expiredToken);
    await expect(WorkspacePage()).rejects.toThrow('redirect:/login?next=%2Fworkspace');
  });

  it('allows freelancer sessions into the workspace', async () => {
    const token = await signAccessToken({
      sub: freelancerUser.id,
      role: 'freelancer',
    });
    session(token);
    const page = await WorkspacePage();
    expect(page.props.user).toEqual(freelancerUser);
  });
});
