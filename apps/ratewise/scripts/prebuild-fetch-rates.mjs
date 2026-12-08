#!/usr/bin/env node

/**
 * v3 建置快照刷新腳本
 * 以 App 相同的 loadRelease()（canonical 優先、GitHub Raw 備援，逐物件驗證 SHA-256）
 * 讀取 v3 release；設定 RATEWISE_WRITE_FALLBACK_RATES=1 時寫入
 * src/config/generated/fx-build-snapshot.json，否則只驗證不寫檔。
 * 取得或驗證失敗一律以非零結束，不以預設匯率取代。
 *
 * 使用：pnpm refresh:rates（僅驗證）
 * 使用：pnpm refresh:fallback-rates（更新已提交的建置快照）
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { STATS } from '../seo-paths.config.mjs';
import { APP_INFO } from '../src/config/app-info.ts';
import { buildFxBuildSnapshot } from '../src/config/fxBuildSnapshot.ts';
import { loadRelease } from '../../shared/fx/release.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_ROOT = path.resolve(__dirname, '..');
const GENERATED_CONFIG_PATH = path.resolve(APP_ROOT, 'src/config/generated');
const FX_BUILD_SNAPSHOT_PATH = path.resolve(GENERATED_CONFIG_PATH, 'fx-build-snapshot.json');
const SHOULD_WRITE_FALLBACK_SNAPSHOT = process.env.RATEWISE_WRITE_FALLBACK_RATES === '1';

async function main() {
  console.log(`\n📊 ${APP_INFO.shortName} v3 建置快照刷新`);
  console.log('═'.repeat(50));

  const release = await loadRelease();
  const snapshot = buildFxBuildSnapshot(release);
  if (!snapshot.sourceQuotes.some((row) => row.providerId === 'bot')) {
    throw new Error('v3 release 缺少臺銀報價');
  }
  console.log(
    `✅ 已驗證 v3 release ${snapshot.releaseId.slice(0, 12)}（${snapshot.generatedAt}，來源 ${release.pointerBase}）`,
  );

  if (SHOULD_WRITE_FALLBACK_SNAPSHOT) {
    fs.mkdirSync(GENERATED_CONFIG_PATH, { recursive: true });
    fs.writeFileSync(FX_BUILD_SNAPSHOT_PATH, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf-8');
    console.log(`✅ v3 建置快照已保存到：${FX_BUILD_SNAPSHOT_PATH}`);
  } else {
    console.log('ℹ️  未設定 RATEWISE_WRITE_FALLBACK_RATES=1，僅驗證不寫檔。');
  }

  const indexableBasePages = STATS.content + STATS.currency + STATS.reverseCurrency;
  const indexableAmountPages = STATS.currencyAmount + STATS.reverseCurrencyAmount;
  console.log('\n📈 當前 SEO / SSG 統計（SSOT）');
  console.log(`   canonical 基礎頁：${indexableBasePages} 個`);
  console.log(`   canonical 金額頁：${indexableAmountPages} 個`);
  console.log(`   預渲染靜態頁：${STATS.total} 個`);
  console.log('═'.repeat(50) + '\n');
}

main().catch((error) => {
  console.error('❌ v3 建置快照刷新失敗：', error);
  process.exit(1);
});
