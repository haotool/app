/**
 * 台灣銀行牌告匯率抓取腳本
 * 排程使用官網牌告頁的 CSV 下載功能（fetch-bank-board.sh）。
 * CSV_INPUT_FILE 也可直接提供原版 ExchangeRate@YYYYMMDDHHmm.csv。
 * 未指定檔案時保留直接下載模式，遇到 HTML 或拒絕回應就回報失敗。
 */

import { writeFileSync, mkdirSync, readFileSync, existsSync } from 'fs';
import { basename, dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { parseSourceRate } from './lib/source-quotes.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// 設定檔案路徑
const REPO_ROOT = join(__dirname, '..');
const OUTPUT_DIR = process.env.FX_DATA_ROOT || join(REPO_ROOT, 'public', 'rates');
const OUTPUT_FILE = join(OUTPUT_DIR, 'latest.json');

const MAX_RETRIES = 3;
const BASE_DELAY_MS = 1000;
const MAX_DELAY_MS = 5000;

// 數值熔斷：CURRENCY_MAP 19 幣、正常 17 幣有現金賣出；低於 15 視為來源資料異常。
const MIN_CURRENCY_COUNT = 15;
// 突變熔斷預設閾值：單日匯率變動超過 15% 視為垃圾資料（可由 env 覆寫）。
const DEFAULT_MUTATION_THRESHOLD = 0.15;

class AbortError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'AbortError';
    this.status = status;
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// 台灣銀行 CSV API
const TAIWAN_BANK_CSV_URL = 'https://rate.bot.com.tw/xrt/flcsv/0/day';

// 瀏覽器 fallback 產出的 CSV 檔（設定時跳過網路，直接解析檔案內容）。
const CSV_INPUT_FILE = process.env.CSV_INPUT_FILE || '';

/** 台銀 bot challenge 頁特徵：HTML 文件 + Challenge Validation 標題。 */
function looksLikeBotChallenge(text) {
  return text.trimStart().startsWith('<!DOCTYPE html') || text.includes('Challenge Validation');
}

// 貨幣代碼對應表（台銀使用的代碼）
const CURRENCY_MAP = {
  USD: { name: '美金', code: 'USD' },
  HKD: { name: '港幣', code: 'HKD' },
  GBP: { name: '英鎊', code: 'GBP' },
  AUD: { name: '澳幣', code: 'AUD' },
  CAD: { name: '加拿大幣', code: 'CAD' },
  SGD: { name: '新加坡幣', code: 'SGD' },
  CHF: { name: '瑞士法郎', code: 'CHF' },
  JPY: { name: '日圓', code: 'JPY' },
  ZAR: { name: '南非幣', code: 'ZAR' },
  SEK: { name: '瑞典幣', code: 'SEK' },
  NZD: { name: '紐元', code: 'NZD' },
  THB: { name: '泰銖', code: 'THB' },
  PHP: { name: '菲律賓披索', code: 'PHP' },
  IDR: { name: '印尼幣', code: 'IDR' },
  EUR: { name: '歐元', code: 'EUR' },
  KRW: { name: '韓元', code: 'KRW' },
  VND: { name: '越南盾', code: 'VND' },
  MYR: { name: '馬來幣', code: 'MYR' },
  CNY: { name: '人民幣', code: 'CNY' },
};

/**
 * 解析台灣銀行 CSV 格式
 * CSV 結構：
 * - columns[0]: 幣別代碼 (USD, EUR, etc.)
 * - columns[2]: 現金買入
 * - columns[3]: 即期買入
 * - columns[12]: 現金賣出
 * - columns[13]: 即期賣出
 */
function parseTaiwanBankCSV(csvText, { strict = false } = {}) {
  const lines = csvText.trim().split('\n');

  // 跳過標題列
  const dataLines = lines.slice(1);

  const rates = {};
  const details = {};
  const sourceQuotes = {};

  for (const line of dataLines) {
    // 移除 BOM 和處理特殊字符
    const cleanLine = line.replace(/^\uFEFF/, '');
    const columns = cleanLine.split(',');

    if (columns.length < 14) continue;

    const currencyCode = columns[0].trim();

    // 只處理我們定義的貨幣
    if (!CURRENCY_MAP[currencyCode]) continue;

    // 解析匯率
    // 逐欄容錯（與 main 的 parseFloat→NaN→null 一致）：壞欄位記為 null 並警示，幣別照常保留；
    // 不把 `31x` 這類壞值截斷成有效價格。
    const field = (index, label) => {
      try {
        return parseSourceRate(columns[index]);
      } catch (error) {
        if (strict) throw new AbortError(`Invalid Taiwan Bank price: ${currencyCode} ${label}`);
        console.warn(`⚠️ Taiwan Bank ${currencyCode} ${label} ignored: ${error.message}`);
        return null;
      }
    };
    const raw = {
      cash: { buy: field(2, 'cash.buy'), sell: field(12, 'cash.sell') },
      spot: { buy: field(3, 'spot.buy'), sell: field(13, 'spot.sell') },
    };
    const cashBuy = raw.cash.buy === null ? null : Number(raw.cash.buy);
    const spotBuy = raw.spot.buy === null ? null : Number(raw.spot.buy);
    const cashSell = raw.cash.sell === null ? null : Number(raw.cash.sell);
    const spotSell = raw.spot.sell === null ? null : Number(raw.spot.sell);

    // 使用現金賣出作為主要匯率
    const mainRate = cashSell;

    // 跳過無效資料 (有些貨幣沒有現金賣出價, e.g. ZAR, SEK)
    // 0 保留於 sourceQuotes（v3 標為 suppressed），v2 rates/details 與 main 一樣視為無報價。
    if ([cashBuy, spotBuy, cashSell, spotSell].every((value) => !value)) continue;
    sourceQuotes[currencyCode] = raw;

    // 儲存主要匯率（現金賣出）
    if (mainRate) rates[currencyCode] = mainRate;

    // 儲存詳細資料
    details[currencyCode] = {
      name: CURRENCY_MAP[currencyCode].name,
      spot: {
        buy: isNaN(spotBuy) || spotBuy === 0 ? null : spotBuy,
        sell: isNaN(spotSell) || spotSell === 0 ? null : spotSell,
      },
      cash: {
        buy: isNaN(cashBuy) || cashBuy === 0 ? null : cashBuy,
        sell: isNaN(cashSell) || cashSell === 0 ? null : cashSell,
      },
    };
  }

  return { rates, details, sourceQuotes };
}

/**
 * 判斷錯誤是否可重試
 * @param {Error} error - 錯誤物件
 * @returns {boolean} - 是否應該重試
 */
function isRetryableError(error) {
  // 網路錯誤 (TypeError from fetch)
  if (error instanceof TypeError) {
    return true;
  }

  // HTTP 錯誤碼分類
  const retryableStatusCodes = [
    408, // Request Timeout
    429, // Too Many Requests
    500, // Internal Server Error
    502, // Bad Gateway
    503, // Service Unavailable
    504, // Gateway Timeout
  ];

  // 檢查錯誤訊息中的狀態碼
  const statusMatch = error.message.match(/HTTP (\d+):/);
  if (statusMatch) {
    const status = parseInt(statusMatch[1], 10);
    return retryableStatusCodes.includes(status);
  }

  return false;
}

/**
 * 台銀牌告掛牌時間：CSV 回應的 Content-Disposition 檔名 `ExchangeRate@YYYYMMDDHHmm.csv`
 * 與牌告頁「牌價最新掛牌時間」一致（臺北時間）。無法可靠解析時回傳 null，
 * 不以 updateTime／fetchedAt 回填（PRD §11 #3）。
 */
function parseBoardPublishedAt(contentDisposition, now = new Date()) {
  const match = /ExchangeRate@(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})\.csv/.exec(
    contentDisposition ?? '',
  );
  if (!match) return null;
  const [, year, month, day, hour, minute] = match;
  const published = new Date(`${year}-${month}-${day}T${hour}:${minute}:00+08:00`);
  if (!Number.isFinite(published.getTime())) return null;
  // 拒絕溢位日期（如 2 月 30 日）與明顯晚於擷取時間的值。
  const taipei = new Date(published.getTime() + 8 * 3600_000).toISOString();
  if (taipei.slice(0, 16) !== `${year}-${month}-${day}T${hour}:${minute}`) return null;
  // 合理視窗：不晚於擷取後 10 分鐘、不早於擷取前 30 天。長假（如春節）舊牌告是過期訊號而非壞值，
  // 須保留讓新鮮度判為 stale；超過 30 天才視為檔名異常。
  if (published.getTime() > now.getTime() + 10 * 60_000) return null;
  if (published.getTime() < now.getTime() - 30 * 86_400_000) return null;
  return published.toISOString();
}

