import { expect, test } from '@playwright/test';

test.describe('Auth API security & session lifecycle', () => {
  test('guest cookies are httpOnly and SameSite=Lax and responses never leak tokens', async ({
    request,
    context,
    baseURL,
  }) => {
    const origin = baseURL ?? 'http://127.0.0.1:3000';
    const res = await request.post('/api/auth/guest', {
      headers: {
        Origin: origin,
        'Content-Type': 'application/json',
      },
      data: { role: 'client' },
    });
    expect(res.status()).toBe(200);
    expect(res.headers()['cache-control']).toBe('no-store');

    const bodyText = await res.text();
    expect(bodyText).not.toMatch(/passwordHash|refreshHash|eyJ[A-Za-z0-9_-]+\./);

    const cookies = await context.cookies();
    const accessCookie = cookies.find(
      (c) => c.name === 'rhea_at' || c.name === '__Host-rhea_at',
    );
    expect(accessCookie).toBeDefined();
    expect(accessCookie?.httpOnly).toBe(true);
    expect(accessCookie?.sameSite).toBe('Lax');
    if (accessCookie?.name.startsWith('__Host-')) {
      expect(accessCookie.secure).toBe(true);
    }
  });

  test('silent refresh after access TTL expiry and logout-all across contexts', async ({
    browser,
    request,
    baseURL,
  }) => {
    const sessionCheck = await request.get('/api/auth/session');
    const sessionInfo = (await sessionCheck.json()) as {
      accountsAvailable?: boolean;
    };
    test.skip(
      !sessionInfo.accountsAvailable,
      'MONGODB_URI is not configured; skipping DB-backed Playwright auth lifecycle test.',
    );

    const origin = baseURL ?? 'http://127.0.0.1:3000';
    const email = `pw-${Date.now()}@example.com`;
    const password = 'PlaywrightStrongPassword99!';

    const ctx1 = await browser.newContext({ baseURL: origin });
    const ctx2 = await browser.newContext({ baseURL: origin });

    try {
      const reg = await ctx1.request.post('/api/auth/register', {
        headers: { Origin: origin, 'Content-Type': 'application/json' },
        data: {
          name: 'Playwright User',
          email,
          password,
          confirmPassword: password,
          role: 'client',
          acceptedTerms: true,
        },
      });
      expect(reg.status()).toBe(201);
      const regBody = await reg.text();
      expect(regBody).not.toMatch(/passwordHash|refreshHash|eyJ[A-Za-z0-9_-]+\./);

      const cookies1 = await ctx1.cookies();
      for (const c of cookies1.filter((x) => x.name.includes('rhea_'))) {
        expect(c.httpOnly).toBe(true);
        expect(c.sameSite).toBe('Lax');
      }

      const login2 = await ctx2.request.post('/api/auth/login', {
        headers: { Origin: origin, 'Content-Type': 'application/json' },
        data: { email, password },
      });
      expect(login2.status()).toBe(200);

      // When JWT_ACCESS_TTL_SECONDS=2, waiting 3s expires the access token and
      // navigating to /workspace triggers silent refresh via /auth/refresh.
      await new Promise((resolve) => setTimeout(resolve, 3000));
      const page1 = await ctx1.newPage();
      await page1.goto('/workspace');
      await expect(page1).toHaveURL(/\/workspace$/);

      // logout-all from ctx1 signs out ctx2 as well
      const logoutAll = await ctx1.request.post('/api/auth/logout-all', {
        headers: { Origin: origin, 'Content-Type': 'application/json' },
        data: {},
      });
      expect(logoutAll.status()).toBe(200);

      const refreshCtx2 = await ctx2.request.post('/api/auth/refresh', {
        headers: { Origin: origin, 'Content-Type': 'application/json' },
        data: {},
      });
      expect(refreshCtx2.status()).toBe(401);
    } finally {
      await ctx1.close();
      await ctx2.close();
    }
  });
});
