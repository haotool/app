/**
 * 明洞換匯所（MoneyBox）匯率抓取腳本
 * 資料來源: https://user-api.m-box.com/api/user/assets/{branch}（2026-12 換網域，見 docs/dev/050 §10 R3）
 * 更新頻率: 每 4 小時（fx-scheduler Cloudflare Cron 主觸發，GitHub cron 備援，見 .github/workflows/update-moneybox-rates.yml）
 */

import { parseSourceRate, parseSourceJson, sourcePublishedAt } from './lib/source-quotes.mjs';
import { writeFileSync, mkdirSync, readFileSync } from 'fs';
import { dirname, isAbsolute, join } from 'path';
import { fileURLToPath } from 'url';
import {
  API_SEMANTICS_SCHEMA_VERSION,
  enrichExchangeShopRatesPayload,
} from '../apps/ratewise/src/config/api-semantics-v2.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// 設定檔案路徑
const REPO_ROOT = join(__dirname, '..');
const OUTPUT_DIR = process.env.FX_DATA_ROOT || join(REPO_ROOT, 'public', 'rates');
const OUTPUT_FILE = join(OUTPUT_DIR, 'providers', 'moneybox', 'latest.json');

const MAX_RETRIES = 3;
const BASE_DELAY_MS = 1000;
const MAX_DELAY_MS = 5000;
const FETCH_TIMEOUT_MS = 10000;
const RATE_QUOTE_FIELDS = ['base', 'buy', 'sell', 'spbuy', 'spsell'];

// 數值熔斷：MoneyBox 正常回傳十餘種幣別；低於 5 視為來源資料異常。
const MIN_CURRENCY_COUNT = 5;
// TWD.sell 合理區間（KRW/TWD）：近年匯率約 40-50（目前 ~45.9），30-70 已含大幅波動緩衝；
// 超出區間多半是 API 欄位錯位或單位改變，拒寫。
const TWD_SELL_MIN = 30;
const TWD_SELL_MAX = 70;
// 突變熔斷預設閾值：TWD.sell 單次變動超過 15% 視為垃圾資料（可由 env 覆寫）。
const DEFAULT_MUTATION_THRESHOLD = 0.15;
// 上游停供 sell 報價的偵測門檻：健康狀態下 20 種幣別全數帶正的 sell。
// 2026-08-22 起上游對 18/20 幣別回傳 "0.0000"（parseFloat 後經 `|| null` 轉成 null）。
// 若只靠 TWD.sell 檢查，錯誤訊息會誤導成「TWD 單一幣別數值異常」，讓後續除錯往錯的方向查。
const SELL_QUOTE_MIN_RATIO = 0.5;
const PUBLISHED_AT_FUTURE_SKEW_MS = 2 * 60 * 1000;
const PUBLISHED_AT_RESPONSE_TIME_MS = 5 * 1000;
const PUBLISHED_AT_BACKWARD_TOLERANCE_MS = 60 * 1000;