/** 由解析結果組出 latest.json payload（網路與檔案模式共用）。 */
function buildRatesPayload(rates, details, sourceQuotes, sourcePublishedAt = null) {
  const fetchedAt = new Date().toISOString();
  return {
    timestamp: fetchedAt,
    fetchedAt,
    // 不輸出 lastSuccessfulCheckAt：牌價未變時不改寫 latest.json，該值會停在上次變動時而誤導；
    // 「最後成功檢查」由 v3 manifest provider 層（publish-fx-release.mjs）記錄。
    sourcePublishedAt,
    sourceQuotes,
    updateTime: new Date().toLocaleString('zh-TW', {
      timeZone: 'Asia/Taipei',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }),
    source: 'Taiwan Bank (臺灣銀行牌告匯率)',
    sourceUrl: 'https://rate.bot.com.tw/xrt',
    base: 'TWD',
    rates,
    details,
  };
}

/**
 * 從台灣銀行抓取匯率 (帶重試機制)
 */
async function fetchTaiwanBankRates() {
  // 檔案模式：CSV 已由瀏覽器 fallback 取得，直接解析。
  if (CSV_INPUT_FILE) {
    console.log(`📄 Parsing CSV from file: ${CSV_INPUT_FILE}`);
    const csvText = readFileSync(CSV_INPUT_FILE, 'utf8');

    if (looksLikeBotChallenge(csvText)) {
      throw new AbortError('CSV input file contains bot challenge HTML, not rate data');
    }

    const { rates, details, sourceQuotes } = parseTaiwanBankCSV(csvText, { strict: true });
    if (Object.keys(rates).length === 0) {
      throw new AbortError('No valid rates found in CSV input file');
    }

    console.log(`✅ Successfully parsed ${Object.keys(rates).length} currencies (file mode)`);
    // 瀏覽器 fallback 另存 CSV 回應的 Content-Disposition（見 fetch-taiwan-bank-rates-browser.mjs）。
    const dispositionFile = `${process.env.CSV_INPUT_FILE}.content-disposition`;
    const filename = basename(CSV_INPUT_FILE);
    const disposition = existsSync(dispositionFile)
      ? readFileSync(dispositionFile, 'utf8')
      : /^ExchangeRate@\d{12}\.csv$/.test(filename)
        ? filename
        : null;
    return buildRatesPayload(rates, details, sourceQuotes, parseBoardPublishedAt(disposition));
  }

  console.log('🔄 Fetching exchange rates from Taiwan Bank...');

  const attempts = MAX_RETRIES + 1;

  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      if (attempt > 1) {
        console.log(`   Attempt ${attempt}...`);
      }

      const response = await fetch(TAIWAN_BANK_CSV_URL, {
        headers: {
          'cache-control': 'no-cache',
          pragma: 'no-cache',
        },
      });

      if (!response.ok) {
        const error = new Error(`HTTP ${response.status}: ${response.statusText}`);
        error.status = response.status;

        const isClientError = response.status >= 400 && response.status < 500;
        const retryableClientError = response.status === 408 || response.status === 429;

        if (isClientError && !retryableClientError) {
          throw new AbortError(error.message, response.status);
        }

        throw error;
      }

      const csvText = await response.text();

      // HTML 不能用作牌告。
      if (looksLikeBotChallenge(csvText)) {
        throw new AbortError('Blocked by Taiwan Bank bot challenge (HTML challenge page returned)');
      }

      const { rates, details, sourceQuotes } = parseTaiwanBankCSV(csvText, { strict: true });

      if (Object.keys(rates).length === 0) {
        throw new AbortError('No valid rates found in CSV');
      }

      console.log(`✅ Successfully parsed ${Object.keys(rates).length} currencies`);

      return buildRatesPayload(
        rates,
        details,
        sourceQuotes,
        parseBoardPublishedAt(response.headers.get('content-disposition')),
      );
    } catch (error) {
      if (error instanceof AbortError) {
        throw error;
      }

      const retryable = isRetryableError(error);
      const isLastAttempt = attempt === attempts;

      if (!retryable || isLastAttempt) {
        console.error('❌ Failed to fetch Taiwan Bank rates:', error.message);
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

  throw new Error('Failed to fetch Taiwan Bank rates after maximum retries');
}

/** 解析突變熔斷閾值：env RATE_MUTATION_THRESHOLD 優先，非法值回落預設 0.15。 */
function resolveMutationThreshold(env = process.env) {
  const parsed = Number.parseFloat(env.RATE_MUTATION_THRESHOLD ?? '');
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_MUTATION_THRESHOLD;
}

/**
 * 寫檔前數值熔斷（純函式，網路與 CSV 檔案模式共用）：
 * 1. 幣別數 < minCurrencyCount → 來源資料不完整，拒寫。
 * 2. 任一共同幣別相對舊檔變動 > mutationThreshold → 疑似垃圾資料，拒寫並列出異常幣別。
 * previousRates 為 null（首次寫入/舊檔損毀）時跳過突變檢查。
 */
function assertRatesIntegrity(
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

  for (const [currency, value] of Object.entries(newRates)) {
    if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
      throw new AbortError(`Invalid rate for ${currency}`);
    }
  }
  if (!previousRates) return;

  const mutations = [];
  for (const [currency, oldValue] of Object.entries(previousRates)) {
    const newValue = newRates[currency];
    if (typeof oldValue !== 'number' || typeof newValue !== 'number' || oldValue <= 0) continue;
    const changeRatio = Math.abs(newValue - oldValue) / oldValue;
    if (changeRatio > mutationThreshold) {
      mutations.push(`${currency}: ${oldValue} → ${newValue} (${(changeRatio * 100).toFixed(1)}%)`);
    }
  }

  if (mutations.length > 0) {
    throw new AbortError(
      `Rate mutation circuit breaker (>${(mutationThreshold * 100).toFixed(0)}%): ${mutations.join('; ')}`,
    );
  }
}

