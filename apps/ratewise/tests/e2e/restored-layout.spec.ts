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
function layoutRelease(
  checkStatus: 'ok' | 'failed',
  now = new Date().toISOString(),
  lastSuccessfulAt?: string,
) {
  return buildFxRelease(
    {
      JPY: { cash: { buy: '0.196', sell: '0.2088' }, spot: { buy: '0.2033', sell: '0.2073' } },
    },
    now,
    { checkStatus, withHistory: true, lastSuccessfulAt },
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
    const rect = (selector: string) => {
      const element = document.querySelector(selector);
      if (!element) throw new Error(`找不到 ${selector}`);
      return element.getBoundingClientRect();
    };
    return {
      wide: window.matchMedia('(min-width: 1100px)').matches,
      inputRight: rect('[data-testid="amount-input"]').right,
      detailsLeft: rect('[data-testid="fx-quote-details"]').left,
      input: rect('[data-testid="amount-input"]').top,
      tabs: rect('.fx-rate-tabs').top,
      chart: rect('[data-testid="trend-chart"]').top,
      chartBottom: rect('[data-testid="trend-chart"]').bottom,
      swap: rect('[data-testid="swap-button"]').top,
      result: rect('[data-testid="amount-output"]').top,
      details: rect('[data-testid="fx-quote-details"]').top,
    };
  });
  expect(positions.input).toBeLessThan(positions.tabs);
  expect(positions.tabs).toBeLessThan(positions.chart);
  expect(positions.chartBottom).toBeLessThanOrEqual(positions.swap);
  expect(positions.swap).toBeLessThan(positions.result);
  if (positions.wide) {
    expect(positions.detailsLeft).toBeGreaterThan(positions.inputRight);
    expect(positions.details).toBeLessThan(positions.result);
  } else {
    expect(positions.result).toBeLessThan(positions.details);
  }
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

for (const [scenario, now, published] of [
  ['跨年休假', '2027-01-01T02:30:00+08:00', '2026-12-31T13:46:00.000Z'],
  ['週末超過 36 小時', '2027-01-03T15:00:00+08:00', '2026-12-31T13:46:00.000Z'],
  ['平日剛發布', '2027-01-04T10:15:00+08:00', '2027-01-04T02:10:00.000Z'],
] as const) {
  test(`台銀檢查失敗但${scenario}的有效牌告保留時間，現金、即期與刷卡不誤報`, async ({
    page,
    context,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    await page.clock.setFixedTime(new Date(now));
    const { releaseId, responses } = layoutRelease(
      'failed',
      new Date(now).toISOString(),
      published,
    );
    await routeFxRelease(context, responses, errors);
    await page.goto(RATEWISE_E2E_BASE_PATH);
    await expectActiveRelease(page, releaseId);
    const notice = page.getByRole('status', { name: '報價來源狀態' });
    await expect(page.getByTestId('amount-output')).toHaveText(/^4,?789$/);
    await expect(page.getByTestId('ratewise-data-source')).toContainText(
      published.startsWith('2026') ? '21:46' : '10:10',
    );
    await expect(notice).toHaveCount(0);
    for (const name of ['切換到即期匯率', '刷卡估算']) {
      await page.getByRole('button', { name, exact: true }).click();
      await expect(notice).toHaveCount(0);
    }
    expect(errors).toEqual([]);
  });
}

test('來源最近檢查失敗時，保留已驗證報價並顯示警示', async ({ page, context }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  const now = '2027-01-04T10:15:00+08:00';
  await page.clock.setFixedTime(new Date(now));
  const { releaseId, responses } = layoutRelease(
    'failed',
    new Date(now).toISOString(),
    '2027-01-04T01:45:00.000Z',
  );
  await routeFxRelease(context, responses, errors);
  await page.goto(RATEWISE_E2E_BASE_PATH);
  await expectActiveRelease(page, releaseId);
  const notice = page.getByRole('status', { name: '報價來源狀態' });
  await expect(notice).toBeVisible();
  await expect(notice).toContainText('暫時無法更新，沿用上次驗證的牌告，僅供參考。');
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
    await calculator.getByRole('button', { name: 'AC 清除全部', exact: true }).click();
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
  const box = await toggle.boundingBox();
  if (!box) throw new Error('找不到匯率切換按鈕的位置');
  expect(box.width).toBeGreaterThanOrEqual(44);
  expect(box.height).toBeGreaterThanOrEqual(44);
  const amountBottom = await toggle.evaluate(
    (button) =>
      button.closest('.fx-multi-row')?.querySelector('.fx-multi-amount')?.getBoundingClientRect()
        .bottom,
  );
  expect(amountBottom).toBeLessThanOrEqual(box.y);
  const before = await toggle.textContent();
  await toggle.click();
  await expect(toggle).not.toHaveText(before!);
  await expect(page.getByLabel('換匯地點')).not.toBeVisible();
  await expect(page.getByLabel('換匯方式')).toHaveCount(0);
});

test('短螢幕依高度逐步收合快捷金額，仍能交換幣別', async ({ page }) => {
  await page.goto(RATEWISE_E2E_BASE_PATH);
  await expect(page.getByTestId('amount-input')).toBeVisible();
  const from = page.getByTestId('quick-amounts-from');
  const to = page.getByTestId('quick-amounts-to');
  const swap = page.getByTestId('swap-button');
  for (const height of [761, 700, 650, 600, 844]) {
    await page.setViewportSize({ width: 390, height });
    await expect(from).toBeVisible({ visible: height > 700 });
    await expect(to).toBeVisible({ visible: height > 650 });
    await expect(swap).toBeVisible();
    if (height === 600) {
      const action = swap.getByRole('button');
      await expect(action).toBeInViewport({ ratio: 1 });
      await action.click();
      await expect(page.getByRole('combobox', { name: '選擇來源貨幣' })).toHaveValue('JPY');
      await expect(page.getByRole('combobox', { name: '選擇目標貨幣' })).toHaveValue('TWD');
    }
    await expect(page.getByTestId('amount-output')).toBeVisible();
  }
});

test('首頁快照回退到未知路徑時，直接顯示可返回的 404，不混用首頁內容', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  const home = await page.request.get(RATEWISE_E2E_BASE_PATH);
  expect(home.ok()).toBe(true);
  const html = await home.text();
  expect(html).toContain('id="homepage-seo-heading"');
  const missing = 'haorate-unknown-page/';
  await page.route('**/' + missing, (route) =>
    route.fulfill({ contentType: 'text/html', body: html }),
  );
  await page.goto(RATEWISE_E2E_BASE_PATH + missing);
  await expect(page.locator('h1')).toHaveText('404');
  await expect(page.locator('#homepage-seo-heading')).toHaveCount(0);
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute('content', /noindex/);
  await page.locator('main a').first().click();
  await expect(page.getByTestId('amount-input')).toBeVisible();
  expect(errors).toEqual([]);
});