class AbortError extends Error {
  constructor(message) {
    super(message);
    this.name = 'AbortError';
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// MoneyBox 公開 API（官網分店頁自身使用的端點）。
// 2026-12 換網域：moneybox-exchange.com 全站 301 至 global.m-box.com，報價改由分店 assets 端點提供。
// 分店 ID 用官方 slug，須與 apps/shared/fx 的 MONEYBOX_DEFAULT_BRANCH_ID 一致。
export const MONEYBOX_BRANCH_ID = 'myeongdong-main';
export const MONEYBOX_API_URL = `https://user-api.m-box.com/api/user/assets/${MONEYBOX_BRANCH_ID}`;
const MONEYBOX_SOURCE_URL = `https://m-box.com/branch/${MONEYBOX_BRANCH_ID}`;

// assets 有三組報價，只發布 exchangeRates（docs/dev/050 §10 R3 取證）：
// - exchangeRates：等於官網「今日匯率」牌價，reservationExchangeRates 與其逐值相同 → 臨櫃現金牌價
// - onlineExchangeRates：分店頁註明「線上申請匯率，可能與現場不同」→ 另一方案，暫不發布
const COUNTER_RATE_SET = 'exchangeRates';

// 新舊 API 的 buy/sell 語意**相反**：新 buyRate ≡ 舊 sell、新 sellRate ≡ 舊 buy。
// 以官網買入/賣出欄位對照與價差方向三重驗證（PRD 049 §2.2）。
// 照字面把 sell 對到 sellRate 會取到價差的錯誤那一側。
const NEW_TO_LEGACY_FIELD = Object.freeze({ sell: 'buyRate', buy: 'sellRate' });

// 舊 API 對小面額幣別採每 100 單位報價，新 API 一律每 1 單位。
// 維持既有 per-100 慣例以保歷史資料連續（PRD 049 §2.3 / §4.1 軌道 A）。
const PER_100_CURRENCIES = Object.freeze(new Set(['JPY', 'IDR', 'VND']));

function writeCurrentFetchSnapshot(ratesData) {
  const output = process.env.MONEYBOX_FETCH_OUTPUT_FILE;
  if (!output) return;

  const outputFile = isAbsolute(output) ? output : join(REPO_ROOT, output);
  mkdirSync(dirname(outputFile), { recursive: true });
  writeFileSync(outputFile, JSON.stringify(ratesData, null, 2), 'utf8');
  console.log(`🧾 Current fetch snapshot saved: ${outputFile}`);
}

/** v3 不把回應生成時間當成牌告時間。 */
export function guardPublishedAt(value, fetchedAt, previousAcceptedAt = null) {
  const parsed = safeSourcePublishedAt(value);
  const fetched = Date.parse(fetchedAt);
  if (parsed === null || !Number.isFinite(fetched)) return { value: null, status: 'unknown' };
  const published = Date.parse(parsed);
  if (published > fetched + PUBLISHED_AT_FUTURE_SKEW_MS) return { value: null, status: 'unknown' };
  if (Math.abs(published - fetched) <= PUBLISHED_AT_RESPONSE_TIME_MS)
    return { value: null, status: 'unknown' };
  const previous = previousAcceptedAt === null ? NaN : Date.parse(previousAcceptedAt);
  if (Number.isFinite(previous) && published < previous - PUBLISHED_AT_BACKWARD_TOLERANCE_MS)
    return { value: null, status: 'unknown' };
  return { value: parsed, status: 'known' };
}

/**
 * 判斷錯誤是否可重試
 */
function isRetryableError(error) {
  if (error instanceof TypeError || error.name === 'TimeoutError') {
    return true;
  }

  const retryableStatusCodes = [408, 429, 500, 502, 503, 504];
  return retryableStatusCodes.includes(error.status);
}

/**
 * 二進位浮點防護：`8.72 * 100` 得 `872.0000000000001`、`(42.15+42.3)/2` 得
 * `42.224999999999994`。上游原本直接提供這些值且乾淨，換算後若不收斂會使公開產物
 * 出現浮點雜訊。此處以輸入位數推導輸出位數；完整 decimal 算術遷移見 PRD 049 §18.4（PR 2）。
 */
function countDecimals(value) {
  const text = String(value);
  const dot = text.indexOf('.');
  return dot === -1 ? 0 : text.length - dot - 1;
}

function roundTo(value, decimals) {
  return Number(value.toFixed(Math.max(0, Math.min(12, decimals))));
}

/** 將上游每 1 單位報價還原為既有的 per-100 慣例（僅 JPY/IDR/VND）。 */
function toLegacyQuoteUnit(code, value) {
  if (value === null) return null;
  if (!PER_100_CURRENCIES.has(code)) return value;
  // ×100 使小數點左移兩位，故輸出位數為輸入位數減 2
  return roundTo(value * 100, countDecimals(value) - 2);
}

/** 兩側牌告價的算術中點；位數取兩者較多者加 1，避免除以 2 產生無盡尾數。 */
function deriveMidpoint(buy, sell) {
  if (buy === null || sell === null) return null;
  return roundTo((buy + sell) / 2, Math.max(countDecimals(buy), countDecimals(sell)) + 1);
}

/**
 * 將新 API 的一列轉為既有 legacy 欄位結構。
 *
 * 新 API 每列僅 `currencyCode` / `buyRate` / `sellRate`，無 base 與 spbuy/spsell：
 * - `base` 改由兩側牌告價的算術中點推導（上游不再提供市場參考價）
 * - `spbuy` / `spsell` 上游已無此概念，一律 null——不得以其他欄位推導填補
 */
function mapUpstreamRow(item) {
  const code = typeof item?.currencyCode === 'string' ? item.currencyCode.trim() : '';
  if (!code) return null;

  const readRate = (field) => {
    // 不可解析欄位視為未報價（與 main 一樣不中止整批）；不截斷 `1junk` 這類壞值成有效價格。
    let raw = null;
    try {
      raw = parseSourceRate(item?.[field]);
    } catch {
      raw = null;
    }
    const parsed = raw === null ? null : Number(raw);
    // 0 與非有限值皆視為「上游未報價」，交由熔斷判定，不可當成有效匯率
    return Number.isFinite(parsed) && parsed > 0 ? toLegacyQuoteUnit(code, parsed) : null;
  };

  const sell = readRate(NEW_TO_LEGACY_FIELD.sell);
  const buy = readRate(NEW_TO_LEGACY_FIELD.buy);

  return [
    code,
    {
      currency: code,
      base: deriveMidpoint(buy, sell),
      buy,
      sell,
      spbuy: null,
      spsell: null,
    },
  ];
}

/**
 * 取出臨櫃牌價列。excludedFrom* 的買賣視角未經驗證，任一為 true 時兩側皆視為未報價，
 * 寧可缺值也不發布方向可能錯誤的報價。sameDayPickupUnavailable 是取現限制，不影響價格。
 */
export function counterRows(payload) {
  const branch = payload?.data;
  if (branch?.code !== MONEYBOX_BRANCH_ID) {
    throw new AbortError(
      `MoneyBox branch mismatch: expected ${MONEYBOX_BRANCH_ID}, got ${branch?.code}`,
    );
  }
  const rows = branch[COUNTER_RATE_SET];
  if (!Array.isArray(rows)) return rows;
  return rows.map((row) =>
    row?.excludedFromPurchase === true || row?.excludedFromSale === true
      ? { ...row, buyRate: null, sellRate: null }
      : row,
  );
}

/**
 * v3 來源原文（sourceQuotes）：幣別代碼非 ISO 三碼或欄位不可解析時只跳過該列並警示，
 * 不得中止 v2 latest 更新（與 main 的逐列容錯一致）。
 */
function buildSourceQuotes(upstreamRows) {
  const entries = [];
  for (const row of upstreamRows) {
    const code = typeof row?.currencyCode === 'string' ? row.currencyCode.trim() : '';
    try {
      if (!/^[A-Z]{3}$/.test(code)) throw new Error('Invalid currency code');
      entries.push([
        code,
        { buy: parseSourceRate(row.buyRate), sell: parseSourceRate(row.sellRate), unitAmount: '1' },
      ]);
    } catch (error) {
      console.warn(`⚠️ Skipping MoneyBox source row ${code || '(no code)'}: ${error.message}`);
    }
  }
  return Object.fromEntries(entries);
}

/** 發布時間缺時區或不可解析時記為未知（null），不中止 v2 更新。 */
function safeSourcePublishedAt(value) {
  try {
    return sourcePublishedAt(value);
  } catch (error) {
    console.warn(`⚠️ MoneyBox publishedAt ignored: ${error.message}`);
    return null;
  }
}

/**
 * 從 MoneyBox API 抓取所有貨幣匯率（帶重試機制）
 * 回應格式：{ success: true, data: { code, exchangeRates: [{ currencyCode, buyRate, sellRate, excludedFrom* }] } }
 * 上游不提供牌價發布時間，sourcePublishedAt 一律 null（新鮮度標 unknown，不以擷取時間冒充）。
 *
 * 欄位對應（**語意相反，勿照字面對接**）：
 * - legacy `sell` ← 上游 `buyRate`（換匯所買入外幣＝旅客持外幣換 KRW 的到手匯率）
 * - legacy `buy`  ← 上游 `sellRate`（換匯所賣出外幣）
 *
 * 對台灣旅客而言：持 TWD 現金換 KRW，適用 sell 欄位（42.15 表示 1 TWD 可換 42.15 KRW）
 */
async function fetchMoneyBoxRates() {
  console.log('🔄 Fetching exchange rates from MoneyBox (明洞換匯所)...');

  const attempts = MAX_RETRIES + 1;

  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      if (attempt > 1) {
        console.log(`   Attempt ${attempt}...`);
      }

      const response = await fetch(MONEYBOX_API_URL, {
        redirect: 'manual',
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        headers: {
          'User-Agent': 'RateWise-Bot/1.0',
          Accept: 'application/json',
          'cache-control': 'no-cache',
        },
      });

      if (response.status >= 300 && response.status < 400) {
        await response.body?.cancel();
        throw new AbortError(`MoneyBox quote feed redirected (HTTP ${response.status})`);
      }

      if (!response.ok) {
        const error = new Error(`HTTP ${response.status}: ${response.statusText}`);
        error.status = response.status;
        await response.body?.cancel();
        throw error;
      }

      const contentType = response.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase();
      if (!contentType || (contentType !== 'application/json' && !contentType.endsWith('+json'))) {
        await response.body?.cancel();
        throw new AbortError(
          `MoneyBox quote feed returned ${contentType || 'no type'} instead of JSON`,
        );
      }

      const body = await response.text();
      let data;
      try {
        data = parseSourceJson(body);
      } catch {
        throw new AbortError('MoneyBox quote feed returned malformed JSON');
      }
      const upstreamRows = counterRows(data);

      if (data?.success !== true || !Array.isArray(upstreamRows) || upstreamRows.length === 0) {
        throw new AbortError(
          `Invalid response format: success=${data?.success}, rates length=${upstreamRows?.length ?? 0}`,
        );
      }

      // 解析所有幣別，以 currency 代碼為 key
      const rates = Object.fromEntries(upstreamRows.map(mapUpstreamRow).filter(Boolean));

      if (Object.keys(rates).length === 0) {
        throw new AbortError('No valid rates found in response');
      }

      // 確認 TWD 資料存在（主要使用貨幣）
      if (!rates.TWD) {
        throw new AbortError('TWD rate not found in response');
      }

      console.log(`✅ Successfully parsed ${Object.keys(rates).length} currencies`);
      console.log(`   TWD sell: ${rates.TWD.sell} KRW/TWD (旅客持台幣現金換韓元的到手匯率)`);

      const fetchedAt = new Date().toISOString();
      const sourceQuotes = buildSourceQuotes(upstreamRows);
      return {
        timestamp: fetchedAt,
        fetchedAt,
        sourcePublishedAt: null,
        sourceQuotes,
        updateTime: new Date().toLocaleString('zh-TW', {
          timeZone: 'Asia/Seoul',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        }),
        source: 'MoneyBox (明洞換匯所聯盟)',
        sourceUrl: MONEYBOX_SOURCE_URL,
        apiUrl: MONEYBOX_API_URL,
        base: 'KRW',
        rates,
      };
    } catch (error) {
      if (error instanceof AbortError) {
        throw error;
      }

      const retryable = isRetryableError(error);
      const isLastAttempt = attempt === attempts;

      if (!retryable || isLastAttempt) {
        console.error('❌ Failed to fetch MoneyBox rates:', error.message);
        throw error;
      }

      const exponentialDelay = Math.min(BASE_DELAY_MS * 2 ** (attempt - 1), MAX_DELAY_MS);
      const jitter = Math.random() * BASE_DELAY_MS;
      const waitTime = Math.round(exponentialDelay + jitter);
      console.warn(
        `⚠️  Attempt ${attempt} failed: ${error.message}. Retrying in ${waitTime}ms... (${attempts - attempt} retries left)`,
      );
      await sleep(waitTime);
    }
  }