/** 讀取既有 latest.json 的 rates；檔案不存在或損毀時回傳 null（跳過突變檢查）。 */
function readPreviousBoard() {
  try {
    const oldData = JSON.parse(readFileSync(OUTPUT_FILE, 'utf8'));
    return oldData && typeof oldData.rates === 'object' ? oldData : null;
  } catch {
    return null;
  }
}

// 只比較同一種牌價；空白與 0 停報維持既有解析規則，不當成暴跌。
function assertBoardIntegrity(next, previous, observedAt = undefined) {
  const published = Date.parse(next.sourcePublishedAt);
  if (
    (process.env.REQUIRE_BANK_TIME === '1' || previous?.sourcePublishedAt || observedAt) &&
    (!Number.isFinite(published) ||
      published < Date.parse(previous?.sourcePublishedAt) ||
      (observedAt && !(published >= Date.parse(observedAt))))
  ) {
    throw new AbortError('Missing or regressed Taiwan Bank publication time');
  }
  const threshold = resolveMutationThreshold();
  for (const [code, detail] of Object.entries(next.details)) {
    for (const market of ['cash', 'spot'])
      for (const side of ['buy', 'sell']) {
        const value = detail[market][side];
        const prior = previous?.details?.[code]?.[market]?.[side];
        if (value !== null && prior > 0 && Math.abs(value - prior) / prior > threshold)
          throw new AbortError(`Rate mutation: ${code} ${market}.${side} ${prior} → ${value}`);
      }
  }
}