test('元旦顯示前一晚已驗證的臺銀牌告時間，三種換算都不告警', async ({ page, context }) => {
  const now = '2027-01-01T00:25:00+08:00';
  await page.clock.setFixedTime(new Date(now));
  const errors: string[] = [];
  const { releaseId, responses } = layoutRelease('failed', '2026-12-31T13:51:00.000Z');
  await routeFxRelease(context, responses, errors);
  await page.goto(RATEWISE_E2E_BASE_PATH);
  await expectActiveRelease(page, releaseId);
  const warning = page.getByRole('status', { name: '報價來源狀態' });
  await expect(page.getByTestId('ratewise-data-source')).toContainText('2026/12/31 21:46');
  await expect(warning).toHaveCount(0);
  await page.getByRole('button', { name: '刷卡估算', exact: true }).click();
  await expect(page.getByText(/臺銀即期中價/)).toBeVisible();
  await expect(warning).toHaveCount(0);
  await page.goto(RATEWISE_E2E_BASE_PATH + 'multi/');
  await expectActiveRelease(page, releaseId);
  await expect(page.getByTestId('multi-currency-list')).toBeVisible();
  await expect(warning).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('搜尋幣別時保留基準並暫停收藏排序，清除後恢復', async ({ page }) => {
  await page.goto(RATEWISE_E2E_BASE_PATH + 'multi/');
  const search = page.getByRole('searchbox', { name: '搜尋幣別或代碼' });
  await search.fill('ｊｐｙ');
  const list = page.getByTestId('multi-currency-list');
  await expect(list.locator('.fx-base-currency')).toHaveCount(2);
  await expect(list.locator('[data-base=true]')).toContainText('TWD');
  await expect(list.locator('[data-base=false]')).toContainText('JPY');
  await list.locator('.fx-base-currency').filter({ hasText: 'JPY' }).click();
  await expect(search).toHaveValue('');
  await expect(list.locator('[data-base=true]')).toContainText('JPY');
  await expect(list.locator('[data-base=false]').filter({ hasText: 'TWD' }).first()).toBeVisible();
  await list.locator('.fx-base-currency').filter({ hasText: 'TWD' }).click();
  await search.fill('unknown');
  await expect(page.getByText('找不到符合的幣別')).toBeVisible();
  await search.press('Escape');
  await expect(list.locator('.fx-base-currency')).toHaveCount(18);
  await page.getByRole('button', { name: '已收藏', exact: true }).click();
  await expect(list.locator('.fx-base-currency').filter({ hasText: 'AUD' })).toHaveCount(0);
  await page.goto(RATEWISE_E2E_BASE_PATH + 'favorites/');
  await search.fill('日圓');
  await expect(page.getByTestId('drag-zone-JPY')).not.toHaveAttribute('role', 'button');
  await expect(page.getByTestId('currency-row-KRW')).toHaveCount(0);
  await page.getByRole('button', { name: '清除搜尋' }).click();
  await expect(search).toBeFocused();
  await expect(page.getByTestId('drag-zone-JPY')).toHaveAttribute('role', 'button');
  await page.getByRole('button', { name: '前往換算 TWD', exact: true }).click();
  await expect(page.getByRole('combobox', { name: '選擇目標貨幣' })).toHaveValue('TWD');
  await expect(page.getByRole('combobox', { name: '選擇來源貨幣' })).not.toHaveValue('TWD');
});

test('換算金額可複製為純數字，切換金額清除舊回饋', async ({ page, context }) => {
  const errors: string[] = [];
  const { releaseId, responses } = layoutRelease('ok');
  await routeFxRelease(context, responses, errors);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: (text: string) => {
          sessionStorage.setItem('test-copied-amount', text);
          return Promise.resolve();
        },
      },
    });
  });
  await page.goto(RATEWISE_E2E_BASE_PATH);
  await expectActiveRelease(page, releaseId);
  const copy = page.getByRole('button', { name: '複製換算金額' });
  await expect(page.getByTestId('amount-output')).toHaveText(/^4,?789$/);
  await copy.click();
  await expect(copy).toHaveText('已複製');
  expect(await page.evaluate(() => sessionStorage.getItem('test-copied-amount'))).toBe('4789');
  await page.getByRole('button', { name: '切換到即期匯率', exact: true }).click();
  await expect(page.getByTestId('amount-output')).not.toHaveText(/^4,?789$/);
  await expect(copy).toHaveText('複製');
  expect(errors).toEqual([]);
});

