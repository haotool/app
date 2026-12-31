import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { buildFxRelease, expectActiveRelease, routeFxRelease } from './fixtures/fxRelease';
import { RATEWISE_E2E_BASE_PATH } from './fixtures/test';

test.use({ serviceWorkers: 'allow' });
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem('ratewise:pwa-install-guide-dismissed:v1', 'true');
  });
});

// 正常報價和來源檢查失敗是兩種產品狀態，不應由測試當下的台銀連線決定。
function layoutRelease(checkStatus: 'ok' | 'failed') {
  return buildFxRelease(
    {
      JPY: { cash: { buy: '0.196', sell: '0.2088' }, spot: { buy: '0.2033', sell: '0.2073' } },
    },
    new Date().toISOString(),
    { checkStatus, withHistory: true },
  );
}

test('原版換算卡片與切換器，v3 詳情收合且正常報價不占首屏', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  const { releaseId, responses } = layoutRelease('ok');
  await routeFxRelease(page.context(), responses, errors);
  await page.goto(RATEWISE_E2E_BASE_PATH);
  await page.waitForFunction(() =>
    document.documentElement.hasAttribute('data-ratewise-app-ready'),
  );
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await expectActiveRelease(page, releaseId);
  const cash = page.getByRole('button', { name: '切換到現金匯率', exact: true });
  const spot = page.getByRole('button', { name: '切換到即期匯率', exact: true });
  const card = page.getByRole('button', { name: '刷卡估算', exact: true });
  await expect(cash).toBeVisible();
  await expect(spot).toBeVisible();
  await expect(card).toBeVisible();
  await expect(
    page.getByRole('group', { name: '匯率類型', exact: true }).getByRole('button'),
  ).toHaveCount(3);
  await expect(page.getByTestId('fx-quote-details')).not.toHaveAttribute('open');
  await expect(page.getByLabel('換匯地點')).not.toBeVisible();
  await expect(page.getByLabel('換匯方式')).toHaveCount(0);
  await expect(page.getByTestId('amount-output')).toHaveText(/^4,?789$/);
  await expect(page.locator('[role="status"][aria-label="報價來源狀態"]')).toHaveCount(0);
  await spot.click();
  await expect(spot).toHaveAttribute('aria-pressed', 'true');
  await cash.click();
  await expect(cash).toHaveAttribute('aria-pressed', 'true');
  const positions = await page.evaluate(() => {
    const rect = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
    return {
      input: rect('[data-testid="amount-input"]').top,
      result: rect('[data-testid="amount-output"]').top,
      details: rect('[data-testid="fx-quote-details"]').top,
    };
  });
  expect(positions.input).toBeLessThan(positions.result);
  expect(positions.result).toBeLessThan(positions.details);
  await page.getByTestId('fx-quote-details').locator('summary').click();
  await expect(
    page.getByTestId('fx-quote-details').getByText('更新', { exact: true }),
  ).toBeVisible();
  await page.getByTestId('fx-quote-details').locator('summary').click();
  await expect(page.getByText('背景更新初始化失敗', { exact: true })).toHaveCount(0);
  await page.mouse.move(0, 0);
  await page.evaluate(() => {
    document.querySelectorAll('[data-scroll-container]').forEach((element) => {
      element.scrollTop = 0;
    });
    window.scrollTo(0, 0);
  });
  await expect(page.getByTestId('trend-chart').locator('canvas').first()).toBeVisible();
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
  mkdirSync('../../screenshots', { recursive: true });
  await page.screenshot({
    path: `../../screenshots/restored-${testInfo.project.name}.png`,
    animations: 'disabled',
  });
  expect(errors).toEqual([]);
});

test('來源最近檢查失敗時，保留已驗證報價並顯示警示', async ({ page, context }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  const { releaseId, responses } = layoutRelease('failed');
  await routeFxRelease(context, responses, errors);
  await page.goto(RATEWISE_E2E_BASE_PATH);
  await expectActiveRelease(page, releaseId);
  const notice = page.getByRole('status', { name: '報價來源狀態' });
  await expect(notice).toBeVisible();
  await expect(notice).toContainText('來源最近檢查未成功，顯示上次已驗證快照');
  await expect(page.getByTestId('amount-output')).toHaveText(/^4,?789$/);
  expect(errors).toEqual([]);
});

test('計算機正反向輸入、交換與加入歷史', async ({ page }) => {
  await page.goto(RATEWISE_E2E_BASE_PATH);
  const source = page.getByTestId('amount-input');
  const result = page.getByTestId('amount-output');
  for (const [field, value] of [
    [source, '7'],
    [result, '5'],
  ] as const) {
    await field.click();
    const calculator = page.getByRole('dialog', { name: '計算機' });
    await expect(calculator).toBeVisible();
    await calculator.getByRole('button', { name: '清除全部', exact: true }).click();
    await calculator.getByRole('button', { name: `數字 ${value}`, exact: true }).click();
    await calculator.getByRole('button', { name: '計算結果', exact: true }).click();
    await expect(calculator).not.toBeVisible();
    await expect(field).toHaveText(new RegExp(`^${value}(?:\\.00)?$`));
  }
  const from = page.getByRole('combobox', { name: '選擇來源貨幣', exact: true });
  const to = page.getByRole('combobox', { name: '選擇目標貨幣', exact: true });
  const previousFrom = await from.inputValue();
  const previousTo = await to.inputValue();
  await page.getByTestId('swap-button').getByRole('button').click();
  await expect(from).toHaveValue(previousTo);
  await expect(to).toHaveValue(previousFrom);
  await page.getByRole('button', { name: '加入歷史記錄', exact: true }).click();
  await expect
    .poll(() =>
      page.evaluate(() => {
        const saved = JSON.parse(localStorage.getItem('ratewise-converter') ?? '{}');
        return saved.state?.history?.[0];
      }),
    )
    .toMatchObject({ from: previousTo, to: previousFrom });
});

test('多幣別保留逐列匯率切換，進階條件預設收合', async ({ page }) => {
  await page.goto(`${RATEWISE_E2E_BASE_PATH}multi/`);
  await expect(page.getByRole('region', { name: '貨幣列表' })).toBeVisible();
  const toggle = page.getByRole('button', { name: /切換到/ }).first();
  await expect(toggle).toBeVisible();
  const before = await toggle.textContent();
  await toggle.click();
  await expect(toggle).not.toHaveText(before!);
  await expect(page.getByLabel('換匯地點')).not.toBeVisible();
  await expect(page.getByLabel('換匯方式')).toHaveCount(0);
});

test('短螢幕依高度逐步收合快捷金額與交換按鈕', async ({ page }) => {
  await page.goto(RATEWISE_E2E_BASE_PATH);
  await expect(page.getByTestId('amount-input')).toBeVisible();
  const from = page.getByTestId('quick-amounts-from');
  const to = page.getByTestId('quick-amounts-to');
  const swap = page.getByTestId('swap-button');
  for (const height of [761, 700, 650, 600, 844]) {
    await page.setViewportSize({ width: 390, height });
    await expect(from).toBeVisible({ visible: height > 700 });
    await expect(to).toBeVisible({ visible: height > 650 });
    await expect(swap).toBeVisible({ visible: height > 600 });
    await expect(page.getByTestId('amount-output')).toBeVisible();
  }
});