  throw new Error('Failed to fetch MoneyBox rates after maximum retries');
}

/** 解析突變熔斷閾值：env RATE_MUTATION_THRESHOLD 優先，非法值回落預設 0.15。 */
function resolveMutationThreshold(env = process.env) {
  const parsed = Number.parseFloat(env.RATE_MUTATION_THRESHOLD ?? '');
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_MUTATION_THRESHOLD;
}

/**
 * 寫檔前數值熔斷（純函式）：
 * 1. 幣別數 < minCurrencyCount → 來源資料不完整，拒寫。
 * 2. TWD.sell 不在 30-70 KRW/TWD 合理區間 → 疑似欄位錯位/單位改變，拒寫。
 * 3. TWD.sell 相對舊檔變動 > mutationThreshold → 疑似垃圾資料，拒寫。
 * previousRates 為 null（首次寫入/舊檔損毀）時跳過突變檢查。
 */
function assertMoneyBoxRatesIntegrity(
  newRates,
  previousRates,
  { minCurrencyCount = MIN_CURRENCY_COUNT, mutationThreshold = resolveMutationThreshold() } = {},
) {
  const currencyCount = Object.keys(newRates ?? {}).length;
  if (currencyCount < minCurrencyCount) {
    throw new AbortError(
      `Currency count circuit breaker: parsed ${currencyCount} currencies (< ${minCurrencyCount}); refusing to write suspicious data`,
    );
  }

  // 先判上游全面停供，再判單一幣別數值——否則系統性事故會被報成 TWD 個案而誤導除錯方向。
  const quotedSellCount = Object.values(newRates ?? {}).filter(
    (rate) => typeof rate?.sell === 'number' && rate.sell > 0,
  ).length;
  if (quotedSellCount < currencyCount * SELL_QUOTE_MIN_RATIO) {
    throw new AbortError(
      `Upstream sell-quote outage: only ${quotedSellCount}/${currencyCount} currencies carry a positive sell rate ` +
        `(upstream returns "0.0000"); this is a source-side outage, not a per-currency anomaly. ` +
        `Verify ${MONEYBOX_API_URL} before touching sanity thresholds; refusing to write suspicious data`,
    );
  }

  const twdSell = newRates?.TWD?.sell;
  if (typeof twdSell !== 'number' || twdSell < TWD_SELL_MIN || twdSell > TWD_SELL_MAX) {
    throw new AbortError(
      `TWD.sell sanity circuit breaker: ${twdSell} is outside plausible range ${TWD_SELL_MIN}-${TWD_SELL_MAX} KRW/TWD; refusing to write suspicious data`,
    );
  }

  const previousTwdSell = previousRates?.TWD?.sell;
  if (typeof previousTwdSell === 'number' && previousTwdSell > 0) {
    const changeRatio = Math.abs(twdSell - previousTwdSell) / previousTwdSell;
    if (changeRatio > mutationThreshold) {
      throw new AbortError(
        `Rate mutation circuit breaker (>${(mutationThreshold * 100).toFixed(0)}%): TWD.sell ${previousTwdSell} → ${twdSell} (${(changeRatio * 100).toFixed(1)}%)`,
      );
    }
  }
}

