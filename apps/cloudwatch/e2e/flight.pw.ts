import { expect, test, type Page } from '@playwright/test';
import { SITE_CONFIG } from '../app.config.mjs';

function controls(page: Page) {
  const cmd = (name: string) => page.locator('[data-cmd="' + name + '"]');
  const tap = (name: string) => cmd(name).tap();
  const pad = (i: number) => page.locator('[data-pad="' + i + '"]');
  return { tap, cmd, pad };
}
const errors: string[] = [];
test.beforeEach(({ page }) => {
  errors.length = 0;
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (entry) => {
    if (entry.type() === 'error') errors.push(entry.text());
  });
});
test.afterEach(() => expect(errors).toEqual([]));
test('橫式出擊、建塔、升級、出售、空襲，斷線後關閉再開', async ({ page, context }) => {
  const { tap, pad } = controls(page);
  await page.goto('./');
  await expect(page.locator('#offline')).toHaveText('離線就緒', { timeout: 20000 });
  await tap('sound');
  await tap('play');
  await expect(page.locator('#gold')).toHaveText('160');
  await pad(1).tap();
  await tap('build-bolt');
  await pad(1).tap();
  await tap('upgrade');
  await expect(page.locator('#gold')).toHaveText('70');
  await pad(1).tap();
  await tap('sell');
  await expect(page.locator('#gold')).toHaveText('133');
  await pad(4).tap();
  await tap('build-bomb');
  await pad(0).tap();
  await tap('build-bolt');
  await tap('speed');
  await expect(page.getByRole('button', { name: '切換速度' })).toHaveText('2×');
  await tap('speed');
  await expect(page.getByRole('button', { name: '切換速度' })).toHaveText('4×');
  await tap('auto');
  await expect(page.getByRole('button', { name: '自動接波' })).toHaveText('連戰中');
  await tap('speed');
  await expect(page.getByRole('button', { name: '切換速度' })).toHaveText('1×');
  await tap('start');
  await expect(page.getByRole('button', { name: '赤翼空襲' })).not.toHaveClass(/waiting/, {
    timeout: 15000,
  });
  await tap('strike');
  await expect(page.locator('#cd')).toContainText('s');
  await tap('pause');
  await expect(page.locator('#hud')).toHaveJSProperty('inert', true);
  await expect(page.locator('#pads')).toHaveJSProperty('inert', true);
  await tap('unpause');
  await expect(page.locator('#hud')).toHaveJSProperty('inert', false);
  await tap('pause');
  await tap('leave');
  await expect(page.getByText('繼續守城')).toBeVisible();
  await context.setOffline(true);
  await page.close();
  const fresh = await context.newPage();
  const offline = controls(fresh);
  fresh.on('pageerror', (e) => errors.push(e.message));
  fresh.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  const response = await fresh.goto('./');
  expect(response?.fromServiceWorker()).toBe(true);
  await offline.tap('resume');
  await expect(fresh.locator('.occupied')).toHaveCount(2);
  await expect(fresh.locator('#hp')).toHaveText('20');
  await expect(fresh.locator('#stage')).toBeVisible();
  await offline.tap('pause');
  await offline.tap('leave');
  await offline.tap('maps');
  for (const asset of [
    'sky.webp',
    'region0.webp',
    'region1.webp',
    'region2.webp',
    'gear.webp',
    'boss.webp',
    'fox-192.png',
    'fox-512.png',
    'manifest.webmanifest',
  ]) {
    expect(await fresh.evaluate(async (name) => (await fetch(name)).ok, asset)).toBe(true);
  }
});
test('直握旋轉、無盡、跨分頁存檔', async ({ context, page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  const { tap, pad } = controls(page);
  await page.goto('./');
  await expect(page.locator('#offline')).toHaveText('離線就緒', { timeout: 20000 });
  const idle = await context.newPage();
  await idle.goto('./');
  await page.bringToFront();
  await tap('maps');
  await tap('region-2');
  await tap('next');
  await tap('pick-252');
  await tap('endless');
  await expect(page.locator('.stats')).toContainText('∞');
  await pad(0).tap();
  await tap('build-ice');
  await expect(page.locator('.occupied')).toHaveCount(1);
  await expect(idle.getByText('繼續守城')).toBeVisible();
  await idle.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  await page.reload();
  await tap('resume');
  await expect(page.locator('.occupied')).toHaveCount(1);
  await page.setViewportSize({ width: 667, height: 375 });
  await tap('camera');
  await pad(0).tap();
  await expect(page.getByText('出售', { exact: false })).toBeVisible();
});

test('正式子路徑提供分享圖、搜尋中繼資料與獨立離線範圍', async ({ page, request }) => {
  await page.goto('./');
  const image = new URL('og-image.jpg', SITE_CONFIG.url).href;
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', SITE_CONFIG.url);
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', SITE_CONFIG.url);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', image);
  await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute('content', image);
  expect(
    await page.evaluate(async () => {
      const photo = new Image();
      photo.src = './og-image.jpg';
      await photo.decode();
      return [photo.naturalWidth, photo.naturalHeight];
    }),
  ).toEqual([1200, 630]);
  const manifest = await request.get('./manifest.webmanifest');
  expect(await manifest.json()).toMatchObject({
    scope: '/cloudwatch/',
    start_url: '/cloudwatch/',
    orientation: 'landscape',
  });
  await expect(page.locator('#offline')).toHaveText('離線就緒', { timeout: 20000 });
  expect(
    await page.evaluate(async () => new URL((await navigator.serviceWorker.ready).scope).pathname),
  ).toBe('/cloudwatch/');
});
