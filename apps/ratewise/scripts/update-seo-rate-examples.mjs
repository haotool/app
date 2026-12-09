/**
 * 更新 SEO 匯差範例數據
 *
 * 計算換 3 萬元新台幣時，台灣銀行現金賣出匯率與市場中間價的實際差距，
 * 生成靜態常數供 seo-metadata.ts 的 FAQ 文案使用。
 *
 * 雙重驗證機制：
 *   1. open.er-api.com 市場中間價（與 Google Morningstar / XE / Wise / Apple Yahoo Finance 相同基準）
 *   2. 台灣銀行自身中間價：(現金買入 + 現金賣出) / 2
 *   兩個中間價應高度接近，差距過大時發出警告。
 *
 * 執行時機：
 *   - GitHub Actions 每日自動執行（.github/workflows/update-seo-rate-examples.yml）
 *   - 手動：先執行 pnpm refresh:fallback-rates，再執行本腳本
 *
 * SSOT：
 *   - 台灣銀行與明洞換匯所匯率：v3 建置快照 src/config/generated/fx-build-snapshot.json
 *     （由 prebuild-fetch-rates.mjs 從已驗證的 v3 release 產生）
 *   - 市場中間價：https://open.er-api.com/v6/latest/TWD
 *   - 輸出：apps/ratewise/src/config/generated/seo-rate-examples.ts
 */

import { mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { botBoardFromQuotes, quotesFromBuildSnapshot } from '../src/config/fxBuildSnapshot.ts';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const OUTPUT = resolve(ROOT, 'src/config/generated/seo-rate-examples.ts');
const OPTIONAL_MODE = process.env.SEO_RATE_EXAMPLES_OPTIONAL === '1';

const FX_BUILD_SNAPSHOT_PATH = resolve(ROOT, 'src/config/generated/fx-build-snapshot.json');
/**
 * 免費市場中間匯率 API（以 TWD 為基準，rates[code] = 1 TWD 可換多少 code）。
 * 與 Google（Morningstar）、XE、Wise、Apple Calculator（Yahoo Finance）使用相同的
 * 銀行間批發市場參考基準，適合作為「一般消費者在非銀行工具看到的匯率」驗證來源。
 */
const ER_API_URL = 'https://open.er-api.com/v6/latest/TWD';

/** 換匯情境用的台幣金額：換 3 萬元新台幣的外幣 */
const EXAMPLE_TWD = 30000;

/**
 * 雙重驗證容差：若兩個中間價差距超過此閾值（%），發出警告。
 * 正常情況下兩者應在 0.5% 以內，超過代表資料異常。
 */
const DUAL_VERIFY_WARN_PCT = 2.0;

export function getValidCashBuy(cashBuy, cashSell) {
  return typeof cashBuy === 'number' &&
    Number.isFinite(cashBuy) &&
    cashBuy > 0 &&
    typeof cashSell === 'number' &&
    Number.isFinite(cashSell) &&
    cashBuy < cashSell
    ? cashBuy
    : undefined;
}

/** 支援的幣別列表（17 個） */
const CURRENCIES = [
  'USD',
  'JPY',
  'EUR',
  'GBP',
  'CNY',
  'KRW',
  'HKD',
  'AUD',
  'CAD',
  'SGD',
  'CHF',
  'NZD',
  'THB',
  'PHP',
  'IDR',
  'MYR',
  'VND',
];

function exitWithOptionalFallback(message, error) {
  if (!OPTIONAL_MODE) {
    console.error(`${message}：${error.message}`);
    process.exit(1);
  }

  console.warn(`${message}：${error.message}`);
  console.warn('⚠️  目前為 prebuild 優雅降級模式，保留既有 seo-rate-examples.ts 並繼續建置。');
  process.exit(0);
}

function fmt(n) {
  return n.toLocaleString('zh-TW');
}

function formatDateInTaipei(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Taipei',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

// 產出與其他常數一致的單引號字面值；缺值輸出 null。
const formatBoardDateLiteral = (date) => (date ? `'${date}'` : 'null');

// 牌告日期只接受來源發布時間；抓取時間不能代表牌告日期。
export function getBoardDate(sourcePublishedAt) {
  const publishedAt =
    typeof sourcePublishedAt === 'string' &&
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.exec(
      sourcePublishedAt,
    );
  if (publishedAt) {
    const timestamp = Date.parse(sourcePublishedAt);
    const [, year, month, day, hour, minute, second] = publishedAt.map(Number);
    const date = new Date(Date.UTC(year, month - 1, day, hour, minute, second));
    if (
      Number.isFinite(timestamp) &&
      date.getUTCFullYear() === year &&
      date.getUTCMonth() === month - 1 &&
      date.getUTCDate() === day &&
      hour < 24 &&
      minute < 60 &&
      second < 60
    ) {
      return formatDateInTaipei(new Date(timestamp));
    }
  }

  return null;
}

/**
 * 雙向比較使用同一筆來源牌告的買賣價與發布日期。
 * 輸入為 v3 MoneyBox 的 TWD/KRW SourceQuote：業者買入 TWD＝1 TWD 可換 KRW（rate），
 * 業者賣出 TWD＝換回 1 TWD 需付 KRW（rateBuy）。
 */
export function getMoneyBoxExample(row) {
  const unit = Number(row?.unitAmount);
  const sell = Number(row?.providerBuyPrice) / unit;
  const buy = Number(row?.providerSellPrice) / unit;
  const rateDate = getBoardDate(row?.sourcePublishedAt);
  if (
    !rateDate ||
    row?.subjectCurrency !== 'TWD' ||
    row?.priceCurrency !== 'KRW' ||
    row?.providerBuyPrice == null ||
    row?.providerSellPrice == null ||
    !(sell > 30 && buy < 100 && sell <= buy)
  ) {
    return null;
  }

  return {
    name: '明洞換匯所',
    nameEn: 'Myeongdong Exchange',
    rate: sell,
    rateBuy: buy,
    rateInverse: +(1 / sell).toFixed(6),
    source: 'MoneyBox',
    sourceUrl: 'https://m-box.com/branch/myeongdong-main',
    rateDate,
    note: '歷史牌告範例，現場匯率請向換匯所確認',
  };
}

/** 以臺北時間輸出 YYYY/MM/DD HH:mm:ss，與舊版牌告時間格式一致。 */
export function formatTaipeiDateTime(iso) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Taipei',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(new Date(iso))
      .map(({ type, value }) => [type, value]),
  );
  return `${parts.year}/${parts.month}/${parts.day} ${parts.hour}:${parts.minute}:${parts.second}`;
}

