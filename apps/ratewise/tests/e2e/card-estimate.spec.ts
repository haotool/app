import { expect, test } from '@playwright/test';
import { dismissPwaInstallGuide, RATEWISE_E2E_BASE_PATH } from './fixtures/test';

test('switches to a TWD card estimate and applies the selected fee', async ({ page }) => {
  const errors: string[] = [];
  await dismissPwaInstallGuide(page);
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => localStorage.setItem('ratewise-language', 'zh-TW'));
  const timestamp = new Date().toISOString();
  await page.route('**/public/rates/latest.json', (route) =>
    route.fulfill({
      json: {
        timestamp,
        updateTime: timestamp,
        sourcePublishedAt: timestamp,
        source: 'Taiwan Bank',
        rates: { USD: 30 },
        details: {
          USD: { name: '美元', spot: { buy: 29, sell: 30 }, cash: { buy: 28, sell: 33 } },
        },
      },
    }),
  );
  await page.goto(`${RATEWISE_E2E_BASE_PATH}?from=USD&to=TWD&amount=100`);
  await expect(page.locator('html')).toHaveAttribute('data-ratewise-app-ready', 'true');
  const card = page.getByRole('button', { name: '刷卡估算', exact: true });
  await card.click();
  await expect(card).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('依臺灣銀行即期賣出價估算')).toBeVisible();
  await expect(page.getByTestId('amount-output')).toHaveText('3,045.00');

  const fee = page.getByRole('slider', { name: '海外交易手續費' });
  await fee.focus();
  await fee.press('End');
  await expect(fee).toHaveValue('3');
  await expect(page.getByTestId('amount-output')).toHaveText('3,090.00');
  await expect(page.getByRole('button', { name: '加入歷史記錄' })).toHaveCount(0);
  await card.click();
  await expect(card).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByRole('slider')).toHaveCount(0);
  expect(errors).toEqual([]);
});
