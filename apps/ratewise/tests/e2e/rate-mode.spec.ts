import { test, expect, type Page } from '@playwright/test';
import { RATEWISE_E2E_BASE_PATH } from './fixtures/test';
import { buildFxRelease, expectActiveRelease, routeFxRelease } from './fixtures/fxRelease';

// 固定牌告：即時掛牌在步驟之間更新、或建置快照尚未被即時資料取代時讀數，都會讓模式比較失準。
const { releaseId, responses } = buildFxRelease({
  JPY: { cash: { buy: '0.196', sell: '0.2088' }, spot: { buy: '0.2033', sell: '0.2073' } },
});

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem('ratewise:pwa-install-guide-dismissed:v1', 'true');
  });
});

const chooseMode = async (page: Page, label: string) => {
  await page.goto(`${RATEWISE_E2E_BASE_PATH}settings/`);
  const option = page.getByRole('button', { name: new RegExp(label) }).first();
  // SSG 頁面 hydration 前的點擊會被丟棄：重試直到按鈕確實成為選取狀態，才離開設定頁。
  await expect(async () => {
    await option.click();
    await expect(option).toHaveAttribute('aria-pressed', 'true', { timeout: 1000 });
  }).toPass();
  await page.goto(RATEWISE_E2E_BASE_PATH);
  await page.waitForFunction(() =>
    document.documentElement.hasAttribute('data-ratewise-app-ready'),
  );
  await expectActiveRelease(page, releaseId);
};
const outputAmount = async (page: Page) => {
  const output = page.getByTestId('amount-output');
  await expect(output).not.toHaveText(/^\s*$/);
  return Number((await output.textContent())?.replace(/[^\d.]/g, ''));
};

test('設定頁匯率模式實際改變換算結果並揭露非成交基準', async ({ page, context }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await routeFxRelease(context, responses, errors);

  await chooseMode(page, '實際成交');
  await expect(page.getByTestId('rate-basis')).toHaveCount(0);
  // 預設 1,000 TWD 買日圓現鈔：1000 ÷ 臺銀現金賣出 0.2088 ≈ 4,789。
  const auto = 4789;
  await expect.poll(() => outputAmount(page)).toBe(auto);

  await chooseMode(page, '參考價');
  await expect(page.getByTestId('rate-basis')).toHaveText('參考中間價（非交易報價）');
  // 預設 TWD → 外幣：auto 用業者賣出價，中間價較低，可換得較多外幣。
  await expect.poll(() => outputAmount(page)).toBeGreaterThan(auto);

  await chooseMode(page, '買外幣價');
  await expect(page.getByTestId('rate-basis')).toHaveCount(0);
  await expect.poll(() => outputAmount(page)).toBe(auto);
  expect(errors).toEqual([]);
});
