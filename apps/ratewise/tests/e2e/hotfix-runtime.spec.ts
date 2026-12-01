import { createHash } from 'node:crypto';
import { buildProviderSnapshot, buildReleaseManifest, normalizeBankSnapshot } from '@app/shared/fx';
import { FX_V3_PUBLIC } from '@app/shared/fx/public';
import { ACTIVE_RELEASE_KEY, FX_BASE_URLS } from '@app/shared/fx/release';
import { test, expect } from '@playwright/test';

const BASE_PATH =
  `${process.env['E2E_BASE_PATH'] || process.env['VITE_RATEWISE_BASE_PATH'] || '/ratewise'}/`.replace(
    /\/+$/,
    '/',
  );
test.use({ serviceWorkers: 'allow' });

// 固定測試牌告。正式的 Service Worker 和用戶端仍驗證 current → manifest → snapshot。
const fxDate = '2026-01-01T00:00:00Z';
const sha256 = (body: string) => createHash('sha256').update(body).digest('hex');
const fxSnapshot = JSON.stringify(
  buildProviderSnapshot(
    'bot',
    normalizeBankSnapshot({
      timestamp: fxDate,
      sourcePublishedAt: fxDate,
      details: { USD: { cash: { buy: '31', sell: '32' } } },
    }),
  ),
);
const snapshotHash = sha256(fxSnapshot);
const snapshotRef = { path: `objects/${snapshotHash}.json`, sha256: snapshotHash };
const fxManifest = JSON.stringify(
  buildReleaseManifest({
    generatedAt: fxDate,
    providers: [
      {
        providerId: 'bot',
        snapshot: snapshotRef,
        checkStatus: 'ok',
        lastSuccessfulCheckAt: fxDate,
      },
    ],
    history: [],
    deprecation: { activatedAt: null, sunsetAt: null, replacement: 'https://example.test/' },
  }),
);
const releaseId = sha256(fxManifest);
const manifestRef = { path: `releases/${releaseId}.json`, sha256: releaseId };
const fxResponses = new Map([
  ['current.json', JSON.stringify({ schemaVersion: '3.0', releaseId, manifest: manifestRef })],
  [manifestRef.path, fxManifest],
  [snapshotRef.path, fxSnapshot],
]);

for (const [language, sourceLabel] of [
  ['zh-TW', '選擇來源貨幣'],
  ['en', 'Select source currency'],
  ['ja', '変換元通貨を選択'],
  ['ko', '출발 통화 선택'],
]) {
  test(`品牌字型與 ${language} 語系重新開啟無 hydration 錯誤`, async ({ page, context }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    // context 可攔瀏覽器與 Service Worker 各自發出的網路請求。
    await context.route(
      (url) => FX_BASE_URLS.some((base) => url.href.startsWith(base)),
      async (route) => {
        const url = route.request().url();
        const base = FX_BASE_URLS.find((candidate) => url.startsWith(candidate));
        const body = base && fxResponses.get(url.slice(base.length));
        if (body === undefined) {
          errors.push(`Unexpected FX fixture request: ${url}`);
          await route.fulfill({ status: 404 });
          return;
        }
        await route.fulfill({
          body,
          contentType: 'application/json',
          headers: { 'access-control-allow-origin': '*' },
        });
      },
    );
    await page.addInitScript((lang) => localStorage.setItem('ratewise-language', lang), language);
    await page.goto(BASE_PATH);
    await page.waitForFunction(() =>
      document.documentElement.hasAttribute('data-ratewise-app-ready'),
    );
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
    await expect(page.getByRole('combobox', { name: sourceLabel, exact: true })).toBeVisible();
    await expect
      .poll(() =>
        page.evaluate(() =>
          Array.from(document.fonts).some(
            (font) => font.family === 'Nunito Wordmark' && font.status === 'loaded',
          ),
        ),
      )
      .toBe(true);
    if (FX_V3_PUBLIC) {
      await expect
        .poll(() =>
          page.evaluate(
            (key) => JSON.parse(localStorage.getItem(key) ?? 'null')?.current.releaseId,
            ACTIVE_RELEASE_KEY,
          ),
        )
        .toBe(releaseId);
    }
    expect(await page.locator('link[rel="preload"][as="font"]').count()).toBe(1);
    expect(errors).toEqual([]);
    expect(await page.evaluate(() => localStorage.getItem('ratewise-language'))).toBe(language);
  });
}

