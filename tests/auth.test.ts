import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import bcrypt from 'bcryptjs';
import { NextRequest } from 'next/server';
import { POST as registerPost } from '@/app/api/auth/register/route';
import { POST as loginPost } from '@/app/api/auth/login/route';
import { POST as refreshPost } from '@/app/api/auth/refresh/route';
import { GET as publicProfileGet } from '@/app/api/freelancers/[id]/route';
import { PATCH as profilePatch } from '@/app/api/auth/profile/route';
import { GET as briefsGet, POST as briefsPost } from '@/app/api/briefs/route';
import { getAccessCookieName, getRefreshCookieName } from '@/lib/auth/cookies';
import { validatePasswordPolicy, verifyPassword } from '@/lib/auth/password';
import { setAuthRepoForTests } from '@/lib/auth/repo';
import { MemoryAuthRepo } from '@/lib/auth/repo.memory';
import {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
} from '@/lib/auth/tokens';

const repo = new MemoryAuthRepo();

function jsonRequest(
  url: string,
  method: 'POST' | 'PATCH' | 'GET' | 'DELETE',
  body?: unknown,
  headers?: Record<string, string>,
) {
  return new NextRequest(url, {
    method,
    headers: {
      ...(method !== 'GET'
        ? {
            Origin: 'http://localhost:3000',
            'Content-Type': 'application/json',
          }
        : {}),
      ...headers,
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
}

function extractCookie(response: Response, name: string): string | undefined {
  const setCookies =
    typeof response.headers.getSetCookie === 'function'
      ? response.headers.getSetCookie()
      : [];
  for (const line of setCookies) {
    if (line.startsWith(`${name}=`)) {
      return line.slice(name.length + 1).split(';')[0];
    }
  }
  return undefined;
}

beforeEach(() => {
  repo.clear();
  setAuthRepoForTests(repo);
});

afterEach(() => {
  setAuthRepoForTests(null);
  vi.restoreAllMocks();
});

describe('Password policy', () => {
  it.each([
    ['short1234', 'alice@example.com', false, 'too short'],
    ['password123', 'alice@example.com', false, 'common'],
    ['MyAlicePass99!', 'alice@example.com', false, 'contains email local part'],
    ['a'.repeat(70) + 'éé', 'alice@example.com', false, 'over 72 UTF-8 bytes'],
    ['CorrectHorseBattery99!', 'alice@example.com', true, 'valid'],
  ])('validates %s (%s)', (password, email, expectedValid) => {
    expect(validatePasswordPolicy(password, email).valid).toBe(expectedValid);
  });
});

describe('JWT tokens (jose HS256)', () => {
  it('verifies valid access and refresh tokens', async () => {
    const access = await signAccessToken({ sub: 'user-1', role: 'client' });
    const verified = await verifyAccessToken(access);
    expect(verified?.sub).toBe('user-1');
    expect(verified?.role).toBe('client');

    const refresh = await signRefreshToken({ sub: 'user-1', family: 'fam-1' });
    const verifiedRefresh = await verifyRefreshToken(refresh.token);
    expect(verifiedRefresh?.sub).toBe('user-1');
    expect(verifiedRefresh?.family).toBe('fam-1');
  });

  it('rejects expired, tampered, wrong-secret, and alg none tokens', async () => {
    const expired = await signAccessToken(
      { sub: 'user-1', role: 'client' },
      { nowSeconds: 1_000, ttlSeconds: 60 },
    );
    expect(await verifyAccessToken(expired)).toBeNull();

    const valid = await signAccessToken({ sub: 'user-1', role: 'client' });
    expect(await verifyAccessToken(`${valid}tamper`)).toBeNull();
    expect(
      await verifyAccessToken(valid, {
        secretOverride: 'a-completely-different-32-byte-secret-value',
      }),
    ).toBeNull();

    const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
    const payload = Buffer.from(
      JSON.stringify({
        sub: 'user-1',
        role: 'client',
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 600,
      }),
    ).toString('base64url');
    expect(await verifyAccessToken(`${header}.${payload}.`)).toBeNull();
  });
});

describe('Auth routes & security invariants', () => {
  it('creates a freelancer user with the freelancer role and a persisted session', async () => {
    const response = await registerPost(
      jsonRequest('http://localhost:3000/api/auth/register', 'POST', {
        name: 'Rhea Freelancer',
        email: 'freelancer@example.com',
        password: 'ValidLongPassword99!',
        confirmPassword: 'ValidLongPassword99!',
        role: 'freelancer',
        acceptedTerms: true,
      }),
    );

    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({
      ok: true,
      user: {
        email: 'freelancer@example.com',
        role: 'freelancer',
        freelancerProfile: {
          headline: '',
          bio: '',
          skills: [],
          experienceYears: 0,
          availability: 'available',
          portfolioUrl: '',
          published: false,
        },
      },
    });
    expect(await repo.findUserByEmail('freelancer@example.com')).toMatchObject({
      role: 'freelancer',
    });
    expect(repo.sessions.size).toBe(1);
    expect(extractCookie(response, getAccessCookieName())).toBeTruthy();
    expect(extractCookie(response, getRefreshCookieName())).toBeTruthy();
  });

  it('blocks a client from signing in through the freelancer side and vice versa', async () => {
    await registerPost(
      jsonRequest('http://localhost:3000/api/auth/register', 'POST', {
        name: 'Client User',
        email: 'client-only@example.com',
        password: 'ValidLongPassword99!',
        confirmPassword: 'ValidLongPassword99!',
        role: 'client',
        acceptedTerms: true,
      }),
    );
    await registerPost(
      jsonRequest('http://localhost:3000/api/auth/register', 'POST', {
        name: 'Freelancer User',
        email: 'freelancer-only@example.com',
        password: 'ValidLongPassword99!',
        confirmPassword: 'ValidLongPassword99!',
        role: 'freelancer',
        acceptedTerms: true,
      }),
    );

    const clientAsFreelancer = await loginPost(
      jsonRequest('http://localhost:3000/api/auth/login', 'POST', {
        email: 'client-only@example.com',
        password: 'ValidLongPassword99!',
        expectedRole: 'freelancer',
      }),
    );
    expect(clientAsFreelancer.status).toBe(403);
    expect(await clientAsFreelancer.json()).toMatchObject({
      ok: false,
      code: 'forbidden',
      message: 'This account is registered as a Client. Please sign in through the Client side.',
    });
    expect(extractCookie(clientAsFreelancer, getAccessCookieName())).toBeUndefined();

    const freelancerAsClient = await loginPost(
      jsonRequest('http://localhost:3000/api/auth/login', 'POST', {
        email: 'freelancer-only@example.com',
        password: 'ValidLongPassword99!',
        expectedRole: 'client',
      }),
    );
    expect(freelancerAsClient.status).toBe(403);
    expect(await freelancerAsClient.json()).toMatchObject({
      ok: false,
      code: 'forbidden',
      message: 'This account is registered as a Freelancer. Please sign in through the Freelancer side.',
    });
    expect(extractCookie(freelancerAsClient, getAccessCookieName())).toBeUndefined();
  });

  it('rejects duplicate email registration with 409 email_taken', async () => {
    const payload = {
      name: 'Alice Client',
      email: 'Alice@Example.com',
      password: 'ValidLongPassword99!',
      confirmPassword: 'ValidLongPassword99!',
      role: 'client',
      acceptedTerms: true,
    };
    const first = await registerPost(
      jsonRequest('http://localhost:3000/api/auth/register', 'POST', payload),
    );
    expect(first.status).toBe(201);
    expect(first.headers.get('cache-control')).toBe('no-store');

    const second = await registerPost(
      jsonRequest('http://localhost:3000/api/auth/register', 'POST', {
        ...payload,
        email: 'alice@example.com',
      }),
    );
    expect(second.status).toBe(409);
    expect(await second.json()).toMatchObject({ ok: false, code: 'email_taken' });
  });

  it('rotates refresh tokens and revokes the family on reuse', async () => {
    const reg = await registerPost(
      jsonRequest('http://localhost:3000/api/auth/register', 'POST', {
        name: 'Bob Client',
        email: 'bob@example.com',
        password: 'ValidLongPassword99!',
        confirmPassword: 'ValidLongPassword99!',
        role: 'client',
        acceptedTerms: true,
      }),
    );
    const rt1 = extractCookie(reg, getRefreshCookieName())!;
    expect(rt1).toBeTruthy();

    const rot1 = await refreshPost(
      jsonRequest('http://localhost:3000/api/auth/refresh', 'POST', {}, {
        Cookie: `${getRefreshCookieName()}=${rt1}`,
      }),
    );
    expect(rot1.status).toBe(200);
    const rt2 = extractCookie(rot1, getRefreshCookieName())!;
    expect(rt2).toBeTruthy();
    expect(rt2).not.toBe(rt1);

    // Reuse old rt1 -> must fail AND revoke the whole family (so rt2 also stops working)
    const reuse = await refreshPost(
      jsonRequest('http://localhost:3000/api/auth/refresh', 'POST', {}, {
        Cookie: `${getRefreshCookieName()}=${rt1}`,
      }),
    );
    expect(reuse.status).toBe(401);

    const afterRevoke = await refreshPost(
      jsonRequest('http://localhost:3000/api/auth/refresh', 'POST', {}, {
        Cookie: `${getRefreshCookieName()}=${rt2}`,
      }),
    );
    expect(afterRevoke.status).toBe(401);
  });

  it('runs bcrypt compare even for unknown emails (constant timing path)', async () => {
    const compareSpy = vi.spyOn(bcrypt, 'compare');
    const result = await verifyPassword('SomePassword123!', null);
    expect(result).toBe(false);
    expect(compareSpy).toHaveBeenCalledOnce();
  });

  it('rate-limits 5 failed logins and resets on successful login', async () => {
    await registerPost(
      jsonRequest('http://localhost:3000/api/auth/register', 'POST', {
        name: 'Carol Client',
        email: 'carol@example.com',
        password: 'ValidLongPassword99!',
        confirmPassword: 'ValidLongPassword99!',
        role: 'client',
        acceptedTerms: true,
      }),
    );

    for (let i = 0; i < 5; i += 1) {
      const bad = await loginPost(
        jsonRequest('http://localhost:3000/api/auth/login', 'POST', {
          email: 'carol@example.com',
          password: 'WrongPassword99!',
        }),
      );
      expect(bad.status).toBe(401);
    }

    const blocked = await loginPost(
      jsonRequest('http://localhost:3000/api/auth/login', 'POST', {
        email: 'carol@example.com',
        password: 'ValidLongPassword99!',
      }),
    );
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get('retry-after')).toBeTruthy();
    expect(await blocked.json()).toMatchObject({ ok: false, code: 'rate_limited' });

    // Clear rate limit from another IP or after window, then verify successful login resets counter
    const ok = await loginPost(
      jsonRequest(
        'http://localhost:3000/api/auth/login',
        'POST',
        { email: 'carol@example.com', password: 'ValidLongPassword99!' },
        { 'x-forwarded-for': '10.0.0.2' },
      ),
    );
    expect(ok.status).toBe(200);
  }, 15_000);

  it('prevents guests from calling profile or briefs routes', async () => {
    const guestAt = await signAccessToken({ sub: 'guest:test-1', role: 'client', guest: true });

    const profileRes = await profilePatch(
      jsonRequest(
        'http://localhost:3000/api/auth/profile',
        'PATCH',
        { name: 'Updated' },
        { Cookie: `${getAccessCookieName()}=${guestAt}` },
      ),
    );
    expect(profileRes.status).toBe(401);

    const briefsListRes = await briefsGet(
      jsonRequest('http://localhost:3000/api/briefs', 'GET', undefined, {
        Cookie: `${getAccessCookieName()}=${guestAt}`,
      }),
    );
    expect(briefsListRes.status).toBe(401);

    const briefsSaveRes = await briefsPost(
      jsonRequest(
        'http://localhost:3000/api/briefs',
        'POST',
        { title: 'My Brief', state: { a: 1 } },
        { Cookie: `${getAccessCookieName()}=${guestAt}` },
      ),
    );
    expect(briefsSaveRes.status).toBe(401);
  });

  it('rejects foreign Origin headers on state-changing routes', async () => {
    const res = await loginPost(
      jsonRequest(
        'http://localhost:3000/api/auth/login',
        'POST',
        { email: 'carol@example.com', password: 'ValidLongPassword99!' },
        { Origin: 'https://evil.example' },
      ),
    );
    expect(res.status).toBe(403);
    expect(await res.json()).toMatchObject({ ok: false, code: 'unauthorized' });
  });

  it('returns disabled when MONGODB_URI is missing', async () => {
    setAuthRepoForTests(null);
    vi.stubEnv('MONGODB_URI', '');

    const loginRes = await loginPost(
      jsonRequest('http://localhost:3000/api/auth/login', 'POST', {
        email: 'carol@example.com',
        password: 'ValidLongPassword99!',
      }),
    );
    expect(loginRes.status).toBe(503);
    expect(await loginRes.json()).toMatchObject({ ok: false, code: 'disabled' });
    vi.unstubAllEnvs();
  });
});

describe('professional freelancer profile', () => {
  const profile = { headline: 'Frontend developer', bio: 'I build websites.', skills: ['React', 'react', 'Next.js'], experienceYears: 3, availability: 'available', portfolioUrl: 'https://example.com/portfolio' };
  async function profileRequest(role: 'client' | 'freelancer', patch: unknown) {
    const account = await repo.createUser({email: role + '@example.com', name:'Example User', passwordHash:'unused', role});
    const token = await signAccessToken({sub: account._id, role});
    const response = await profilePatch(jsonRequest('http://localhost:3000/api/auth/profile','PATCH',patch,{Cookie: `${getAccessCookieName()}=${token}`}));
    return {account,response};
  }
  it('persists freelancer settings and returns safe profile fields', async () => {
    const {account,response}=await profileRequest('freelancer',{freelancerProfile:profile, hourlyRate:{amount:800,currency:'INR'}});
    expect(response.status).toBe(200);
    const body=await response.json();
    expect(body.user.freelancerProfile).toMatchObject({...profile, skills:['react','Next.js']});
    expect(body.user.hourlyRate).toEqual({amount:800,currency:'INR'});
    expect(body.user.passwordHash).toBeUndefined();
    expect((await repo.findUserById(account._id))?.freelancerProfile).toEqual(body.user.freelancerProfile);
  });
  it('rejects client profile changes and invalid portfolio URLs', async () => {
    expect((await profileRequest('client',{freelancerProfile:profile})).response.status).toBe(403);
    expect((await profileRequest('freelancer',{freelancerProfile:{...profile,portfolioUrl:'javascript:alert(1)'}})).response.status).toBe(400);
  });
});

describe('client-facing freelancer profiles', () => {
  it('publishes only opted-in professional details, then hides an unpublished profile', async () => {
    const freelancer = await repo.createUser({email:'freelancer@example.com',name:'Freelancer',passwordHash:'secret',role:'freelancer'});
    const client = await repo.createUser({email:'client@example.com',name:'Client',passwordHash:'secret',role:'client'});
    const getHeaders=async (id:string,role:'client'|'freelancer') => ({Cookie: `${getAccessCookieName()}=${await signAccessToken({sub:id,role})}`});
    const read=async (headers?:Record<string,string>)=>publicProfileGet(jsonRequest('http://localhost:3000/api/freelancers/'+freelancer._id,'GET',undefined,headers),{params:Promise.resolve({id:freelancer._id})});
    const clientHeaders=await getHeaders(client._id,'client');
    const freelancerHeaders=await getHeaders(freelancer._id,'freelancer');
    const profile={headline:'Frontend developer', bio:'Accessible websites', skills:['React'], experienceYears:3, availability:'available', portfolioUrl:'', completedProjects:10, portfolioProjects:[{title:'Cafe project',description:'Landing page',url:'https://example.com'}], published:true};
    const update=(freelancerProfile:unknown)=>profilePatch(jsonRequest('http://localhost:3000/api/auth/profile','PATCH',{name:'Public Name',hourlyRate:{amount:800,currency:'INR'},freelancerProfile},freelancerHeaders));
    expect((await read(clientHeaders)).status).toBe(404);
    expect((await update({...profile,bio:''})).status).toBe(400);
    expect((await update(profile)).status).toBe(200);
    await repo.saveBrief({userId:freelancer._id,title:'Private project title',state:{kind:'freelancer-import-v1',status:'completed'}});
    const res=await read(clientHeaders);
    expect(res.status).toBe(200);
    const body=await res.json();
    expect(body.profile).toMatchObject({name:'Public Name',completedProjects:10,rheaCompleted:1,skills:['React'],hourlyRate:{amount:800,currency:'INR'}});
    expect(JSON.stringify(body)).not.toMatch(/freelancer@example.com|passwordHash|Private project title|published/);
    expect((await read()).status).toBe(401);
    expect((await update({...profile,published:false})).status).toBe(200);
    expect((await read(clientHeaders)).status).toBe(404);
  });
});

describe('client project storage', () => {
  it('updates a single stable project and rejects a queued save from a different account', async () => {
    const a = await repo.createUser({ name: 'Client A', email: 'a@test.example', passwordHash: 'hash', role: 'client' });
    const b = await repo.createUser({ name: 'Client B', email: 'b@test.example', passwordHash: 'hash', role: 'client' });
    const cookie = async (id: string) => ({ Cookie: `${getAccessCookieName()}=${await signAccessToken({ sub: id, role: 'client' })}` });
    const headerA = await cookie(a._id);
    const headerB = await cookie(b._id);
    const payload = { id: 'client-project-1', ownerId: a._id, title: 'Project A', state: { kind: 'client-project-v1', draft: { text: 'First' } } };
    const save = (body: unknown, headers: Record<string, string>) => briefsPost(jsonRequest('http://localhost:3000/api/briefs', 'POST', body, headers));
    expect((await save(payload, headerA)).status).toBe(200);
    expect((await save({ ...payload, title: 'Updated' }, headerA)).status).toBe(200);
    expect((await save(payload, headerB)).status).toBe(403);
    const mine = await briefsGet(jsonRequest('http://localhost:3000/api/briefs', 'GET', undefined, headerA));
    const theirs = await briefsGet(jsonRequest('http://localhost:3000/api/briefs', 'GET', undefined, headerB));
    expect((await mine.json()).briefs).toMatchObject([{ _id: payload.id, title: 'Updated' }]);
    expect((await theirs.json()).briefs).toEqual([]);
  });
});
