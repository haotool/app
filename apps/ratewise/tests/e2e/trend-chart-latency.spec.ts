/**
 * 趨勢圖載入延遲 E2E 測試
 *
 * 目的：量測並驗證趨勢圖載入時間的 baseline 與改善
 *
 * 測試情境：
 *   1. 冷啟動載入時間（首次訪問）
 *   2. 趨勢圖可見時間（從頁面載入到圖表渲染）
 *   3. 網路請求數量與時間分布
 *
 * 效能門檻（目標）：
 *   - 趨勢圖可見時間：≤ 2500ms（local）、≤ 4000ms（production 4G）
 *
 * @created 2026-05-05
 */

import { test, expect } from '@playwright/test';
import { FX_BASE_URLS } from '@app/shared/fx/release';

const [FX_V3_CANONICAL_BASE_URL] = FX_BASE_URLS;

const BASE_URL = process.env['PLAYWRIGHT_BASE_URL'] || 'http://localhost:4173';
const BASE_PATH =
  process.env['E2E_BASE_PATH'] || process.env['VITE_RATEWISE_BASE_PATH'] || '/ratewise';
const BASE = `${BASE_URL}${BASE_PATH}/`.replace(/\/+$/, '/');
const isPerformanceGate = process.env['RUN_RATEWISE_PERFORMANCE_TESTS'] === 'true';

// 效能門檻
const TREND_CHART_VISIBLE_TIMEOUT_MS = 20_000; // 當前預期：10s defer + 2s idle + 3s fetch
const TREND_CHART_TARGET_MS = 2_500; // 目標：2.5 秒內可見

/** v3 內容定址快照物件（含 canonical 與 raw 備援）。 */
const isV3ObjectUrl = (url: string) => url.includes('/v3/objects/');
/** 以雜湊檔名去重，避免 canonical 失敗改走 raw 時重複計數。 */
const objectHash = (url: string) => url.split('/').pop()?.split('?')[0] ?? url;

/** 每個趨勢窗口最多讀取的歷史快照數（fetchFxHistory 取最近 30 日）。 */
const MAX_HISTORY_OBJECTS = 30;

