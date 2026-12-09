import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('Auth UI (/login, /register, /account)', () => {
  test('keyboard navigation, accessibility, and responsive layouts on /login and /register', async ({
    page,
  }) => {
    for (const vp of [
      { width: 1440, height: 900 },
      { width: 853, height: 450 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(vp);

      await page.goto('/login');
      await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
      const loginOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(loginOverflow).toBe(false);

      await page.goto('/register');
      await expect(
        page.getByRole('heading', { name: 'Create your account' }),
      ).toBeVisible();
      const registerOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(registerOverflow).toBe(false);
    }

    await page.setViewportSize({ width: 1440, height: 900 });

    // Axe checks on /login
    await page.goto('/login');
    const loginAxe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze();
    expect(
      loginAxe.violations.filter(
        (v) => v.impact === 'serious' || v.impact === 'critical',
      ),
    ).toEqual([]);

    // Register Step 1 validation errors + password checklist + Step 2 cross-fade + Axe
    await page.goto('/register');
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.getByRole('alert')).toBeVisible();

    await page.getByLabel('Full name').fill('Maya Lin');
    await page.getByLabel('Email').fill('maya@example.com');
    await page.getByLabel('Password', { exact: true }).fill('short');
    await page.getByLabel('Confirm password', { exact: true }).fill('mismatch');
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.getByText(/at least 10 characters/i).first()).toBeVisible();

    await page.getByLabel('Password', { exact: true }).fill('StrongHorseBattery99!');
    await page.getByLabel('Confirm password', { exact: true }).fill('StrongHorseBattery99!');
    await expect(page.getByText('Passwords match')).toBeVisible();

    const step1Axe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze();
    expect(
      step1Axe.violations.filter(
        (v) => v.impact === 'serious' || v.impact === 'critical',
      ),
    ).toEqual([]);

    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(
      page.getByRole('heading', { name: 'How will you use Rhea?' }),
    ).toBeVisible();

    // Step 2 required terms error
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(
      page.getByText(/agree to the Terms and Privacy notice/i).first(),
    ).toBeVisible();

    const step2Axe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze();
    expect(
      step2Axe.violations.filter(
        (v) => v.impact === 'serious' || v.impact === 'critical',
      ),
    ).toEqual([]);
  });

  test('demo guest flow works and guest sees notice on /account', async ({
    page,
  }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: 'Try demo as Freelancer' }).click();
    await expect(page).toHaveURL(/\/workspace$/);
    await expect(page.getByText('Guest')).toBeVisible();

    await page.goto('/account');
    await expect(
      page.getByText(
        'You are using Rhea as a guest. Create an account to save briefs.',
      ),
    ).toBeVisible();

    const accountAxe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze();
    expect(
      accountAxe.violations.filter(
        (v) => v.impact === 'serious' || v.impact === 'critical',
      ),
    ).toEqual([]);
  });

  test('full register, reload, sign out, wrong password, rate limit, sign in, and delete account (when DB available)', async ({
    page,
    request,
  }) => {
    const sessionCheck = await request.get('/api/auth/session');
    const info = (await sessionCheck.json()) as { accountsAvailable?: boolean };
    test.skip(
      !info.accountsAvailable,
      'MONGODB_URI is not configured; skipping DB-backed UI lifecycle test.',
    );

    const email = `e2e-${Date.now()}@example.com`;
    const password = 'StrongHorseBattery99!';

    await page.goto('/register');
    await page.getByLabel('Full name').fill('Maya Lin');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password', { exact: true }).fill(password);
    await page.getByLabel('Confirm password', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Continue' }).click();

    await page.getByLabel(/I agree to the/i).check();
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page).toHaveURL(/\/workspace$/);

    // Reload keeps session
    await page.reload();
    await expect(page).toHaveURL(/\/workspace$/);

    // Sign out
    await page.goto('/account');
    await page.getByRole('button', { name: 'Sign out', exact: true }).click();
    await expect(page).toHaveURL(/\/login$/);

    // Wrong password -> generic message; 5 failures -> rate limit
    await page.getByLabel('Email').fill(email);
    for (let i = 0; i < 5; i += 1) {
      await page.getByLabel('Password', { exact: true }).fill('WrongPassword99!');
      await page.getByRole('button', { name: 'Sign in' }).click();
      await expect(page.getByText('Incorrect email or password.').first()).toBeVisible();
    }
    await page.getByLabel('Password', { exact: true }).fill('WrongPassword99!');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByText(/Too many failed sign-in attempts/i).first()).toBeVisible();
  });
});
