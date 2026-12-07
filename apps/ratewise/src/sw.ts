/** Service Worker：離線導覽與快取策略。 */

/// <reference lib="webworker" />

import { cacheNames, clientsClaim } from 'workbox-core';
import { getCacheKeyForURL, matchPrecache, precacheAndRoute } from 'workbox-precaching';
import { NavigationRoute, registerRoute, setCatchHandler } from 'workbox-routing';
import { CacheFirst, NetworkFirst, NetworkOnly, StaleWhileRevalidate } from 'workbox-strategies';
import { CacheableResponsePlugin } from 'workbox-cacheable-response';
import { ExpirationPlugin } from 'workbox-expiration';
import {
  resolveOfflineDocumentFallback,
  resolveOfflineStaticResourceFallback,
} from './utils/pwaOfflineFallback';
import { clearRatewiseCaches, clearRatewiseRuntimeCaches } from './utils/cacheOwnership';
import { FX_V3_PUBLIC } from './config/api-endpoints';

declare const self: ServiceWorkerGlobalScope & typeof globalThis;

// precache 安裝失敗自動修復：首次安裝失敗時登出以允許重試；已有 active worker 則保留。
self.addEventListener('unhandledrejection', (event: PromiseRejectionEvent) => {
  if (String(event.reason).includes('bad-precaching-response')) {
    event.preventDefault();
    if (!self.registration.active) {
      console.warn('[SW] 首次 precache 安裝失敗，自動登出以允許重新安裝');
      void self.registration.unregister();
    } else {
      console.warn('[SW] 新版 precache 安裝失敗，保留現有 active worker，瀏覽器將自動重試');
    }
  }
});

// 保存 manifest 供 VERIFY_AND_REPAIR_PRECACHE 使用。
const WB_MANIFEST = self.__WB_MANIFEST;
const HTML_CACHE_NAME = 'ratewise-html-cache';
const NAVIGATION_FETCH_TIMEOUT_MS = 8000;

// 預快取 Vite 產出的靜態資源。
precacheAndRoute(WB_MANIFEST);

/**
 * 確保 index.html / offline.html 存入 html-cache，對抗 iOS precache 驅逐。
 * offline.html 從網路備份；index.html 從 precache 複製，避免在線用戶只剩離線頁。
 */
async function ensureOfflineHtmlCached(): Promise<void> {
  try {
    const scope = self.registration.scope;
    const cache = await caches.open(HTML_CACHE_NAME);

    // 備份 offline.html（從網路取得，確保最新版）
    const existingOffline = await caches.match('offline.html');
    if (!existingOffline) {
      const offlineUrl = new URL('offline.html', scope).href;
      const response = await fetch(offlineUrl, { cache: 'no-cache' });
      if (response.ok) {
        await cache.put(offlineUrl, response.clone());
        await cache.put('offline.html', response);
      }
    }

    // 備份 index.html（從 precache 複製，避免額外網路請求）
    // 使 index.html 與 offline.html 具有同等 iOS eviction 存活率。
    const indexUrl = new URL('index.html', scope).href;
    const existingIndex = await cache.match(indexUrl);
    if (!existingIndex) {
      const precachedIndex = await matchPrecache('index.html');
      if (precachedIndex) {
        await cache.put(indexUrl, precachedIndex.clone());
        await cache.put('index.html', precachedIndex);
      }
    }
  } catch {
    // 離線時無法 fetch 為正常現象，忽略錯誤。
  }
}

