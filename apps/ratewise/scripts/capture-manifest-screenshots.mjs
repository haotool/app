#!/usr/bin/env node
/**
 * 重新擷取 PWA manifest／SoftwareApplication 引用的產品截圖。
 *
 * 用法：先 `pnpm build && pnpm preview`，再執行
 *   node scripts/capture-manifest-screenshots.mjs [baseUrl]
 * baseUrl 預設 http://localhost:4173/ratewise/。
 *
 * 守門：截圖清單必須涵蓋 APP_MANIFEST.screenshots；每張圖須等到 App 就緒訊號，
 * 且畫面上不得有任何對話框（錯誤提示、安裝引導、評分邀請），否則直接失敗不寫檔。
 */
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { APP_MANIFEST } from '../src/config/app-info.ts';

const APP_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const baseUrl = process.argv[2] ?? 'http://localhost:4173/ratewise/';

const NARROW = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true };
const WIDE = { viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, isMobile: false };

/** 每張 manifest 截圖對應的頁面；route 相對於 baseUrl。 */
const SHOTS = {
  'screenshots/mobile-home-v2.png': { ...NARROW, route: '' },
  'screenshots/mobile-converter-active-v2.png': {
    ...NARROW,
    route: '?amount=50000&from=TWD&to=JPY',
  },
  'screenshots/mobile-features-v2.png': { ...NARROW, route: 'faq/' },
  'screenshots/desktop-converter-v2.png': { ...WIDE, route: '' },
  'screenshots/desktop-features-v2.png': { ...WIDE, route: 'about/' },
};

const missing = APP_MANIFEST.screenshots.map((s) => s.src).filter((src) => !SHOTS[src]);
if (missing.length > 0) {
  console.error(`缺少截圖設定：${missing.join(', ')}`);
  process.exit(1);
}

const browser = await chromium.launch();
try {
  for (const { src, sizes } of APP_MANIFEST.screenshots) {
    const { route, ...device } = SHOTS[src];
    const context = await browser.newContext({ ...device, locale: 'zh-TW' });
    await context.addInitScript(() => {
      localStorage.setItem('ratewise-language', 'zh-TW');
      localStorage.setItem('ratewise-seasonal-ambience', 'off');
      sessionStorage.setItem('ratewise:pwa-install-guide-dismissed:v1', 'true');
    });
    const page = await context.newPage();
    await page.goto(new URL(route, baseUrl).toString(), { waitUntil: 'networkidle' });
    await page.waitForFunction(
      () => document.documentElement.getAttribute('data-ratewise-app-ready') === 'true',
      undefined,
      { timeout: 15000 },
    );
    await page.waitForTimeout(800); // 等進場動畫結束
    const dialogs = await page
      .locator('[role="dialog"]:visible, [role="alertdialog"]:visible')
      .count();
    if (dialogs > 0) throw new Error(`${src}：畫面上有 ${dialogs} 個對話框，拒絕擷取`);

    const [w, h] = sizes.split('x').map(Number);
    const { width, height } = device.viewport;
    if (width * device.deviceScaleFactor !== w || height * device.deviceScaleFactor !== h) {
      throw new Error(`${src}：視窗設定與 manifest sizes ${sizes} 不符`);
    }
    await page.screenshot({ path: resolve(APP_ROOT, 'public', src) });
    console.log(`✅ ${src}（${sizes}）`);
    await context.close();
  }
} finally {
  await browser.close();
}
