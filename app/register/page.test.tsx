import { beforeEach, describe, expect, it, vi } from 'vitest';
import RegisterPage from './page';

const mocks = vi.hoisted(() => ({
  connection: vi.fn(),
  getSession: vi.fn(),
  redirect: vi.fn((path: string): never => {
    throw new Error(`redirect:${path}`);
  }),
}));

vi.mock('next/server', () => ({ connection: mocks.connection }));
vi.mock('next/navigation', () => ({ redirect: mocks.redirect }));
vi.mock('@/lib/auth/session', () => ({
  getSession: mocks.getSession,
  sanitizeNextPath: (path?: string) =>
    path && path.startsWith('/') && !path.startsWith('//') ? path : '/workspace',
}));

describe('registration role handoff', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.connection.mockResolvedValue(undefined);
    mocks.getSession.mockResolvedValue(null);
  });

  it('preselects freelancer registration from its role query parameter', async () => {
    const page = await RegisterPage({
      searchParams: Promise.resolve({
        role: 'freelancer',
        next: '/workspace',
      }),
    });

    expect(page.props).toEqual({
      nextPath: '/workspace',
      initialRole: 'freelancer',
    });
  });

  it('defaults to client registration for generic links', async () => {
    const page = await RegisterPage({
      searchParams: Promise.resolve({}),
    });

    expect(page.props).toMatchObject({ initialRole: 'client' });
  });
});