test.describe('趨勢圖載入延遲測試', () => {
  test.use({ serviceWorkers: 'block' });
  test.setTimeout(120_000);

  test('量測趨勢圖首次可見時間（baseline）', async ({ page }) => {
    // 使用 Playwright 原生網路監控
    const historyRequests: { url: string; startTime: number; endTime: number }[] = [];
    let firstHistoryRequestTime = 0;
    let lastHistoryResponseTime = 0;
    const navStartTime = Date.now();

    page.on('request', (request) => {
      const url = request.url();
      if (isV3ObjectUrl(url)) {
        const now = Date.now() - navStartTime;
        if (!firstHistoryRequestTime) firstHistoryRequestTime = now;

        historyRequests.push({
          url: url.slice(-30),
          startTime: now,
          endTime: 0,
        });
      }
    });

    page.on('response', (response) => {
      const url = response.url();
      if (isV3ObjectUrl(url)) {
        const now = Date.now() - navStartTime;
        lastHistoryResponseTime = now;
        const req = historyRequests.find((r) => r.url === url.slice(-30) && r.endTime === 0);
        if (req) req.endTime = now;
      }
    });

    console.log(`\n[Trend E2E] 開始載入 → ${BASE}`);

    await page.goto(BASE, { waitUntil: 'domcontentloaded' });

    // 等待趨勢圖容器出現
    const trendChartLocator = page.getByTestId('trend-chart');

    // 等待趨勢圖內容渲染（有實際的 canvas 元素）
    let chartVisibleTime = 0;
    try {
      await page.waitForFunction(
        () => {
          const chart = document.querySelector('[data-testid="trend-chart"]');
          if (!chart) return false;
          const hasCanvas = chart.querySelector('canvas') !== null;
          const hasChartContent = chart.querySelector('[class*="tv-lightweight-charts"]') !== null;
          return hasCanvas || hasChartContent;
        },
        undefined,
        { timeout: TREND_CHART_VISIBLE_TIMEOUT_MS },
      );
      chartVisibleTime = Date.now() - navStartTime;
    } catch {
      chartVisibleTime = Date.now() - navStartTime;
      console.log('[Trend E2E] 趨勢圖渲染超時');
    }

    const totalTime = Date.now() - navStartTime;

    // 計算關鍵指標
    const fetchDuration = lastHistoryResponseTime - firstHistoryRequestTime;

    console.log('\n=== 趨勢圖載入效能 Baseline ===');
    console.log(`總載入時間：${totalTime}ms`);
    console.log(`趨勢圖可見時間：${chartVisibleTime}ms`);
    console.log(`首次 v3 物件請求開始時間：${firstHistoryRequestTime}ms`);
    console.log(`v3 物件 fetch 總耗時：${fetchDuration}ms`);
    console.log(`v3 物件請求數：${historyRequests.length}`);

    if (historyRequests.length > 0) {
      console.log('\n請求時間分布（前10筆）：');
      historyRequests.slice(0, 10).forEach((req, i) => {
        const duration = req.endTime ? req.endTime - req.startTime : 'pending';
        console.log(`  ${i + 1}. ${req.url}: 開始@${req.startTime}ms, 耗時=${duration}ms`);
      });
    }

    // 斷言：記錄當前 baseline
    console.log(`\n目標門檻：${TREND_CHART_TARGET_MS}ms`);
    console.log(`當前狀態：${chartVisibleTime > TREND_CHART_TARGET_MS ? '❌ 超標' : '✅ 達標'}`);

    // 基本斷言：確保趨勢圖最終有渲染
    await expect(trendChartLocator).toBeVisible();

    // 效能斷言
    expect(chartVisibleTime, '趨勢圖可見時間應在合理範圍內').toBeLessThan(
      TREND_CHART_VISIBLE_TIMEOUT_MS,
    );
  });

  test('v3 物件請求數不超過最新快照加 30 日歷史', async ({ page }) => {
    const objectHashes = new Set<string>();
    page.on('request', (request) => {
      if (isV3ObjectUrl(request.url())) objectHashes.add(objectHash(request.url()));
    });

    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(
      () => document.querySelector('[data-testid="trend-chart"] canvas') !== null,
      undefined,
      { timeout: TREND_CHART_VISIBLE_TIMEOUT_MS },
    );
    // 預留時間讓延遲請求落地，確認沒有額外輪詢。
    await page.waitForTimeout(3_000);

    // 最新快照數以正式 manifest 為準：每個來源 1 個快照（manifest 位於 releases/，不計入）。
    const current = (await (
      await page.request.get(new URL('current.json', FX_V3_CANONICAL_BASE_URL).href)
    ).json()) as { manifest: { path: string } };
    const manifest = (await (
      await page.request.get(new URL(current.manifest.path, FX_V3_CANONICAL_BASE_URL).href)
    ).json()) as { providers: unknown[] };
    const latestObjects = manifest.providers.length;

    console.log(`\n[Trend E2E] v3 物件數：${objectHashes.size}（最新 ${latestObjects}）`);
    expect(objectHashes.size, '應至少讀取一筆歷史快照').toBeGreaterThan(latestObjects);
    expect(objectHashes.size, '單一趨勢窗口不應超過 30 日歷史').toBeLessThanOrEqual(
      latestObjects + MAX_HISTORY_OBJECTS,
    );
  });
});

test.describe('趨勢圖優化後驗證', () => {
  test.use({ serviceWorkers: 'block' });
  test.setTimeout(60_000);

  test.skip(
    !isPerformanceGate,
    'Set RUN_RATEWISE_PERFORMANCE_TESTS=true to run trend latency budget',
  );

  test('優化後：趨勢圖應在 2.5 秒內可見', async ({ page }) => {
    const navStart = Date.now();
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });

    // 等待趨勢圖渲染
    const trendChart = page.getByTestId('trend-chart');
    await expect(trendChart).toBeVisible({ timeout: TREND_CHART_TARGET_MS });

    // 等待實際圖表內容
    await page.waitForFunction(
      () => {
        const chart = document.querySelector('[data-testid="trend-chart"]');
        return chart?.querySelector('canvas') !== null;
      },
      undefined,
      { timeout: TREND_CHART_TARGET_MS },
    );

    const chartVisibleTime = Date.now() - navStart;

    console.log(`\n[優化驗證] 趨勢圖可見時間：${chartVisibleTime}ms`);
    expect(chartVisibleTime, '趨勢圖應在目標時間內可見').toBeLessThan(TREND_CHART_TARGET_MS);
  });
});
