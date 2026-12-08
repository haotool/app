import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { dismissPwaInstallGuide, RATEWISE_E2E_BASE_PATH } from './fixtures/test';

const snapshot = JSON.parse(
  readFileSync(
    new URL('../../src/config/generated/fx-build-snapshot.json', import.meta.url),
    'utf-8',
  ),
) as {
  sourceQuotes: {
    providerId: string;
    subjectCurrency: string;
    deliveryMethod: string;
    providerBuyPrice: string | null;
    providerSellPrice: string | null;
  }[];
};

test('switches to a TWD card estimate and applies the selected fee', async ({ page }) => {
  const errors: string[] = [];
  await dismissPwaInstallGuide(page);
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => localStorage.setItem('ratewise-language', 'zh-TW'));
  // 封鎖 v3 release，改以已提交的 v3 建置快照為牌告，確保數值可重現。
  await page.route(/\/(ratewise\/api\/v3|public\/rates\/v3)\//, (route) => route.abort());
  const spot = snapshot.sourceQuotes.find(
    (row) =>
      row.providerId === 'bot' && row.subjectCurrency === 'USD' && row.deliveryMethod === 'account',
  );
  const mid = (Number(spot?.providerBuyPrice) + Number(spot?.providerSellPrice)) / 2;
  const expected = (feePercent: number) =>
    (Math.ceil(100 * mid * (1 + feePercent / 100) * 100 - 1e-9) / 100).toLocaleString('en-US', {
      minimumFractionDigits: 2,
    });
  await page.goto(`${RATEWISE_E2E_BASE_PATH}?from=USD&to=TWD&amount=100`);
  await expect(page.locator('html')).toHaveAttribute('data-ratewise-app-ready', 'true');
  const card = page.getByRole('button', { name: '刷卡估算', exact: true });
  await card.click();
  await expect(card).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText(/臺銀即期中價/)).toBeVisible();
  await expect(page.getByTestId('amount-output')).toHaveText(expected(1.5));

  const fee = page.getByRole('slider', { name: '手續費', exact: true });
  await fee.focus();
  await fee.press('End');
  await expect(fee).toHaveValue('3');
  await expect(page.getByTestId('amount-output')).toHaveText(expected(3));
  await expect(page.getByRole('button', { name: '加入歷史記錄' })).toHaveCount(0);
  await card.click();
  await expect(card).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByRole('slider')).toHaveCount(0);
  expect(errors).toEqual([]);
});
