import { expect, test } from '@playwright/test';

test('both language pages respond', async ({ page }) => {
  for (const [path, lang] of [['/', 'es'], ['/en/', 'en']] as const) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
  }
});