/** 讀取既有 latest.json 的 rates；檔案不存在或損毀時回傳 null（跳過突變檢查）。 */
function readPreviousRates() {
  try {
    const oldData = JSON.parse(readFileSync(OUTPUT_FILE, 'utf8'));
    return oldData && typeof oldData.rates === 'object' ? oldData.rates : null;
  } catch {
    return null;
  }
}

function listRateChanges(oldRates = {}, newRates = {}) {
  const currencies = Array.from(
    new Set([...Object.keys(oldRates), ...Object.keys(newRates)]),
  ).sort();

  return currencies.flatMap((currency) =>
    RATE_QUOTE_FIELDS.filter(
      (field) => oldRates[currency]?.[field] !== newRates[currency]?.[field],
    ).map((field) => ({
      currency,
      field,
      oldValue: oldRates[currency]?.[field],
      newValue: newRates[currency]?.[field],
    })),
  );
}

function needsSchemaMigration() {
  try {
    const oldData = JSON.parse(readFileSync(OUTPUT_FILE, 'utf8'));
    return oldData.schemaVersion !== API_SEMANTICS_SCHEMA_VERSION;
  } catch {
    return false;
  }
}

/**
 * 從 snapshot 取得首爾掛牌日（YYYY-MM-DD）。
 * 優先用 updateTime（首爾日曆字串），否則由 UTC timestamp 換算 Asia/Seoul 日期。
 */
