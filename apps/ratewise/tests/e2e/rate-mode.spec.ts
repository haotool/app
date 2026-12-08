import { test, expect, type Page } from '@playwright/test';
import { RATEWISE_E2E_BASE_PATH } from './fixtures/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem('ratewise:pwa-install-guide-dismissed:v1', 'true');
  });
});

const chooseMode = async (page: Page, label: string) => {
  await page.goto(`${RATEWISE_E2E_BASE_PATH}settings/`);
  await page
    .getByRole('button', { name: new RegExp(label) })
    .first()
    .click();
  await page.goto(RATEWISE_E2E_BASE_PATH);
  await page.waitForFunction(() =>
    document.documentElement.hasAttribute('data-ratewise-app-ready'),
  );
};
const outputAmount = async (page: Page) => {
  const output = page.getByTestId('amount-output');
  await expect(output).not.toHaveText(/^\s*$/);
  return Number((await output.textContent())?.replace(/[^\d.]/g, ''));
};

test('設定頁匯率模式實際改變換算結果並揭露非成交基準', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await chooseMode(page, '自動方向');
  await expect(page.getByTestId('rate-basis')).toHaveCount(0);
  const auto = await outputAmount(page);

  await chooseMode(page, '參考價');
  await expect(page.getByTestId('rate-basis')).toHaveText('參考中間價（非交易報價）');
  // 預設 TWD → 外幣：auto 用業者賣出價，中間價較低，可換得較多外幣。
  await expect.poll(() => outputAmount(page)).toBeGreaterThan(auto);

  await chooseMode(page, '賣出價');
  await expect(page.getByTestId('rate-basis')).toHaveText('以賣出牌告計算（賣外幣時非實際成交價）');
  await expect.poll(() => outputAmount(page)).toBe(auto);
  expect(errors).toEqual([]);
});