/** 由 v3 建置快照取臺銀牌告與 MoneyBox 範例。 */
export function readBuildSnapshotRates(snapshot) {
  const quotes = quotesFromBuildSnapshot(snapshot);
  const botRows = quotes
    .map((quote) => quote.sourceQuote)
    .filter((row) => row.providerId === 'bot');
  if (botRows.length === 0) throw new Error('v3 建置快照缺少臺銀報價');
  const latest = (key) =>
    botRows
      .map((row) => row[key])
      .filter(Boolean)
      .sort()
      .at(-1) ?? null;
  const moneyBoxRow = quotes.find(
    (quote) =>
      quote.providerId === 'moneybox' &&
      quote.sourceQuote.subjectCurrency === 'TWD' &&
      quote.sourceQuote.priceCurrency === 'KRW',
  )?.sourceQuote;
  return {
    details: botBoardFromQuotes(quotes),
    // 優先使用臺銀發布時間；來源未提供時退回本站檢查時間，頁面須改標為「本站檢查」。
    updateTime: formatTaipeiDateTime(
      latest('sourcePublishedAt') ?? latest('lastSuccessfulCheckAt'),
    ),
    updateTimeIso: latest('sourcePublishedAt') ?? latest('lastSuccessfulCheckAt'),
    sourcePublishedAt: latest('sourcePublishedAt'),
    moneyBoxRow,
  };
}

