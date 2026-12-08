import { expect, test } from '@playwright/test';
import { enterDecide } from './helpers';

for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
  test(`Round 3 concept is dismissible without changing the decision at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await enterDecide(page);
    const question = page.locator('.decide-question-panel h2');
    const originalQuestion = await question.textContent();
    const trigger = page.getByRole('button', { name: /Decision Puzzle Board/ });
    const stage = page.locator('[data-stage-open]');
    const stageState = await stage.getAttribute('data-stage-open');
    await trigger.click();
    const dialog = page.getByRole('dialog', { name: 'Decision Puzzle Board' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText('Round 3', { exact: true })).toBeVisible();
    await expect(dialog.getByText(/Concept preview only/)).toBeVisible();
    expect(await dialog.evaluate((element) => element.scrollWidth <= element.clientWidth + 1)).toBe(true);
    await page.keyboard.press('Escape');
    await expect(dialog).not.toBeVisible();
    await expect(trigger).toBeFocused();
    await expect(question).toHaveText(originalQuestion!);
    await expect(stage).toHaveAttribute('data-stage-open', stageState!);
    await trigger.click();
    await dialog.getByRole('button', { name: /Continue deciding/ }).click();
    await expect(dialog).not.toBeVisible();
  });
}