test('小螢幕與橫向計算機可見全部按鍵，鍵盤可取消、輸入與返回原欄位', async ({ page }) => {
  await page.goto(RATEWISE_E2E_BASE_PATH);
  await expect(page.locator('html')).toHaveAttribute('data-ratewise-app-ready', 'true');
  const amount = page.getByTestId('amount-input');
  const sheet = page.getByRole('dialog', { name: '計算機' });
  for (const [width, height] of [
    [320, 568],
    [568, 320],
    [1280, 800],
  ] as const) {
    await page.setViewportSize({ width, height });
    await amount.press('Enter');
    await expect(sheet).toBeVisible();
    await expect.poll(() => sheet.evaluate((el) => el.contains(document.activeElement))).toBe(true);
    const keys = sheet.getByRole('button');
    await expect(keys).toHaveCount(21);
    await expect
      .poll(() =>
        keys.evaluateAll((nodes) =>
          nodes.every((node) => {
            const rect = node.getBoundingClientRect();
            return (
              rect.top >= 0 &&
              rect.bottom <= innerHeight &&
              rect.left >= 0 &&
              rect.right <= innerWidth &&
              rect.height >= 44
            );
          }),
        ),
      )
      .toBe(true);
    await page.keyboard.press('Escape');
    await expect(sheet).toBeHidden();
    await expect(amount).toBeFocused();
  }
  await amount.press('Space');
  await expect(sheet).toBeVisible();
  await page.keyboard.press('Delete');
  await page.keyboard.type('1234.00');
  await expect(sheet.getByRole('status', { name: '當前表達式' })).toHaveText('1,234.00');
  await page.keyboard.press('Enter');
  await expect(amount).toBeFocused();
  await expect(amount).toHaveText('1,234.00');
});

