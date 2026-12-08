import { expect, test, type Page } from '@playwright/test';
import { compressToEncodedURIComponent } from 'lz-string';

async function enterDemo(page: Page) {
  const response = await page.request.post('/api/auth/login', {
    data: {
      email: 'client@bakery.co',
      password: 'rhea-demo-user',
      name: 'Maya (Client)',
      role: 'client',
    },
  });
  expect(response.ok()).toBeTruthy();
  expect((await response.json()).user.role).toBe('client');
  await page.goto('/workspace');
  await expect(page.getByLabel('Client project request')).toBeVisible();
}

async function enterDecision(page: Page, request = 'Build a website.') {
  await enterDemo(page);
  await page.getByLabel('Client project request').fill(request);
  await page.getByRole('button', { name: 'Review my request' }).click();
  await page.getByRole('button', { name: /Ask me the right questions/ }).click();
  await expect(page.getByRole('button', { name: /Jump to question 1,/ })).toBeVisible();
}

async function openTopic(page: Page, blockName: RegExp, topicName: RegExp, skipIntro = true) {
  const stage = page.getByRole('region', { name: 'Option stage' });
  await expect(stage).toBeVisible();
  await stage.getByRole('tab', { name: 'Site so far' }).click();
  await stage.getByRole('tabpanel', { name: 'Site so far' }).getByRole('button', { name: blockName }).click();
  await expect(stage.getByRole('heading', { name: topicName })).toBeVisible();
  await stage.getByRole('tab', { name: 'Preview', exact: true }).click();
  const skip = stage.getByRole('button', { name: 'Skip intro' });
  if (skipIntro && await skip.isVisible()) await skip.click();
}

async function chooseOption(page: Page, optionName: RegExp) {
  await page.getByRole('button', { name: optionName }).click();
  await page.getByRole('button', { name: 'Choose this' }).click();
}

test('golden path confirms navigation and contact form summaries', async ({ page }) => {
  await enterDecision(page);
  await openTopic(page, /Header and menu/, /Preview: Navigation menu/);
  await chooseOption(page, /Simple navigation/);
  await openTopic(page, /Contact form/, /Preview: Contact form/);
  await chooseOption(page, /Basic contact form/);
  await page.getByRole('button', { name: 'View brief' }).click();
  await expect(page.locator('#brief-menu')).toHaveValue('A simple menu with 5 links.');
  await expect(page.locator('#brief-contact_form')).toHaveValue('A basic contact form with 3 fields.');
  await expect(page.getByText('Some estimates are drafts.')).toBeVisible();
});