// precache 完整性驗證與修復：補回 iOS cache eviction 清除的 JS/CSS chunk。
async function verifyAndRepairPrecache(refreshAll = false): Promise<void> {
  try {
    const cache = await caches.open(cacheNames.precache);
    const cachedRequests = await cache.keys();
    const cachedUrls = new Set(cachedRequests.map((r) => r.url));
    const scope = self.registration.scope;

    type ManifestEntry = string | { url: string; revision?: string | null };
    // 只重抓不可變 URL；新版 mutable HTML 不能寫到舊 SW 的 revision key。
    // SSG loader 由唯一建置檔名識別，可安全修復 eviction；mutable 缺失交由新版 SW install。
    const targets = (WB_MANIFEST as ManifestEntry[]).filter((entry) => {
      const relUrl = typeof entry === 'string' ? entry : entry.url;
      const immutable =
        (typeof entry !== 'string' && entry.revision === null) ||
        /^static-loader-data-manifest-[\w-]+\.json$/.test(relUrl);
      const isRepairable =
        immutable &&
        (refreshAll ||
          relUrl.endsWith('.js') ||
          relUrl.endsWith('.css') ||
          relUrl.startsWith('static-loader-data-manifest-'));
      if (!isRepairable) return false;
      const fullUrl = new URL(relUrl, scope).href;
      return refreshAll || !cachedUrls.has(getCacheKeyForURL(fullUrl) ?? fullUrl);
    });

    if (targets.length === 0) {
      return;
    }

    console.warn(`[SW] ${refreshAll ? '重新驗證' : '修復缺失'} ${targets.length} 個 precache 條目`);
    await Promise.allSettled(
      targets.map(async (entry) => {
        const relUrl = typeof entry === 'string' ? entry : entry.url;
        const fullUrl = new URL(relUrl, scope).href;
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 10000);
        try {
          const response = await fetch(fullUrl, {
            cache: 'no-cache',
            signal: controller.signal,
          });
          const contentType = response.headers
            .get('content-type')
            ?.split(';')[0]
            ?.trim()
            .toLowerCase();
          // SPA fallback 的 200 HTML 是邏輯 404，不能取代仍可用的不可變資產。
          if (
            response.ok &&
            contentType !== 'text/html' &&
            contentType !== 'application/xhtml+xml'
          ) {
            await cache.put(getCacheKeyForURL(fullUrl) ?? fullUrl, response);
          } else {
            console.warn(`[SW] 保留既有離線資源：${fullUrl} (HTTP ${response.status})`);
          }
        } catch (err) {
          console.warn(`[SW] 修復失敗: ${fullUrl}`, err);
        } finally {
          clearTimeout(timeout);
        }
      }),
    );
    console.warn('[SW] Precache 檢查完成');
  } catch (err) {
    console.error('[SW] verifyAndRepairPrecache 執行失敗:', err);
  }
}

// 同 origin 有多個 app，不啟用跨 cache 的舊格式掃描；precache controller 仍清除自身 obsolete entries。

async function clearNavigationHtmlCacheOnActivate(): Promise<void> {
  try {
    await caches.delete(HTML_CACHE_NAME);
  } catch {
    // 快取清理失敗不可阻斷新版 SW 啟用。
  }
}

async function clearInactiveFxHistoryCachesOnActivate(): Promise<void> {
  const unusedCaches = FX_V3_PUBLIC
    ? [
        'ratewise-history-rates-cdn',
        'ratewise-history-rates-raw',
        'ratewise-history-aggregate-cache',
      ]
    : ['ratewise-history-validated-v2'];
  try {
    await Promise.all(unusedCaches.map((name) => caches.delete(name)));
  } catch {
    // 快取清理失敗不可阻斷新版 SW 啟用。
  }
}

/** iOS Safari SW cache 約 50MB 上限；超過 40MB 時清理非關鍵快取。 */
async function checkAndCleanupCacheBudget(): Promise<void> {
  try {
    if (!navigator.storage?.estimate) return;

    const { usage, quota } = await navigator.storage.estimate();
    if (!usage || !quota) return;

    const usageMB = usage / 1024 / 1024;
    const budgetMB = 40; // iOS 安全邊界（50MB 上限前預留緩衝）

    if (usageMB <= budgetMB) {
      return;
    }

    console.warn(
      `[SW] Cache usage ${usageMB.toFixed(2)}MB exceeds ${budgetMB}MB budget, cleaning up...`,
    );

    // 清理優先順序：舊歷史資料 > 圖片 > 字型（保留 precache 與 html-cache）
    // FX_V3_PUBLIC=false 與 main 相同；開啟後 legacy aggregate 快取不再使用，一併列入清理。
    const currentCleanupOrder = FX_V3_PUBLIC
      ? [
          'ratewise-history-rates-cdn',
          'ratewise-history-rates-raw',
          'ratewise-history-aggregate-cache',
          'ratewise-history-validated-v2',
          'ratewise-image-cache',
          'ratewise-font-cache',
        ]
      : [
          'ratewise-history-rates-cdn',
          'ratewise-history-rates-raw',
          'ratewise-image-cache',
          'ratewise-font-cache',
        ];
    const cleanupOrder = [
      'history-rates-cdn',
      'history-rates-raw',
      'history-aggregate-cache',
      'history-validated-v2',
      'image-cache',
      'font-cache',
      ...currentCleanupOrder,
    ];
    for (const cacheName of cleanupOrder) {
      const cacheExists = await caches.has(cacheName);
      if (cacheExists) {
        await clearRatewiseCaches(caches, self.registration.scope, [cacheName]);
        console.warn(`[SW] Cleaned owned entries in cache: ${cacheName}`);

        const { usage: newUsage } = await navigator.storage.estimate();
        if (newUsage && newUsage / 1024 / 1024 <= budgetMB) {
          return;
        }
      }
    }
  } catch (err) {
    console.error('[SW] Cache budget check failed:', err);
  }
}