test('歷史按 Enter 帶回原始金額與方向，清除前可以取消', async ({ page }) => {
  await page.goto(RATEWISE_E2E_BASE_PATH);
  await expect(page.locator('html')).toHaveAttribute('data-ratewise-app-ready', 'true');
  for (const direction of ['from', 'to'] as const) {
    const target = direction === 'to';
    const field = page.getByTestId(target ? 'amount-output' : 'amount-input');
    await field.click();
    await expect(page.getByRole('dialog', { name: '計算機' })).toBeVisible();
    await page.keyboard.press('Delete');
    await page.keyboard.type(target ? '30617' : '5108');
    await page.keyboard.press('Enter');
    await expect(field).toHaveText(target ? '30,617' : '5,108.00');
    const original = await field.innerText();
    await page.locator('.fx-history-button').click();
    await expect(page.getByText('已加入歷史記錄')).toBeVisible();
    await page.goto(RATEWISE_E2E_BASE_PATH + 'favorites/');
    await page.getByRole('button', { name: '轉換歷史', exact: true }).click();
    const reconvert = page.getByRole('button', { name: /重新轉換 TWD 到 JPY/ }).first();
    await page.getByRole('button', { name: /複製$/ }).first().dblclick();
    await expect(reconvert).toBeVisible();
    await reconvert.press('Enter');
    await expect(field).toHaveText(original);
    await expect(page).toHaveURL(new RegExp(RATEWISE_E2E_BASE_PATH + '$'));
  }
  await page.goto(RATEWISE_E2E_BASE_PATH + 'favorites/');
  await page.getByRole('button', { name: '轉換歷史', exact: true }).click();
  const clear = page.getByRole('button', { name: '清除全部', exact: true });
  await clear.click();
  const confirm = page.getByRole('dialog', { name: '清除全部歷史記錄' });
  await expect(confirm.getByRole('button', { name: '取消' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(clear).toBeFocused();
  await expect(page.getByRole('button', { name: /重新轉換 TWD 到 JPY/ })).toHaveCount(2);
  await clear.click();
  await confirm.getByRole('button', { name: '清除全部' }).click();
  await expect(confirm).toBeHidden();
  await expect(page.getByRole('button', { name: /重新轉換 TWD 到 JPY/ })).toHaveCount(0);
  await expect(page.getByRole('button', { name: '前往換算' })).toBeFocused();
});

test('計算機的 Enter 與空白鍵各輸入一次，算式錯誤可更正', async ({ page }) => {
  await page.goto(RATEWISE_E2E_BASE_PATH);
  await expect(page.locator('html')).toHaveAttribute('data-ratewise-app-ready', 'true');
  await page.getByTestId('amount-input').click();
  const sheet = page.getByRole('dialog', { name: '計算機' });
  await sheet.getByRole('button', { name: 'AC 清除全部' }).click();
  const expression = sheet.getByRole('status', { name: '當前表達式' });
  await sheet.getByRole('button', { name: '數字 6' }).press('Enter');
  await sheet.getByRole('button', { name: '數字 1' }).press('Space');
  await expect(expression).toHaveText('61');
  await page.keyboard.type('/0');
  await page.keyboard.press('Enter');
  await expect(sheet.getByRole('alert')).toHaveText('不能除以零');
  await page.keyboard.press('Backspace');
  await page.keyboard.type('2');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('amount-input')).toHaveText('30.50');
});

test('選幣能依常用順序、別名、全形代碼搜尋，Esc 先清除再取消，另一側可交換', async ({ page }) => {
  await page.goto(RATEWISE_E2E_BASE_PATH);
  await expect(page.locator('html')).toHaveAttribute('data-ratewise-app-ready', 'true');
  const target = page.getByRole('combobox', { name: '選擇目標貨幣' });
  const source = page.getByRole('combobox', { name: '選擇來源貨幣' });
  const picker = page.getByRole('dialog', { name: '選擇目標貨幣' });
  const search = picker.getByRole('searchbox');
  await target.click();
  await expect(picker.locator('[data-currency]')).toHaveCount(18);
  await expect(picker.locator('[data-currency]').first()).toContainText('TWD');
  await search.fill('不存在');
  await expect(picker.getByRole('status')).toHaveText('找不到符合的幣別');
  await search.press('Escape');
  await expect(search).toHaveValue('');
  await search.press('Escape');
  await expect(target).toBeFocused();
  await expect(target).toHaveValue('JPY');
  await target.press('Enter');
  await search.fill('美金');
  await search.press('Enter');
  await expect(target).toHaveValue('USD');
  await target.press('j');
  await expect(search).toHaveValue('j');
  await search.fill('ｋｒｗ');
  await search.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(target).toHaveValue('KRW');
  await target.click();
  await picker.getByRole('button', { name: /TWD.*交換/ }).click();
  await expect(source).toHaveValue('KRW');
  await expect(target).toHaveValue('TWD');
  await expect(target).toBeFocused();
});

test('桌機幣種清單可搜尋並切換，只有星號會改變收藏', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(RATEWISE_E2E_BASE_PATH);
  await expect(page.locator('html')).toHaveAttribute('data-ratewise-app-ready', 'true');
  await page.getByRole('searchbox').fill('EUR');
  const board = page.getByTestId('currency-list');
  const add = board.getByRole('button', { name: '加入常用貨幣 EUR' });
  await board.getByRole('button', { name: /EUR.*歐元/ }).click();
  await expect(page.getByRole('combobox', { name: '選擇目標貨幣' })).toHaveValue('EUR');
  await expect(add).toHaveAttribute('aria-pressed', 'false');
  await add.click();
  await expect(board.getByRole('button', { name: '移除常用貨幣 EUR' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.getByRole('combobox', { name: '選擇目標貨幣' })).toHaveValue('EUR');
});

test('刷卡估算可改用台幣並保留使用者輸入的那一側，手續費可微調與重設', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: (text: string) => {
          sessionStorage.setItem('copied-estimate', text);
          return Promise.resolve();
        },
      },
    });
  });
  // 手續費重設前後比較同一份牌告，不能在試算過程混用建置快照和網路更新。
  const errors: string[] = [];
  const { releaseId, responses } = layoutRelease('ok');
  await routeFxRelease(page.context(), responses, errors);
  await page.goto(RATEWISE_E2E_BASE_PATH + '?from=USD&to=JPY&amount=12000&amountMode=target');
  await expectActiveRelease(page, releaseId);
  await expect(page.locator('html')).toHaveAttribute('data-ratewise-app-ready', 'true');
  await page.getByRole('button', { name: '刷卡估算', exact: true }).click();
  await expect(page.getByTestId('amount-output')).toHaveText('12,000');
  await expect(page.getByRole('slider')).toHaveCount(0);
  await page.getByRole('button', { name: /TWD → JPY/ }).click();
  await expect(page.getByRole('combobox', { name: '選擇來源貨幣' })).toHaveValue('TWD');
  const fee = page.getByRole('slider', { name: '手續費' });
  await expect(fee).toHaveValue('1.5');
  const input = page.getByTestId('amount-input');
  await expect(input).toHaveText(/[0-9]/);
  await expect(input).toHaveAccessibleName(/預估台幣帳單/);
  await expect(input).toHaveAttribute('data-result', 'true');
  const initial = await input.innerText();
  await page.getByRole('button', { name: '複製估算金額 TWD' }).click();
  await expect
    .poll(() => page.evaluate(() => sessionStorage.getItem('copied-estimate')))
    .toBe(initial.replaceAll(',', ''));
  await page.getByRole('button', { name: '調高手續費' }).click();
  await expect(fee).toHaveValue('1.6');
  await expect(input).not.toHaveText(initial);
  await expect(page.getByTestId('amount-output')).toHaveText('12,000');
  await page.getByRole('button', { name: /重設為 1.5%/ }).click();
  await expect(input).toHaveText(initial);
  await input.click();
  await expect(page.getByRole('dialog', { name: '計算機' })).toBeVisible();
  await page.keyboard.press('Delete');
  await page.keyboard.type('5000');
  await page.keyboard.press('Enter');
  await expect(input).toHaveAccessibleName(/台幣預算/);
  await expect(input).toHaveText('5,000.00');
  await expect(page.getByTestId('amount-output')).toHaveAttribute('data-result', 'true');
  await page.getByRole('button', { name: '複製估算金額 JPY' }).click();
  const output = await page.getByTestId('amount-output').innerText();
  await expect
    .poll(() => page.evaluate(() => sessionStorage.getItem('copied-estimate')))
    .toBe(output.replaceAll(',', ''));
  await fee.press('Home');
  await expect(page.getByRole('button', { name: '調低手續費' })).toBeDisabled();
  await expect(page.getByRole('button', { name: '加入歷史記錄' })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('小螢幕拒絕剪貼簿時顯示可見失敗回饋', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: () => Promise.reject(new DOMException('Denied', 'NotAllowedError')),
      },
    });
  });
  await page.goto(RATEWISE_E2E_BASE_PATH);
  await expect(page.locator('html')).toHaveAttribute('data-ratewise-app-ready', 'true');
  await page.getByRole('button', { name: '刷卡估算', exact: true }).click();
  await page.getByRole('button', { name: '複製估算金額 JPY' }).click();
  await expect(page.getByTestId('toast')).toHaveText('複製失敗');
  await expect(page.getByTestId('toast')).toBeInViewport({ ratio: 1 });
});