function extractSeoulSnapshotDate(snapshot) {
  const updateTime = snapshot?.updateTime;
  if (typeof updateTime === 'string') {
    const match = updateTime.match(/^(\d{4})\/(\d{2})\/(\d{2})/);
    if (match) {
      return `${match[1]}-${match[2]}-${match[3]}`;
    }
  }

  const timestamp = snapshot?.timestamp;
  if (typeof timestamp === 'string') {
    const parsed = new Date(timestamp);
    if (!Number.isNaN(parsed.getTime())) {
      return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Seoul',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(parsed);
    }
  }

  return null;
}

/**
 * 判斷是否刷新 latest.json：匯率有變化，或首爾掛牌日跨日（牌價不變但日期前進仍需刷新，
 * 讓 latest 與每日 history 對齊）。
 */
function shouldRefreshLatestSnapshot(oldData = {}, newData = {}) {
  const rateChanges = listRateChanges(oldData.rates, newData.rates);
  if (rateChanges.length > 0) {
    return { shouldUpdate: true, reason: 'rate-changed', rateChanges };
  }

  const oldSnapshotDate = extractSeoulSnapshotDate(oldData);
  const newSnapshotDate = extractSeoulSnapshotDate(newData);
  if (oldSnapshotDate && newSnapshotDate && oldSnapshotDate !== newSnapshotDate) {
    return {
      shouldUpdate: true,
      reason: 'date-rollover',
      oldSnapshotDate,
      newSnapshotDate,
      rateChanges,
    };
  }

  return {
    shouldUpdate: false,
    reason: 'unchanged',
    rateChanges,
    oldSnapshotDate,
    newSnapshotDate,
  };
}