// install 時檢查快取預算
self.addEventListener('install', (event: ExtendableEvent) => {
  event.waitUntil(checkAndCleanupCacheBudget());
});

// activate 時清掉舊 navigation HTML，再確保 offline.html 已快取（install 失敗時的補救）。
self.addEventListener('activate', (event: ExtendableEvent) => {
  event.waitUntil(
    Promise.all([
      clearNavigationHtmlCacheOnActivate(),
      clearInactiveFxHistoryCachesOnActivate(),
    ]).then(() => ensureOfflineHtmlCached()),
  );
});

// prompt 模式：僅在 waiting SW 收到 SKIP_WAITING 訊息後才接管。
clientsClaim();

// 訊息處理：SKIP_WAITING（prompt 更新流程）/ FORCE_HARD_RESET（緊急清除快取）。
self.addEventListener('message', (event: ExtendableMessageEvent) => {
  const data = event.data as { type?: string } | null;

  // UpdatePrompt.updateServiceWorker(true) 觸發，讓 waiting SW 立即接管。
  if (data?.type === 'SKIP_WAITING') {
    void self.skipWaiting();
    return;
  }

  // 啟動時驗證 precache 完整性，補回 iOS cache eviction 清除的 chunk。
  if (data?.type === 'VERIFY_AND_REPAIR_PRECACHE') {
    event.waitUntil(verifyAndRepairPrecache());
    return;
  }

  // 自我修復探針：回報 app shell 與 precache 規模，供 client 判斷壞 SW。
  if (data?.type === 'CHECK_SHELL_PRECACHE') {
    event.waitUntil(
      (async () => {
        let hasIndexShell = false;
        let precacheEntryCount = 0;
        try {
          hasIndexShell = Boolean(await matchPrecache('index.html'));
          const precache = await caches.open(cacheNames.precache);
          precacheEntryCount = (await precache.keys()).length;
        } catch {
          hasIndexShell = false;
        }
        // 舊版膨脹 precache（400+ 項）視為不健康，即使 index.html 仍在。
        const healthy = hasIndexShell && precacheEntryCount <= 150;
        event.source?.postMessage({
          type: 'SHELL_PRECACHE_STATUS',
          healthy,
          hasIndexShell,
          precacheEntryCount,
        });
      })(),
    );
    return;
  }

  if (data?.type !== 'FORCE_HARD_RESET' && data?.type !== 'FORCE_HARD_RESET_V2') return;
  const acknowledgement =
    data.type === 'FORCE_HARD_RESET_V2' ? 'SW_HARD_RESET_DONE_V2' : 'SW_HARD_RESET_DONE';

  event.waitUntil(
    (async () => {
      console.warn('[SW] FORCE_HARD_RESET 收到，清除自身快取並通知 client 重載');
      try {
        const count = await clearRatewiseRuntimeCaches(
          caches,
          self.registration.scope,
          cacheNames.precache,
        );
        console.warn(`[SW] 已清除 ${String(count)} 個自身快取`);
      } catch (err) {
        console.error('[SW] 清除快取失敗:', err);
      }
      // 相同 SW 重載不會重跑 install；保留目前版本的 HTML，僅更新不可變 URL。
      // 404／逾時不覆蓋原本可用的離線副本。
      await verifyAndRepairPrecache(true);
      const clients = await self.clients.matchAll({ type: 'window' });
      for (const client of clients) {
        client.postMessage({ type: acknowledgement });
      }
    })(),
  );
});