test.describe('Service Worker shell 背景預熱失敗', () => {
  test('快取被清除且離線時回傳 503，頁面導覽仍有離線回退', async ({ page, context }) => {
    await page.goto(BASE_PATH);
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
    await page.evaluate(async () => {
      await Promise.all((await caches.keys()).map((key) => caches.delete(key)));
    });
    await context.setOffline(true);
    try {
      const status = await page.evaluate(async (path) => (await fetch(path)).status, BASE_PATH);
      expect(status).toBe(503);
      const response = await page.reload();
      expect(response?.status()).toBe(200);
    } finally {
      await context.setOffline(false);
    }
  });
});

test('首次冷載自動修復損毀的持久欄位', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      'ratewise-converter',
      JSON.stringify({
        state: {
          fromCurrency: 'INVALID',
          favorites: ['INVALID', 'JPY'],
          lastConverterView: 'broken',
        },
        version: 0,
      }),
    );
  });
  await page.goto(BASE_PATH);
  await page.waitForFunction(() =>
    document.documentElement.hasAttribute('data-ratewise-app-ready'),
  );
  const state = await page.evaluate(
    () => JSON.parse(localStorage.getItem('ratewise-converter') ?? '{}').state,
  );
  expect(state.fromCurrency).toBe('TWD');
  expect(state.favorites).toEqual(['JPY']);
  expect(state.lastConverterView).toBe('single');
});

test('SW activate 保留已存在的其他 app precache', async ({ page }) => {
  await page.goto(`${BASE_PATH}robots.txt`);
  await page.evaluate(async () => {
    const peerScope = `${location.origin}/starpuff/`;
    await (
      await caches.open(`workbox-precache-v2-${peerScope}`)
    ).put(`${peerScope}offline.html`, new Response('existing peer shell'));
  });
  await page.goto(BASE_PATH);
  await expect
    .poll(() =>
      page.evaluate(async (basePath) => {
        const scope = new URL(basePath, location.href).href;
        const registration = await navigator.serviceWorker.getRegistration(scope);
        return registration?.scope === scope ? registration.active?.state : undefined;
      }, BASE_PATH),
    )
    .toBe('activated');
  expect(
    await page.evaluate(async () => {
      const peerScope = `${location.origin}/starpuff/`;
      return (
        await (
          await caches.open(`workbox-precache-v2-${peerScope}`)
        ).match(`${peerScope}offline.html`)
      )?.text();
    }),
  ).toBe('existing peer shell');
});

test('SW hard reset 保留他 app precache 與舊共用快取的他 app 資料', async ({ page }) => {
  await page.goto(BASE_PATH);
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  const report = await page.evaluate(async (scopePath) => {
    const scope = new URL(scopePath, location.href).href;
    const ownPrecacheName = (await caches.keys()).find(
      (name) => name.startsWith('workbox-precache-') && name.endsWith(`-${scope}`),
    );
    if (!ownPrecacheName) throw new Error('own precache is missing before reset');
    const ownRequestsBefore = (await (await caches.open(ownPrecacheName)).keys()).map(
      (request) => request.url,
    );
    const scriptKey = ownRequestsBefore.find((url) => new URL(url).pathname.endsWith('.js'));
    if (!scriptKey) throw new Error('own precache has no script');
    await (
      await caches.open(ownPrecacheName)
    ).put(
      scriptKey,
      new Response('broken cached script', { headers: { 'Content-Type': 'text/javascript' } }),
    );
    const foreignScope = `${location.origin}/starpuff/`;
    const foreignName = `workbox-precache-v2-${foreignScope}`;
    const foreignUrl = `${foreignScope}offline.html`;
    const ownUrl = new URL('isolation-marker.html', new URL(scopePath, location.href)).href;
    const foreign = await caches.open(foreignName);
    await foreign.put(foreignUrl, new Response('foreign offline shell'));
    const shared = await caches.open('html-cache');
    await shared.put(foreignUrl, new Response('foreign shared shell'));
    await shared.put(ownUrl, new Response('own legacy shell'));
    await caches.open('ratewise-isolation-marker');
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => {
        navigator.serviceWorker.removeEventListener('message', listener);
        reject(new Error('hard reset 未回覆'));
      }, 10000);
      const listener = (event: MessageEvent) => {
        if (event.data?.type !== 'SW_HARD_RESET_DONE_V2') return;
        clearTimeout(timer);
        navigator.serviceWorker.removeEventListener('message', listener);
        resolve();
      };
      navigator.serviceWorker.addEventListener('message', listener);
      navigator.serviceWorker.controller?.postMessage({ type: 'FORCE_HARD_RESET_V2' });
    });
    const restoredOwnUrls = (await (await caches.open(ownPrecacheName)).keys()).map(
      (request) => request.url,
    );
    return {
      foreignPrecache: await (await caches.open(foreignName))
        .match(foreignUrl)
        .then((response) => response?.text()),
      foreignShared: await shared.match(foreignUrl).then((response) => response?.text()),
      ownLegacy: Boolean(await shared.match(ownUrl)),
      ownCache: await caches.has('ratewise-isolation-marker'),
      ownScriptReplaced:
        (await (await (await caches.open(ownPrecacheName)).match(scriptKey))?.text()) !==
        'broken cached script',
      ownPrecacheRestored:
        ownRequestsBefore.length > 0 &&
        ownRequestsBefore.every((url) => restoredOwnUrls.includes(url)),
    };
  }, BASE_PATH);
  expect(report).toEqual({
    foreignPrecache: 'foreign offline shell',
    foreignShared: 'foreign shared shell',
    ownLegacy: false,
    ownCache: false,
    ownPrecacheRestored: true,
    ownScriptReplaced: true,
  });
});