function hasRateChanges(newData) {
  try {
    const oldData = JSON.parse(readFileSync(OUTPUT_FILE, 'utf8'));
    const decision = shouldRefreshLatestSnapshot(oldData, newData);

    if (decision.shouldUpdate && decision.reason === 'rate-changed') {
      console.log(
        `🔄 Rate change detected: ${decision.rateChanges.map(({ currency, field }) => `${currency}.${field}`).join(', ')}`,
      );
      for (const { currency, field, oldValue, newValue } of decision.rateChanges) {
        console.log(`   ${currency}.${field}: ${oldValue} → ${newValue}`);
      }
    } else if (decision.shouldUpdate && decision.reason === 'date-rollover') {
      console.log(
        `📅 Snapshot date rolled over: ${decision.oldSnapshotDate} → ${decision.newSnapshotDate}`,
      );
      console.log('   Refreshing latest.json to keep current snapshot aligned with daily history');
    } else {
      const currentCurrencies = Object.keys(newData.rates ?? {}).length;
      console.log('📊 Rates unchanged since last update');
      console.log(`   Last update: ${oldData.updateTime}`);
      console.log(`   Currencies checked: ${currentCurrencies}`);
    }

    return decision.shouldUpdate;
  } catch {
    console.log('📝 No previous data found, will create new file');
    return true;
  }
}

/**
 * 主函式
 */