// 離線探測端點：永遠走網路，避免快取誤判在線狀態。
registerRoute(
  ({ url }: { url: URL }) => url.pathname.endsWith('/__network_probe__'),
  new NetworkOnly(),
);

const OFFLINE_DOCUMENT_FALLBACK_MATCHERS = {
  matchPrecache,
  matchIndexHtmlInAnyCache: () => caches.match('index.html'),
  matchOfflineHtmlInAnyCache: () => caches.match('offline.html'),
} as const;

// 網路失敗離線回退：JS/CSS 三層快取；導覽請求回退至 precache index.html / offline.html。
setCatchHandler(async ({ event, request }): Promise<Response> => {
  const fetchEvent = event as FetchEvent;
  const req = request ?? fetchEvent.request;

  if (req.destination === 'script' || req.destination === 'style') {
    return resolveOfflineStaticResourceFallback(req, matchPrecache);
  }

  if (req.destination !== 'document') {
    // 背景預熱以 fetch 讀取 shell，destination 為空；失敗保留 HTTP 錯誤，避免偽裝成功或觸發 FetchEvent network error。
    const url = new URL(req.url);
    const scope = new URL(self.registration.scope);
    if (
      req.destination === '' &&
      req.method === 'GET' &&
      url.origin === scope.origin &&
      (url.pathname === scope.pathname || url.pathname === `${scope.pathname}index.html`)
    ) {
      return new Response('頁面快取暫時不可用', {
        status: 503,
        headers: { 'Cache-Control': 'no-store' },
      });
    }
    return Response.error();
  }

  return resolveOfflineDocumentFallback({
    emergencyReason: 'emergency-document-fallback',
    ...OFFLINE_DOCUMENT_FALLBACK_MATCHERS,
  });
});

/**
 * SSG + SPA 導覽策略：hybrid SWR + network-first cold navigation
 *
 * - 暖快取（html-cache hit）：立即回傳已快取 HTML + 背景 revalidate（零白屏）
 * - 冷快取（html-cache miss）：先向 origin 取該 URL 的 per-route SSG HTML，避免誤回傳
 *   index.html 首頁快照造成 React #418 hydration mismatch（各路由有獨立預渲染 HTML）
 * - 網路失敗或 timeout：才 fallback 到 precache index.html（SPA shell）；
 *   precache 也 miss（iOS eviction）時走 offline.html 兜底鏈
 *
 * @see https://developer.chrome.com/docs/workbox/modules/workbox-strategies#stale-while-revalidate
 */
function resolveNavigationFallback(): Promise<Response> {
  return resolveOfflineDocumentFallback({
    emergencyReason: 'emergency-navigation-fallback',
    ...OFFLINE_DOCUMENT_FALLBACK_MATCHERS,
  });
}

async function fetchAndCacheNavigation(request: Request, cache: Cache): Promise<Response> {
  const response = await fetch(new Request(request, { cache: 'no-cache' }));
  if (response.ok) {
    try {
      await cache.put(request, response.clone());
    } catch {
      // 即使 runtime cache 寫入失敗，仍應回傳最新網路 HTML。
    }
  }
  return response;
}