test('compares two navigation options and shows money only after a freelancer rate is entered', async ({ page }) => {
  await enterDecision(page);
  await openTopic(page, /Header and menu/, /Preview: Navigation menu/);
  await page.getByRole('button', { name: 'Compare options' }).click();
  const stage = page.getByRole('region', { name: 'Option stage' });
  await expect(stage).toHaveAttribute('data-stage-mode', 'comparing');
  await expect(page.getByRole('region', { name: 'Option A comparison' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Option B comparison' })).toBeVisible();
  await expect(page.getByText(/Option B takes about/)).toBeVisible();
  await expect(page.getByText(/Estimate:/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Freelancer rate (demo)' }).click();
  await page.getByLabel('Currency').selectOption('USD');
  await page.getByLabel('Hourly rate').fill('50');
  await page.getByRole('button', { name: 'Save rate' }).click();
  await expect(page.getByText(/Estimate:/).first()).toBeVisible();
  await expect(page.getByText(/Not a quote/).first()).toBeVisible();
});

test('the keyboard can open a topic, preview, pin and choose without mouse interaction', async ({ page }) => {
  await enterDemo(page);
  const request = page.getByLabel('Client project request');
  await request.fill('Build a website.');
  const review = page.getByRole('button', { name: 'Review my request' });
  await review.focus();
  await page.keyboard.press('Enter');
  const ask = page.getByRole('button', { name: /Ask me the right questions/ });
  await ask.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('region', { name: 'Option stage' })).toBeVisible();
  const stage = page.getByRole('region', { name: 'Option stage' });
  const siteTab = stage.getByRole('tab', { name: 'Site so far' });
  await siteTab.focus();
  await page.keyboard.press('Enter');
  const menu = stage.getByRole('tabpanel', { name: 'Site so far' }).getByRole('button', { name: /Header and menu/ });
  await menu.focus();
  await page.keyboard.press('Enter');
  await expect(stage.getByRole('heading', { name: 'Preview: Navigation menu' })).toBeVisible();
  const previewTab = stage.getByRole('tab', { name: 'Preview', exact: true });
  await previewTab.focus();
  await page.keyboard.press('Enter');
  const skip = page.getByRole('button', { name: 'Skip intro' });
  if (await skip.isVisible()) {
    await skip.focus();
    await page.keyboard.press('Enter');
  }
  const option = page.getByRole('button', { name: /Simple navigation/ });
  await option.focus();
  await page.keyboard.press('Enter');
  const choose = page.getByRole('button', { name: 'Choose this' });
  await choose.focus();
  await page.keyboard.press('Enter');
  const viewBrief = page.getByRole('button', { name: 'View brief' });
  await viewBrief.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#brief-menu')).toHaveValue('A simple menu with 5 links.');
});

test('390px bottom sheet fits the viewport without horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await enterDecision(page);
  const stage = page.locator('[data-stage-open]');
  await expect(stage).toHaveAttribute('data-stage-open', 'false');
  await page.getByRole('button', { name: 'Reopen preview stage' }).click();
  await expect(stage).toHaveAttribute('data-stage-open', 'true');
  // The sheet is translated inside a clipped workspace; its full DOM height
  // includes the off-screen portion. Measure the actually visible intersection.
  await expect.poll(() => stage.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    const workspace = element.closest('.decide-workspace')!.getBoundingClientRect();
    const visibleHeight = Math.min(rect.bottom, workspace.bottom, innerHeight) -
      Math.max(rect.top, workspace.top, 0);
    return visibleHeight >= workspace.height * 0.32 && visibleHeight <= workspace.height * 0.38 &&
      visibleHeight <= innerHeight * 0.86 &&
      rect.left >= -1 && rect.right <= innerWidth + 1;
  })).toBe(true);
  await expect(stage.getByRole('button', { name: /Expand preview sheet/ })).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('reduced motion skips the animated zoom but leaves the explainer available', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await enterDecision(page);
  await openTopic(page, /Header and menu/, /Preview: Navigation menu/, false);
  await expect(page.locator('[data-camera-phase]')).toHaveAttribute('data-camera-phase', 'live');
  await expect(page.getByText(/set of links that helps visitors/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Skip intro' })).toHaveCount(0);
});

test('status words remain available when colour is disabled', async ({ page }) => {
  await enterDecision(page);
  const stage = page.getByRole('region', { name: 'Option stage' });
  await stage.getByRole('tab', { name: 'Site so far' }).click();
  await page.addStyleTag({ content: '.decide-stage-panel { filter: grayscale(1) !important; }' });
  const panel = stage.getByRole('tabpanel', { name: 'Site so far' });
  await expect(panel.getByRole('button', { name: /Header and menu/ })).toContainText('To be confirmed');
  await expect(panel.getByRole('button', { name: /Contact form/ })).toContainText('To be confirmed');
});

test('resizing during the zoom preserves the stage and its explainer', async ({ page }) => {
  await enterDecision(page);
  await openClosedNavigation(page);
  const stage = page.getByRole('region', { name: 'Option stage' });
  await page.getByRole('button', { name: /Navigation with a dropdown/ }).click();
  await expect(stage).toHaveAttribute('data-stage-open', 'true');
  await expect(stage.getByRole('heading', { name: 'Option B: Navigation with a dropdown' })).toBeVisible();
  await expect(stage.locator('[data-camera-phase]')).toHaveAttribute('data-camera-phase', 'zooming');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.setViewportSize({ width: 1280, height: 900 });
  await expect(stage).toHaveAttribute('data-stage-open', 'true');
  await expect(stage.getByText(/set of links that helps visitors/)).toBeVisible();
  await expect(stage.getByRole('button', { name: 'Choose this' })).toBeVisible();
});

test('opens a legacy v1 share link', async ({ page }) => {
  const legacy = { v: 1, projectType: 'website', text: 'Build a website.', answers: [], briefEdits: {}, changeRequests: [] };
  const encoded = compressToEncodedURIComponent(JSON.stringify(legacy));
  await page.goto(`/b#d=${encoded}`);
  await expect(page.getByRole('heading', { name: 'Read-only project record' })).toBeVisible();
  await expect(page.getByText('To be confirmed').first()).toBeVisible();
});

async function openClosedNavigation(page: Page) {
  const stage = page.locator('[data-stage-open]');
  await expect(stage).toHaveAttribute('data-stage-open', 'true');
  await stage.getByRole('button', { name: 'Close preview stage' }).click();
  await expect(stage).toHaveAttribute('data-stage-open', 'false');
  await page.getByRole('button', { name: /Jump to question \d+, Navigation menu\./ }).click();
  await expect(stage).toHaveAttribute('data-stage-open', 'false');
  await expect(stage.locator('#option-stage-heading')).toHaveText('Preview: Navigation menu');
}

test('opens the stage under 200ms before the intro zoom finishes', async ({ page }) => {
  await enterDecision(page);
  await openClosedNavigation(page);
  const stage = page.locator('[data-stage-open]');
  const option = page.getByRole('button', { name: /Navigation with a dropdown/ });
  // Start inside the browser on the actual click, not before Playwright's
  // actionability checks, scrolling, and pointer setup.
  await option.evaluate((button) => {
    button.addEventListener('click', () => {
      const started = performance.now();
      const measure = () => {
        const panel = document.querySelector<HTMLElement>('[data-stage-open]');
        if (!panel) return;
        const rect = panel.getBoundingClientRect();
        const workspace = panel.closest('.decide-workspace')!.getBoundingClientRect();
        const visibleWidth = Math.min(rect.right, workspace.right, innerWidth) -
          Math.max(rect.left, workspace.left, 0);
        if (panel.dataset.stageOpen === 'true' && visibleWidth > 1 &&
          Number(getComputedStyle(panel).opacity) > 0.01) {
          panel.dataset.testOpenMs = String(performance.now() - started);
        } else if (performance.now() - started < 2000) {
          requestAnimationFrame(measure);
        }
      };
      requestAnimationFrame(measure);
    }, { capture: true, once: true });
  });
  await option.click();
  await expect(stage).toHaveAttribute('data-test-open-ms', /^\d/);
  expect(Number(await stage.getAttribute('data-test-open-ms'))).toBeLessThan(200);
  await expect(stage.getByRole('heading', { name: 'Option B: Navigation with a dropdown' })).toBeVisible();
  await expect(stage.getByRole('button', { name: 'Skip intro' })).toBeVisible();
});

test('mobile navigation and dropdown examples stay interactive inside the stage', async ({ page }) => {
  await enterDecision(page);
  await openTopic(page, /Header and menu/, /Preview: Navigation menu/);
  await page.getByRole('button', { name: 'Compare options' }).click();
  const dropdownExample = page.getByRole('region', { name: 'Option B comparison' });
  await dropdownExample.getByRole('button', { name: 'Mobile' }).click();
  await dropdownExample.getByRole('button', { name: 'Open navigation links' }).click();
  const services = dropdownExample.getByRole('button', { name: /Services/ });
  await services.click();
  await expect(services).toHaveAttribute('aria-expanded', 'true');
  await expect(dropdownExample.getByRole('link', { name: 'Example subpage 1' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(services).toHaveAttribute('aria-expanded', 'false');
  await expect(dropdownExample.getByRole('link', { name: 'Example subpage 1' })).toHaveCount(0);
  await expect(dropdownExample.getByRole('button', { name: 'Close navigation links' })).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(dropdownExample.getByRole('button', { name: 'Open navigation links' })).toHaveAttribute('aria-expanded', 'false');
  await expect(page.getByRole('region', { name: 'Option stage' })).toBeVisible();
});