test('iOS 驅逐 loader manifest 後，SW 修復寫回正確 revision key', async ({ page, context }) => {
  await page.goto(BASE_PATH);
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  const entry = await page.evaluate(async (scopePath) => {
    const scope = new URL(scopePath, location.href).href;
    const cacheName = (await caches.keys()).find(
      (name) => name.startsWith('workbox-precache-') && name.endsWith(`-${scope}`),
    );
    if (!cacheName) throw new Error('own precache missing');
    const cache = await caches.open(cacheName);
    const request = (await cache.keys()).find((key) =>
      key.url.includes('static-loader-data-manifest'),
    );
    if (!request) throw new Error('loader manifest missing');
    await cache.delete(request);
    navigator.serviceWorker.controller?.postMessage({ type: 'VERIFY_AND_REPAIR_PRECACHE' });
    return { cacheName, key: request.url };
  }, BASE_PATH);
  await expect
    .poll(() =>
      page.evaluate(
        async ({ cacheName, key }) => Boolean(await (await caches.open(cacheName)).match(key)),
        entry,
      ),
    )
    .toBe(true);
  await context.setOffline(true);
  try {
    const status = await page.evaluate(async (key) => {
      const url = new URL(key);
      url.searchParams.delete('__WB_REVISION__');
      return (await fetch(url.href)).status;
    }, entry.key);
    expect(status).toBe(200);
  } finally {
    await context.setOffline(false);
  }
});

test('首頁 precache 被驅逐後，hard reset 保留最後 HTML 備份供離線重載', async ({
  page,
  context,
}) => {
  await page.goto(BASE_PATH);
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await page.evaluate(async (scopePath) => {
    const scope = new URL(scopePath, location.href).href;
    const cache = await caches.open(`workbox-precache-v2-${scope}`);
    const index = (await cache.keys()).find(
      (request) => new URL(request.url).pathname === new URL('index.html', scope).pathname,
    );
    if (!index) throw new Error('precache index missing');
    const shell = await cache.match(index);
    if (!shell) throw new Error('precache shell missing');
    await (await caches.open('ratewise-html-cache')).put(new URL('index.html', scope).href, shell);
    await cache.delete(index);
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('hard reset 未回覆')), 15000);
      const listener = (event: MessageEvent) => {
        if (event.data?.type !== 'SW_HARD_RESET_DONE_V2') return;
        clearTimeout(timer);
        navigator.serviceWorker.removeEventListener('message', listener);
        resolve();
      };
      navigator.serviceWorker.addEventListener('message', listener);
      navigator.serviceWorker.controller?.postMessage({ type: 'FORCE_HARD_RESET_V2' });
    });
    if (
      !(await (await caches.open('ratewise-html-cache')).match(new URL('index.html', scope).href))
    )
      throw new Error('last HTML backup deleted');
  }, BASE_PATH);
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await context.setOffline(true);
  try {
    const response = await page.reload({ waitUntil: 'domcontentloaded' });
    expect(response?.status()).toBe(200);
    await expect(page.locator('html')).toHaveAttribute('data-ratewise-app-ready', 'true');
    await expect(page.locator('#root')).not.toBeEmpty();
  } finally {
    await context.setOffline(false);
  }
});