async function handleNavigationRequest({
  event,
  request,
}: {
  event: ExtendableEvent;
  request: Request;
}): Promise<Response> {
  const cache = await caches.open(HTML_CACHE_NAME);
  const cached = await cache.match(request);
  if (cached) {
    // 暖快取：SWR — 立即回傳 + 背景 revalidate
    event.waitUntil(
      fetchAndCacheNavigation(request, cache)
        .then(() => undefined)
        .catch(() => undefined),
    );
    return cached;
  }

  // 冷快取：先取正確的 per-route SSG HTML（8s bounded），避免回首頁快照造成 #418。
  const networkFetch = fetchAndCacheNavigation(request, cache);
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  try {
    const networkResponse = await Promise.race([
      networkFetch,
      new Promise<never>((_, reject) => {
        timeoutId = setTimeout(
          () => reject(new Error('navigation-fetch-timeout')),
          NAVIGATION_FETCH_TIMEOUT_MS,
        );
      }),
    ]);
    // 4xx/5xx（如 Cloudflare stale edge 404）不可直接服給用戶：回退 shell 由 client render。
    // 同源導覽只接受成功回應；status 0 也可能是 Response.error()。
    if (networkResponse.ok) {
      return networkResponse;
    }
    return resolveNavigationFallback();
  } catch {
    // 離線或 timeout：保留背景寫入，回退 precache index.html → offline.html 兜底鏈。
    event.waitUntil(networkFetch.then(() => undefined).catch(() => undefined));
    return resolveNavigationFallback();
  } finally {
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
    }
  }
}

registerRoute(new NavigationRoute(handleNavigationRequest));

if (FX_V3_PUBLIC) {
  // v3 完整性由 release client 驗 hash 後管理；SW 不把未驗證回應放入 legacy cache。
  registerRoute(
    ({ url }: { url: URL }) =>
      url.pathname.includes('/public/rates/v3/') || url.pathname.startsWith('/ratewise/api/v3/'),
    new NetworkOnly(),
  );

  // 日期與 aggregate URL 可被修正，必須重新驗證；兩來源與 CDN/raw 保留獨立項目。
  registerRoute(
    ({ url }: { url: URL }) =>
      ['https://cdn.jsdelivr.net', 'https://raw.githubusercontent.com'].includes(url.origin) &&
      /\/public\/rates\/(?:providers\/moneybox\/)?(?:history\/\d{4}-\d{2}-\d{2}|history-30d)\.json$/.test(
        url.pathname,
      ),
    new NetworkFirst({
      cacheName: 'ratewise-history-validated-v2',
      networkTimeoutSeconds: 5,
      plugins: [
        new CacheableResponsePlugin({ statuses: [200] }),
        new ExpirationPlugin({ maxEntries: 128, maxAgeSeconds: 60 * 60 * 24 * 30 }),
      ],
    }),
  );
} else {
  // FX_V3_PUBLIC=false：歷史快取策略與 main 相同（S4 切換時才改為 NetworkFirst 重新驗證）。
  // 歷史匯率 aggregate（30 天合併 JSON）：StaleWhileRevalidate，每日更新。
  registerRoute(
    ({ url }: { url: URL }) =>
      url.pathname.includes('/public/rates/history-30d.json') ||
      url.pathname.includes('/public/rates/providers/moneybox/history-30d.json') ||
      (url.origin === 'https://cdn.jsdelivr.net' &&
        (url.pathname.includes('/public/rates/history-30d.json') ||
          url.pathname.includes('/public/rates/providers/moneybox/history-30d.json'))) ||
      (url.origin === 'https://raw.githubusercontent.com' &&
        (url.pathname.includes('/public/rates/history-30d.json') ||
          url.pathname.includes('/public/rates/providers/moneybox/history-30d.json'))),
    new StaleWhileRevalidate({
      cacheName: 'ratewise-history-aggregate-cache',
      plugins: [
        new CacheableResponsePlugin({ statuses: [0, 200] }),
        new ExpirationPlugin({
          maxEntries: 1,
          maxAgeSeconds: 60 * 60 * 24, // 1 天（每日更新）
        }),
      ],
    }),
  );

  // 歷史匯率（CDN）：CacheFirst，不可變資料永久快取。
  registerRoute(
    ({ url }: { url: URL }) =>
      url.origin === 'https://cdn.jsdelivr.net' &&
      url.pathname.includes('/public/rates/history/') &&
      url.pathname.endsWith('.json'),
    new CacheFirst({
      cacheName: 'ratewise-history-rates-cdn',
      plugins: [
        new CacheableResponsePlugin({ statuses: [0, 200] }),
        new ExpirationPlugin({
          maxEntries: 180,
          maxAgeSeconds: 60 * 60 * 24 * 365, // 1 年
        }),
      ],
    }),
  );

  // 歷史匯率（GitHub raw 備援）：CacheFirst。
  registerRoute(
    ({ url }: { url: URL }) =>
      url.origin === 'https://raw.githubusercontent.com' &&
      url.pathname.includes('/public/rates/history/') &&
      url.pathname.endsWith('.json'),
    new CacheFirst({
      cacheName: 'ratewise-history-rates-raw',
      plugins: [
        new CacheableResponsePlugin({ statuses: [0, 200] }),
        new ExpirationPlugin({
          maxEntries: 180,
          maxAgeSeconds: 60 * 60 * 24 * 365,
        }),
      ],
    }),
  );
}