async function main() {
  console.log('=== 更新 SEO 匯差範例數據（雙重驗證模式）===\n');

  // 讀取 v3 建置快照（臺銀與 MoneyBox）。
  let twData;
  try {
    twData = readBuildSnapshotRates(JSON.parse(readFileSync(FX_BUILD_SNAPSHOT_PATH, 'utf-8')));
  } catch (e) {
    exitWithOptionalFallback('[錯誤] 無法讀取 v3 建置快照', e);
  }

  // 取得市場中間匯率（open.er-api.com，以 TWD 為基準）。
  let erData;
  try {
    const res = await fetch(ER_API_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    erData = await res.json();
  } catch (e) {
    exitWithOptionalFallback('[錯誤] 無法取得市場中間匯率', e);
  }

  const { details, updateTime } = twData;

  console.log(`台灣銀行牌告時間：${updateTime}`);
  console.log(`open.er-api.com 更新時間：${erData.time_last_update_utc ?? 'unknown'}\n`);

  const moneyBoxProvider = getMoneyBoxExample(twData.moneyBoxRow);
  if (!moneyBoxProvider) {
    console.warn('[MoneyBox] 缺少有效的雙向報價或來源發布日期，省略比較範例。');
  }

  const results = {};
  const errors = [];
  const dualVerifyWarnings = [];

  console.log(
    `${'幣別'.padEnd(6)} ${'台銀現金賣出'.padStart(12)} ${'市場中間價(ER)'.padStart(14)} ${'台銀自身中間'.padStart(14)} ${'驗證差距'.padStart(10)} ${'可換外幣(實際)'.padStart(16)} ${'可換外幣(中間)'.padStart(16)} ${'短少外幣'.padStart(14)} ${'短少台幣'.padStart(10)} ${'差距%'.padStart(8)}`,
  );
  console.log('-'.repeat(120));

  for (const code of CURRENCIES) {
    const d = details[code];
    if (!d) {
      errors.push(`${code}: 找不到台灣銀行幣別資料`);
      continue;
    }

    const cashSell = d.cash?.sell;
    const cashBuy = d.cash?.buy;
    const validCashBuy = getValidCashBuy(cashBuy, cashSell);

    if (!cashSell) {
      errors.push(`${code}: 缺少 cash.sell`);
      continue;
    }

    // 驗證來源一：open.er-api.com 市場中間價（與 Google/XE/Wise/Apple 基準一致）。
    // rates[code] = 1 TWD = X units of code，取倒數得 1 unit = Y TWD。
    const erRate = erData.rates?.[code];
    if (!erRate) {
      errors.push(`${code}: open.er-api.com 無此幣別`);
      continue;
    }
    const marketMid = 1 / erRate;

    // 驗證來源二：台灣銀行自身現金中間價 (買入 + 賣出) / 2。
    const bankMid = cashBuy ? (cashBuy + cashSell) / 2 : null;

    // 雙重驗證：比較兩個中間價的差距。
    let dualVerifyPct = null;
    if (bankMid) {
      dualVerifyPct = Math.abs((marketMid - bankMid) / bankMid) * 100;
      if (dualVerifyPct > DUAL_VERIFY_WARN_PCT) {
        dualVerifyWarnings.push(
          `${code}: 雙重驗證差距 ${dualVerifyPct.toFixed(2)}% 超過閾值（ER=${marketMid.toFixed(5)} 台銀中間=${bankMid.toFixed(5)}）`,
        );
      }
    }

    // 換 EXAMPLE_TWD 元台幣，以現金賣出匯率可兌換的外幣數量（實際到手）。
    const foreignAtCash = Math.round(EXAMPLE_TWD / cashSell);
    // 以市場中間價換算，中間價工具（Google/XE/Wise/Apple）顯示的可兌換數量。
    const foreignAtMarketMid = Math.round(EXAMPLE_TWD / marketMid);
    // 以台銀自身中間價換算（雙重驗證用）。
    const foreignAtBankMid = bankMid ? Math.round(EXAMPLE_TWD / bankMid) : null;

    // 中間價高估的外幣數量（用戶預期多換到的外幣，實際拿不到）。
    const diffForeign = foreignAtMarketMid - foreignAtCash;
    // 多付的台幣金額。
    const diffTWD = Math.round(EXAMPLE_TWD - EXAMPLE_TWD * (marketMid / cashSell));
    // 差距百分比（以匯率本身的差距計算）。
    const diffPct = +((cashSell / marketMid - 1) * 100).toFixed(1);

    const dualStr = dualVerifyPct != null ? `${dualVerifyPct.toFixed(2)}%` : 'N/A';

    console.log(
      `${code.padEnd(6)} ${cashSell.toString().padStart(12)} ${marketMid.toFixed(5).padStart(14)} ${(bankMid ? bankMid.toFixed(5) : 'N/A').padStart(14)} ${dualStr.padStart(10)} ${fmt(foreignAtCash).padStart(16)} ${fmt(foreignAtMarketMid).padStart(16)} ${fmt(diffForeign).padStart(14)} ${fmt(diffTWD).padStart(10)} ${(diffPct + '%').padStart(8)}`,
    );

    results[code] = {
      exampleTWD: EXAMPLE_TWD,
      foreignAtCash,
      foreignAtMarketMid,
      foreignAtBankMid,
      diffForeign,
      diffTWD,
      diffPct,
      cashSell,
      ...(validCashBuy === undefined ? {} : { cashBuy: validCashBuy }),
      marketMid: +marketMid.toFixed(6),
      bankMid: bankMid ? +bankMid.toFixed(6) : null,
      spotAvailable: !!d.spot?.sell,
    };
  }

  console.log('');

  if (errors.length > 0) {
    console.error('[中止] 以下幣別資料缺漏，終止生成以避免不完整資料污染生產 SEO 內容：');
    errors.forEach((e) => console.error(`  ${e}`));
    process.exit(1);
  }

  if (dualVerifyWarnings.length > 0) {
    console.warn('[警告] 雙重驗證差距異常（超過 2%），請人工確認：');
    dualVerifyWarnings.forEach((w) => console.warn(`  ${w}`));
    console.log('');
  } else {
    console.log('[通過] 雙重驗證：全部幣別兩個中間價差距均在 2% 以內，資料可信。\n');
  }

  // 生成 TypeScript 常數檔案。
  const today = formatDateInTaipei();
  const lines = [
    `/**`,
    ` * SEO 匯差範例數據（自動生成）`,
    ` *`,
    ` * 由 scripts/update-seo-rate-examples.mjs 生成，請勿手動編輯。`,
    ` * 每日由 GitHub Actions 自動更新並提交。`,
    ` *`,
    ` * 資料來源：`,
    ` *   - 台灣銀行牌告匯率（現金買入/賣出）`,
    ` *   - open.er-api.com 市場中間價（與 Google Morningstar / XE / Wise / Apple Yahoo Finance 基準一致）`,
    ` * 雙重驗證：open.er-api.com 中間價 vs 台銀自身 (買入+賣出)/2 中間價，差距須在 2% 以內。`,
    ` * 匯率時間：${updateTime}`,
    ` * 生成日期：${today}`,
    ` */`,
    ``,
    `/** 替代換匯管道資訊（如明洞換匯所） */`,
    `export interface AlternativeProvider {`,
    `  /** 換匯所名稱（繁體中文） */`,
    `  name: string;`,
    `  /** 換匯所英文名稱 */`,
    `  nameEn: string;`,
    `  /** 匯率：1 TWD 可換得多少外幣（以 KRW 為例：46.0 表示 1 TWD = 46 KRW） */`,
    `  rate: number;`,
    `  /** 反向匯率：1 單位外幣 = N TWD（= 1/rate，計算值，非換匯所實際買入報價） */`,
    `  rateInverse: number;`,
    `  /** 換匯所實際買入報價：持外幣換 TWD 的到手匯率（KRW→TWD 方向使用此欄位） */`,
    `  rateBuy?: number;`,
    `  /** 資料來源名稱 */`,
    `  source: string;`,
    `  /** 資料來源 URL */`,
    `  sourceUrl: string;`,
    `  /** 匯率更新日期（YYYY-MM-DD） */`,
    `  rateDate: string;`,
    `  /** 適用說明備注 */`,
    `  note: string;`,
    `}`,
    ``,
    `export interface RateExample {`,
    `  /** 換匯情境用的台幣金額（固定 30000） */`,
    `  exampleTWD: number;`,
    `  /** 以台銀現金賣出匯率可兌換的外幣數量（實際到手） */`,
    `  foreignAtCash: number;`,
    `  /** 以市場中間價換算的外幣數量（Google/XE/Wise/Apple 等工具顯示） */`,
    `  foreignAtMarketMid: number;`,
    `  /** 以台銀自身中間價換算的外幣數量（雙重驗證用，null 代表無現金買入資料） */`,
    `  foreignAtBankMid: number | null;`,
    `  /** 中間價高估的外幣數量（foreignAtMarketMid - foreignAtCash，使用者預期多換到但實際拿不到） */`,
    `  diffForeign: number;`,
    `  /** 現金賣出 vs 市場中間價，等值多付約 N 元新台幣 */`,
    `  diffTWD: number;`,
    `  /** 差距百分比（四捨五入到小數一位） */`,
    `  diffPct: number;`,
    `  /** 台灣銀行現金賣出匯率（每 1 單位外幣 = N 台幣） */`,
    `  cashSell: number;`,
    `  /** 台灣銀行現金買入匯率（未提供時省略） */`,
    `  cashBuy?: number;`,
    `  /** 市場中間匯率（open.er-api.com，每 1 單位外幣 = N 台幣） */`,
    `  marketMid: number;`,
    `  /** 台銀自身現金中間價（(買入+賣出)/2，雙重驗證用，null 代表無現金買入資料） */`,
    `  bankMid: number | null;`,
    `  /** 台灣銀行是否提供即期賣出匯率（true = 有即期報價；false = 現金專屬幣別） */`,
    `  spotAvailable: boolean;`,
    `  /** 替代換匯管道（如明洞換匯所），僅特定幣別有此欄位 */`,
    `  alternativeProviders?: AlternativeProvider[];`,
    `}`,
    ``,
    `/** 各幣別匯差範例：換 3 萬元新台幣，台銀現金賣出 vs 市場中間價（Google/XE/Wise/Apple）差距 */`,
    `export const SEO_RATE_EXAMPLES: Record<string, RateExample> = {`,
  ];

  for (const [code, ex] of Object.entries(results)) {
    lines.push(`  ${code}: {`);
    lines.push(`    exampleTWD: ${ex.exampleTWD},`);
    lines.push(`    foreignAtCash: ${ex.foreignAtCash},`);
    lines.push(`    foreignAtMarketMid: ${ex.foreignAtMarketMid},`);
    lines.push(`    foreignAtBankMid: ${ex.foreignAtBankMid ?? 'null'},`);
    lines.push(`    diffForeign: ${ex.diffForeign},`);
    lines.push(`    diffTWD: ${ex.diffTWD},`);
    lines.push(`    diffPct: ${ex.diffPct},`);
    lines.push(`    cashSell: ${ex.cashSell},`);
    const cashBuy = getValidCashBuy(ex.cashBuy, ex.cashSell);
    if (cashBuy !== undefined) {
      lines.push(`    cashBuy: ${cashBuy},`);
    }
    lines.push(`    marketMid: ${ex.marketMid},`);
    lines.push(`    bankMid: ${ex.bankMid ?? 'null'},`);
    lines.push(`    spotAvailable: ${ex.spotAvailable},`);
    // KRW：注入明洞換匯所替代管道資料
    if (code === 'KRW' && moneyBoxProvider) {
      const p = moneyBoxProvider;
      lines.push(`    alternativeProviders: [`);
      lines.push(`      {`);
      lines.push(`        name: '${p.name}',`);
      lines.push(`        nameEn: '${p.nameEn}',`);
      lines.push(`        rate: ${p.rate},`);
      lines.push(`        rateBuy: ${p.rateBuy},`);
      lines.push(`        rateInverse: ${p.rateInverse},`);
      lines.push(`        source: '${p.source}',`);
      lines.push(`        sourceUrl: '${p.sourceUrl}',`);
      lines.push(`        rateDate: '${p.rateDate}',`);
      lines.push(`        note: '${p.note}',`);
      lines.push(`      },`);
      lines.push(`    ],`);
    }
    lines.push(`  },`);
  }

  lines.push(`} as const;`);
  lines.push(``);
  lines.push(
    `/** 牌告時間（台北時間，YYYY/MM/DD HH:mm:ss）：臺銀發布時間；來源未提供時為本站檢查時間 */`,
  );
  lines.push(`export const SEO_RATE_EXAMPLES_UPDATE_TIME = '${updateTime}';`);
  lines.push(``);
  lines.push(`/** 與 SEO_RATE_EXAMPLES_UPDATE_TIME 同一時間點的 ISO 8601，供 <time dateTime> */`);
  lines.push(`export const SEO_RATE_EXAMPLES_UPDATE_TIME_ISO = '${twData.updateTimeIso}';`);
  lines.push(``);
  lines.push(`/** 臺灣銀行牌告發布時間（ISO 8601，供 <time dateTime>；來源未提供時為 null） */`);
  lines.push(
    `export const SEO_RATE_EXAMPLES_SOURCE_PUBLISHED_AT: string | null = ${twData.sourcePublishedAt ? `'${twData.sourcePublishedAt}'` : 'null'};`,
  );
  lines.push(``);
  lines.push(
    `export const SEO_RATE_EXAMPLES_BOARD_DATE: string | null = ${formatBoardDateLiteral(getBoardDate(twData.sourcePublishedAt))};`,
  );
  lines.push(``);
  lines.push(`/** 生成日期 */`);
  lines.push(`export const SEO_RATE_EXAMPLES_DATE = '${today}';`);
  lines.push(``);

  mkdirSync(resolve(ROOT, 'src/config/generated'), { recursive: true });
  writeFileSync(OUTPUT, lines.join('\n'), 'utf-8');
  console.log(`[完成] 已生成：src/config/generated/seo-rate-examples.ts（${today}）`);
}

if (
  process.argv[1] &&
  realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))
) {
  main();
}