/**
 * 檢查匯率是否有變化
 */
function hasRateChanges(newData, previousData = undefined) {
  try {
    const oldData = previousData ?? JSON.parse(readFileSync(OUTPUT_FILE, 'utf8'));

    // 比較匯率資料
    // 與 main 相同只比較牌價數值（rates／details）；掛牌時間變動不觸發改寫、commit 與 purge。
    const oldRatesStr = JSON.stringify([oldData.rates, oldData.details]);
    const newRatesStr = JSON.stringify([newData.rates, newData.details]);

    const hasChanges = oldRatesStr !== newRatesStr;

    if (hasChanges) {
      console.log('🔄 Rate changes detected:');
      // 找出變化的貨幣
      const changedCurrencies = [];
      for (const currency in newData.rates) {
        if (oldData.rates[currency] !== newData.rates[currency]) {
          changedCurrencies.push(
            `  ${currency}: ${oldData.rates[currency]} → ${newData.rates[currency]}`,
          );
        }
      }
      if (changedCurrencies.length > 0) {
        console.log(changedCurrencies.join('\n'));
      }
    } else {
      console.log('📊 Rates unchanged since last update');
      console.log(`   Last update: ${oldData.updateTime}`);
    }

    return hasChanges;
  } catch (error) {
    // 檔案不存在或無法讀取，視為有變化
    console.log('📝 No previous data found, will create new file');
    return true;
  }
}