const LATEST_RATE_SWR_PLUGINS = [
  new CacheableResponsePlugin({ statuses: [0, 200] }),
  new ExpirationPlugin({
    // GitHub raw + 同域 api/latest + 17 個 api/pairs 共用此快取（約 19 筆），
    // 預留擴充幣對的餘裕，避免 LRU 驅逐離線匯率備援。
    maxEntries: 32,
    maxAgeSeconds: 60 * 60 * 24 * 7, // 7 天
  }),
];

// 最新匯率（GitHub raw）：StaleWhileRevalidate，離線備援 7 天。
registerRoute(
  ({ url }: { url: URL }) =>
    url.origin === 'https://raw.githubusercontent.com' &&
    url.pathname.includes('/public/rates/latest.json'),
  new StaleWhileRevalidate({
    cacheName: 'ratewise-latest-rate-cache',
    plugins: LATEST_RATE_SWR_PLUGINS,
  }),
);

// 同域匯率 API（latest / pairs）：StaleWhileRevalidate，離線備援 7 天。
registerRoute(
  ({ url }: { url: URL }) =>
    url.origin === self.location.origin &&
    (url.pathname.endsWith('/api/latest.json') ||
      (url.pathname.includes('/api/pairs/') && url.pathname.endsWith('.json'))),
  new StaleWhileRevalidate({
    cacheName: 'ratewise-latest-rate-cache',
    plugins: LATEST_RATE_SWR_PLUGINS,
  }),
);

const IMAGE_EXTENSION_PATTERN = /\.(?:png|jpe?g|webp|avif)$/i;

// 圖片（Tier 2）：CacheFirst，按需快取大圖示 / OG / screenshots 等。
registerRoute(
  ({ request, url }: { request: Request; url: URL }) =>
    request.destination === 'image' || IMAGE_EXTENSION_PATTERN.test(url.pathname),
  new CacheFirst({
    cacheName: 'ratewise-image-cache',
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({
        maxEntries: 60,
        maxAgeSeconds: 60 * 60 * 24 * 30, // 30 天
      }),
    ],
  }),
);

// 字型：CacheFirst，1 年。
registerRoute(
  ({ request }: { request: Request }) => request.destination === 'font',
  new CacheFirst({
    cacheName: 'ratewise-font-cache',
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({
        maxEntries: 30,
        maxAgeSeconds: 60 * 60 * 24 * 365, // 1 年
      }),
    ],
  }),
);

// JS/CSS：CacheFirst，content hash 確保不可變性，30 天。
registerRoute(
  ({ request }: { request: Request }) =>
    request.destination === 'script' || request.destination === 'style',
  new CacheFirst({
    cacheName: 'ratewise-static-resources',
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({
        maxEntries: 60,
        maxAgeSeconds: 60 * 60 * 24 * 30, // 30 天
      }),
    ],
  }),
);

// manifest 必須 NetworkOnly：SWR 快取會回傳舊版相對 start_url，觸發冷啟動 HTTPS-First 警告。
registerRoute(({ url }: { url: URL }) => url.pathname.endsWith('.webmanifest'), new NetworkOnly());

// SEO 文字/XML：StaleWhileRevalidate，7 天。
registerRoute(
  ({ url }: { url: URL }) => /\.(txt|xml)$/.test(url.pathname),
  new StaleWhileRevalidate({
    cacheName: 'ratewise-seo-files-cache',
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({
        maxEntries: 10,
        maxAgeSeconds: 60 * 60 * 24 * 7, // 7 天
      }),
    ],
  }),
);

// offline.html 由 precache 管理，無需額外 runtime route。