async function main() {
  console.log('🚀 MoneyBox Exchange Rate Updater (明洞換匯所)');
  console.log('===============================================');
  console.log(`⏰ Run Time: ${new Date().toISOString()}`);
  console.log(`📍 Timezone: Asia/Seoul (UTC+9)`);
  console.log('');

  try {
    // 抓取匯率
    console.log('📡 Fetching data from MoneyBox API...');
    const ratesData = await fetchMoneyBoxRates();

    // 寫檔前數值熔斷：幣別數不足、TWD.sell 超出合理區間或突變超閾值時拒寫垃圾資料。
    assertMoneyBoxRatesIntegrity(ratesData.rates, readPreviousRates());

    writeCurrentFetchSnapshot(ratesData);

    // 檢查是否有變化
    console.log('🔍 Checking for rate changes...');
    const hasChanges = hasRateChanges(ratesData);
    const schemaMigrationNeeded = needsSchemaMigration();

    // 牌價未變不改寫 latest.json：避免每輪 commit 與 CDN purge（成功檢查時間不落盤）。
    if (!hasChanges && !schemaMigrationNeeded) {
      console.log('ℹ️  No rate changes detected, skipping update');
      return;
    }

    if (schemaMigrationNeeded && !hasChanges) {
      console.log(
        `🔄 Schema migration needed: latest.json lacks schemaVersion ${API_SEMANTICS_SCHEMA_VERSION}`,
      );
    }

    console.log('✨ Rate or schema changes detected!');
    console.log('');

    // 確保目錄存在
    mkdirSync(dirname(OUTPUT_FILE), { recursive: true });

    const enrichedRatesData = enrichExchangeShopRatesPayload(ratesData);

    writeFileSync(OUTPUT_FILE, JSON.stringify(enrichedRatesData, null, 2), 'utf8');

    const twdRate = enrichedRatesData.rates.TWD;
    console.log('✅ Successfully saved new rates');
    console.log('===============================================');
    console.log(`📁 Output: ${OUTPUT_FILE}`);
    console.log(`📊 Currencies: ${Object.keys(ratesData.rates).length}`);
    console.log(`⏰ Seoul Time: ${ratesData.updateTime}`);
    console.log(`🌐 UTC Timestamp: ${ratesData.timestamp}`);
    console.log('');
    console.log('💱 TWD Rates at MoneyBox:');
    console.log(`  Base (中間牌告): ${twdRate.base} KRW/TWD`);
    console.log(`  Buy  (店家賣出台幣，legacy buy): ${twdRate.buy} KRW/TWD`);
    console.log(`  Sell (旅客持 TWD 換 KRW 到手): ${twdRate.sell} KRW/TWD`);
    console.log(`  SP Buy  (高額買入): ${twdRate.spbuy} KRW/TWD`);
    console.log(`  SP Sell (高額賣出): ${twdRate.spsell} KRW/TWD`);
    console.log('');
    console.log('🎯 Next Steps:');
    console.log('  1. GitHub Actions will commit this file');
    console.log('  2. Changes will be pushed to data branch');
    console.log('  3. jsdelivr CDN will sync (may take 1-5 minutes)');
    console.log('  4. SEO rate examples will use updated MoneyBox rate');
  } catch (error) {
    console.error('===============================================');
    console.error('❌ Update Failed');
    console.error('===============================================');
    console.error(`Error: ${error.message}`);
    console.error(`Stack: ${error.stack}`);
    console.error('');
    console.error('💡 Troubleshooting:');
    console.error(`  1. Check MoneyBox quote feed: ${MONEYBOX_API_URL}`);
    console.error('  2. Verify network connectivity');
    console.error('  3. Check API response format changes');
    process.exit(1);
  }
}

// 執行主函式
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export { fetchMoneyBoxRates };
export { listRateChanges };
export { needsSchemaMigration };
export { extractSeoulSnapshotDate, shouldRefreshLatestSnapshot };
export { assertMoneyBoxRatesIntegrity, resolveMutationThreshold };
export { mapUpstreamRow, toLegacyQuoteUnit, deriveMidpoint };