/**
 * 主函式
 */
async function main() {
  console.log('🚀 Taiwan Bank Exchange Rate Updater');
  console.log('=====================================');
  console.log(`⏰ Run Time: ${new Date().toISOString()}`);
  console.log(`📍 Timezone: Asia/Taipei (UTC+8)`);
  console.log('');

  try {
    // 抓取匯率
    console.log('📡 Fetching data from Taiwan Bank...');
    const ratesData = await fetchTaiwanBankRates();

    // 寫檔前數值熔斷：幣別數不足或匯率突變超閾值時拒寫垃圾資料。
    const previous = readPreviousBoard();
    assertRatesIntegrity(ratesData.rates, previous?.rates);
    assertBoardIntegrity(ratesData, previous, process.env.BANK_LAST_OBSERVED_AT);
    if (process.env.BANK_TIME_FILE && ratesData.sourcePublishedAt)
      writeFileSync(process.env.BANK_TIME_FILE, ratesData.sourcePublishedAt, 'utf8');
    console.log(`Board published at: ${ratesData.sourcePublishedAt ?? 'unknown'}`);

    // 檢查是否有變化
    console.log('🔍 Checking for rate changes...');
    const hasChanges = hasRateChanges(ratesData, previous ?? undefined);

    // 牌價未變不改寫 latest.json：避免每輪 commit 與 CDN purge（成功檢查時間不落盤）。
    if (!hasChanges) {
      console.log('ℹ️  No rate changes detected, skipping update');
      console.log('📊 Current rates are still valid');
      return;
    }

    console.log('✨ Rate changes detected!');
    console.log('');

    // 確保目錄存在
    mkdirSync(OUTPUT_DIR, { recursive: true });

    // 寫入檔案
    writeFileSync(OUTPUT_FILE, JSON.stringify(ratesData, null, 2), 'utf8');

    console.log('✅ Successfully saved new rates');
    console.log('=====================================');
    console.log(`📁 Output: ${OUTPUT_FILE}`);
    console.log(`📊 Currencies: ${Object.keys(ratesData.rates).length}`);
    console.log(`⏰ Taiwan Bank Time: ${ratesData.updateTime}`);
    console.log(`🌐 UTC Timestamp: ${ratesData.timestamp}`);
    console.log('');
    console.log('💱 Sample Rates (1 TWD = X Foreign Currency):');
    console.log(`  💵 USD: ${ratesData.rates.USD} (美金)`);
    console.log(`  💶 EUR: ${ratesData.rates.EUR} (歐元)`);
    console.log(`  💴 JPY: ${ratesData.rates.JPY} (日圓)`);
    console.log(`  💴 CNY: ${ratesData.rates.CNY} (人民幣)`);
    console.log('');
    console.log('📝 Detailed Rate Info:');
    console.log(
      `  USD Cash: Buy ${ratesData.details.USD.cash.buy}, Sell ${ratesData.details.USD.cash.sell}`,
    );
    console.log(
      `  USD Spot: Buy ${ratesData.details.USD.spot.buy}, Sell ${ratesData.details.USD.spot.sell}`,
    );
    console.log('');
    console.log('🎯 Next Steps:');
    console.log('  1. GitHub Actions will commit this file');
    console.log('  2. Verified changes are published to the data branch');
    console.log('  3. jsdelivr CDN will sync (may take 1-5 minutes)');
    console.log('  4. The v3 publisher verifies and updates the release pointer');
  } catch (error) {
    console.error('=====================================');
    console.error('❌ Update Failed');
    console.error('=====================================');
    console.error(`Error: ${error.message}`);
    console.error(`Stack: ${error.stack}`);
    console.error('');
    console.error('💡 Troubleshooting:');
    console.error('  1. Check Taiwan Bank API status: https://rate.bot.com.tw/xrt/flcsv/0/day');
    console.error('  2. Verify network connectivity');
    console.error('  3. Check CSV format changes');
    process.exit(1);
  }
}

// 執行主函式
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export {
  fetchTaiwanBankRates,
  parseTaiwanBankCSV,
  assertRatesIntegrity,
  assertBoardIntegrity,
  resolveMutationThreshold,
  hasRateChanges,
  parseBoardPublishedAt,
};
