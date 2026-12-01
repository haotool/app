import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { dismissPwaInstallGuide } from './fixtures/test';

test.beforeEach(async ({ page }) => {
  await dismissPwaInstallGuide(page);
});

test('previews, cancels and restores the applied custom theme', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ratewise-language', 'zh-TW'));
  await page.goto('/ratewise/settings/');
  const root = page.locator('html');
  const toggle = page.getByRole('button', { name: /自訂主題色/ });
  const form = page.getByRole('form', { name: '自訂主題色' });

  await toggle.click();
  await form.getByRole('button', { name: '靛藍' }).click();
  await form.getByRole('button', { name: '純黑' }).click();
  await expect(form.locator('[data-custom-theme]')).toHaveCSS('background-color', 'rgb(0, 0, 0)');
  await expect(root).not.toHaveAttribute('data-custom-theme');
  await form.getByRole('button', { name: '取消' }).click();
  await expect(toggle).toBeFocused();
  await expect(form).toHaveCount(0);

  await toggle.click();
  await expect(form.getByRole('textbox', { name: '主色 HEX 色碼' })).toHaveValue('#3182F6');
  await form.getByRole('textbox', { name: '主色 HEX 色碼' }).fill('F5F5F0');
  await form.getByRole('button', { name: '純黑' }).click();
  const audit = await new AxeBuilder({ page })
    .include('#custom-theme-editor')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(audit.violations).toEqual([]);
  await form.getByRole('button', { name: '套用主題' }).click();
  await expect(root).toHaveAttribute('data-custom-theme', '');
  await expect(root).toHaveAttribute('data-style', 'nitro');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(0, 0, 0)');

  await page.reload();
  await expect(root).toHaveAttribute('data-custom-theme', '');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(0, 0, 0)');
  await toggle.click();
  await expect(form.getByRole('textbox', { name: '主色 HEX 色碼' })).toHaveValue('#F5F5F0');
  await expect(form.getByText('TWD 1,234')).toHaveCSS('color', 'rgb(245, 245, 240)');

  await page.getByRole('button', { name: /Zen/ }).click();
  await expect(root).not.toHaveAttribute('data-custom-theme');
  await expect(root).toHaveAttribute('data-style', 'zen');
});

test('keeps the active desktop navigation readable on a custom accent tint', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'Only desktop uses the side navigation');
  await page.addInitScript(() => {
    localStorage.setItem('ratewise-language', 'zh-TW');
    localStorage.setItem(
      'ratewise-theme',
      JSON.stringify({
        style: 'custom',
        customPrimary: '#3182F6',
        customBackgroundTone: '#FFFFFF',
      }),
    );
  });
  await page.goto('/ratewise/settings/');
  const activeLink = page.locator('aside [aria-current="page"]');
  await expect(activeLink).toBeVisible();
  const colors = await activeLink.evaluate((link) => {
    const style = getComputedStyle(link);
    return {
      expectedBackground: `rgb(${style.getPropertyValue('--rw-theme-tint').trim().split(' ').join(', ')})`,
      expectedText: `rgb(${style.getPropertyValue('--rw-theme-operator').trim().split(' ').join(', ')})`,
    };
  });
  await expect(activeLink).toHaveCSS('background-color', colors.expectedBackground);
  await expect(activeLink).toHaveCSS('color', colors.expectedText);
});
