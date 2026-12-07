/**
 * 自動生成 /api/pairs/{pair}.json 靜態 API 端點
 *
 * 執行時機：prebuild（與 generate-api-json.mjs 同階段）
 * 功能：為每個幣別落地頁產生對應的機器可讀 JSON 端點，
 *       供搜尋系統、AI agent 與開發者直接查詢特定幣對最新匯率。
 * SSOT 來源：seo-paths.config.mjs (幣別路徑) + SITE_CONFIG (站點)
 *
 * 輸出：public/api/pairs/{slug}.json（共 17 個）
 *       例如：public/api/pairs/usd-twd.json
 */

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CURRENCY_SEO_PATHS, SITE_CONFIG, RAW_DATA_BASE } from '../seo-paths.config.mjs';
import {
  FX_BANK_SOURCE_URL,
  FX_PROVIDER_OPEN_DATA_NAMES,
} from '../../shared/fx/provider-metadata.mjs';
import { FX_V3_PUBLIC } from '../src/config/api-endpoints.ts';
import { FX_PUBLISHER, FX_V3_CANONICAL_BASE_URL } from '../../shared/fx/publisher-metadata.mjs';
import {
  API_SEMANTICS_DOC,
  API_SEMANTICS_SCHEMA_VERSION,
  buildSemanticFieldMapping,
} from '../src/config/api-semantics-v2.ts';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

// liveRateUrl 保留 v2 latest 的既有語意；v3 current 是 pointer，不是匯率內容。
const CDN_BASE_URL = `${RAW_DATA_BASE}/public/rates`;
const FX_V3_AVAILABILITY =
  'v3 current 是目前啟用的 canonical API；legacy latest 僅供相容讀取，已棄用。';

const RATE_TYPE_DESCRIPTIONS = {
  cash_sell: '現金賣出：銀行以此價賣出外幣現鈔（你拿台幣換外幣現金）',
  cash_buy: '現金買入：銀行以此價收購外幣現鈔（你拿外幣換台幣）',
  spot_sell: '即期賣出：電匯/帳戶轉出匯率（你從台灣匯款出去）',
  spot_buy: '即期買入：電匯/帳戶轉入匯率（你匯款回台灣）',
};

const RATE_MODE_STRATEGIES = JSON.parse(
  readFileSync(resolve(ROOT, 'src/config/rate-mode-strategies.json'), 'utf-8'),
);

const pairsDir = resolve(ROOT, 'public/api/pairs');
mkdirSync(pairsDir, { recursive: true });

let count = 0;

for (const path of CURRENCY_SEO_PATHS) {
  // path 格式：'/usd-twd/'
  const slug = path.replace(/\//g, '');
  const fromCode = slug.split('-')[0].toUpperCase();
  const toCode = 'TWD';

  const pairJson = {
    publisher: { ...FX_PUBLISHER },
    pair: `${fromCode}/${toCode}`,
    from: fromCode,
    to: toCode,
    ...(FX_V3_PUBLIC
      ? { schemaVersion: '3.0', legacySchemaVersion: API_SEMANTICS_SCHEMA_VERSION }
      : { schemaVersion: API_SEMANTICS_SCHEMA_VERSION }),
    semanticsDoc: API_SEMANTICS_DOC.publicUrl,
    // $schema 只屬於 ReleaseManifest／ProviderSnapshot；pair metadata 以 v3ContractUrl 指向 contract。
    ...(FX_V3_PUBLIC ? {} : { semanticFieldMapping: buildSemanticFieldMapping() }),
    slug,
    pageUrl: `${SITE_CONFIG.url}${slug}/`,
    liveRateUrl: `${CDN_BASE_URL}/latest.json`,
    ...(FX_V3_PUBLIC ? { legacyRateUrl: `${CDN_BASE_URL}/latest.json` } : {}),
    ...(FX_V3_PUBLIC
      ? {
          v3CurrentUrl: `${FX_V3_CANONICAL_BASE_URL}current.json`,
          v3CurrentUrlDescription:
            'current pointer；解析後指向 v3 release manifest，不是匯率資料本體。',
          v3ContractUrl: 'https://app.haotool.org/ratewise/api/v3/contract.schema.json',
          v3Availability: FX_V3_AVAILABILITY,
          canonicalFields: {
            current: `${CDN_BASE_URL}/v3/current.json`,
            quote: 'ProviderSnapshot.quotes[]',
            direction: 'fromCurrency → toCurrency',
            rate: 'decimal string: target units per 1 fromCurrency',
            hash: 'SHA-256 over final UTF-8 bytes',
          },
        }
      : {}),
    rateFieldPath: `details.${fromCode}`,
    source: FX_PROVIDER_OPEN_DATA_NAMES.bot,
    sourceUrl: FX_BANK_SOURCE_URL,
    updateFrequency: 'every 5 minutes',
    rateTypes: RATE_TYPE_DESCRIPTIONS,
    rateModes: RATE_MODE_STRATEGIES,
    note: FX_V3_PUBLIC
      ? 'v3 以 fromCurrency → toCurrency 定義方向，rate 為每 1 單位來源幣可取得的目標幣數量；legacy sell/buy 僅供相容讀取。'
      : '賣出（sell）= 銀行賣給你外幣的價格，即你拿台幣換外幣看此價；買入（buy）= 銀行收你外幣的價格，即你拿外幣換台幣看此價。若要與 App 顯示一致，請依 rateModes 選取對應欄位。',
    disclaimer: '匯率僅供參考，實際交易請以金融機構公告為準。',
  };

  writeFileSync(resolve(pairsDir, `${slug}.json`), JSON.stringify(pairJson, null, 2) + '\n');
  count++;
}

console.log(`✅ api/pairs/ generated: ${count} pair JSON files`);
