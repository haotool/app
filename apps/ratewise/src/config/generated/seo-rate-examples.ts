/**
 * SEO 匯差範例數據（自動生成）
 *
 * 由 scripts/update-seo-rate-examples.mjs 生成，請勿手動編輯。
 * 每日由 GitHub Actions 自動更新並提交。
 *
 * 資料來源：
 *   - 台灣銀行牌告匯率（現金買入/賣出）
 *   - open.er-api.com 市場中間價（與 Google Morningstar / XE / Wise / Apple Yahoo Finance 基準一致）
 * 雙重驗證：open.er-api.com 中間價 vs 台銀自身 (買入+賣出)/2 中間價，差距須在 2% 以內。
 * 匯率時間：2026/12/18 16:20:00
 * 生成日期：2026-12-18
 */

/** 替代換匯管道資訊（如明洞換匯所） */
export interface AlternativeProvider {
  /** 換匯所名稱（繁體中文） */
  name: string;
  /** 換匯所英文名稱 */
  nameEn: string;
  /** 匯率：1 TWD 可換得多少外幣（以 KRW 為例：46.0 表示 1 TWD = 46 KRW） */
  rate: number;
  /** 反向匯率：1 單位外幣 = N TWD（= 1/rate，計算值，非換匯所實際買入報價） */
  rateInverse: number;
  /** 換匯所實際買入報價：持外幣換 TWD 的到手匯率（KRW→TWD 方向使用此欄位） */
  rateBuy?: number;
  /** 資料來源名稱 */
  source: string;
  /** 資料來源 URL */
  sourceUrl: string;
  /** 匯率更新日期（YYYY-MM-DD） */
  rateDate: string;
  /** 適用說明備注 */
  note: string;
}

export interface RateExample {
  /** 換匯情境用的台幣金額（固定 30000） */
  exampleTWD: number;
  /** 以台銀現金賣出匯率可兌換的外幣數量（實際到手） */
  foreignAtCash: number;
  /** 以市場中間價換算的外幣數量（Google/XE/Wise/Apple 等工具顯示） */
  foreignAtMarketMid: number;
  /** 以台銀自身中間價換算的外幣數量（雙重驗證用，null 代表無現金買入資料） */
  foreignAtBankMid: number | null;
  /** 中間價高估的外幣數量（foreignAtMarketMid - foreignAtCash，使用者預期多換到但實際拿不到） */
  diffForeign: number;
  /** 現金賣出 vs 市場中間價，等值多付約 N 元新台幣 */
  diffTWD: number;
  /** 差距百分比（四捨五入到小數一位） */
  diffPct: number;
  /** 台灣銀行現金賣出匯率（每 1 單位外幣 = N 台幣） */
  cashSell: number;
  /** 台灣銀行現金買入匯率（未提供時省略） */
  cashBuy?: number;
  /** 市場中間匯率（open.er-api.com，每 1 單位外幣 = N 台幣） */
  marketMid: number;
  /** 台銀自身現金中間價（(買入+賣出)/2，雙重驗證用，null 代表無現金買入資料） */
  bankMid: number | null;
  /** 台灣銀行是否提供即期賣出匯率（true = 有即期報價；false = 現金專屬幣別） */
  spotAvailable: boolean;
  /** 替代換匯管道（如明洞換匯所），僅特定幣別有此欄位 */
  alternativeProviders?: AlternativeProvider[];
}

/** 各幣別匯差範例：換 3 萬元新台幣，台銀現金賣出 vs 市場中間價（Google/XE/Wise/Apple）差距 */
export const SEO_RATE_EXAMPLES: Record<string, RateExample> = {
  USD: {
    exampleTWD: 30000,
    foreignAtCash: 899,
    foreignAtMarketMid: 907,
    foreignAtBankMid: 908,
    diffForeign: 8,
    diffTWD: 256,
    diffPct: 0.9,
    cashSell: 33.37,
    cashBuy: 32.7,
    marketMid: 33.085194,
    bankMid: 33.035,
    spotAvailable: true,
  },
  JPY: {
    exampleTWD: 30000,
    foreignAtCash: 143678,
    foreignAtMarketMid: 146395,
    foreignAtBankMid: 148221,
    diffForeign: 2717,
    diffTWD: 557,
    diffPct: 1.9,
    cashSell: 0.2088,
    cashBuy: 0.196,
    marketMid: 0.204926,
    bankMid: 0.2024,
    spotAvailable: true,
  },
  EUR: {
    exampleTWD: 30000,
    foreignAtCash: 833,
    foreignAtMarketMid: 846,
    foreignAtBankMid: 849,
    diffForeign: 13,
    diffTWD: 451,
    diffPct: 1.5,
    cashSell: 36.01,
    cashBuy: 34.67,
    marketMid: 35.468539,
    bankMid: 35.34,
    spotAvailable: true,
  },
  GBP: {
    exampleTWD: 30000,
    foreignAtCash: 693,
    foreignAtMarketMid: 709,
    foreignAtBankMid: 711,
    diffForeign: 16,
    diffTWD: 672,
    diffPct: 2.3,
    cashSell: 43.26,
    cashBuy: 41.14,
    marketMid: 42.290451,
    bankMid: 42.2,
    spotAvailable: true,
  },
  CNY: {
    exampleTWD: 30000,
    foreignAtCash: 5999,
    foreignAtMarketMid: 6090,
    foreignAtBankMid: 6098,
    diffForeign: 91,
    diffTWD: 449,
    diffPct: 1.5,
    cashSell: 5.001,
    cashBuy: 4.839,
    marketMid: 4.926108,
    bankMid: 4.92,
    spotAvailable: true,
  },
  KRW: {
    exampleTWD: 30000,
    foreignAtCash: 1120239,
    foreignAtMarketMid: 1216486,
    foreignAtBankMid: 1208216,
    diffForeign: 96247,
    diffTWD: 2374,
    diffPct: 8.6,
    cashSell: 0.02678,
    cashBuy: 0.02288,
    marketMid: 0.024661,
    bankMid: 0.02483,
    spotAvailable: false,
  },
  HKD: {
    exampleTWD: 30000,
    foreignAtCash: 7021,
    foreignAtMarketMid: 7099,
    foreignAtBankMid: 7193,
    diffForeign: 78,
    diffTWD: 331,
    diffPct: 1.1,
    cashSell: 4.273,
    cashBuy: 4.069,
    marketMid: 4.22581,
    bankMid: 4.171,
    spotAvailable: true,
  },
  AUD: {
    exampleTWD: 30000,
    foreignAtCash: 1376,
    foreignAtMarketMid: 1410,
    foreignAtBankMid: 1401,
    diffForeign: 34,
    diffTWD: 739,
    diffPct: 2.5,
    cashSell: 21.81,
    cashBuy: 21.03,
    marketMid: 21.272975,
    bankMid: 21.42,
    spotAvailable: true,
  },
  CAD: {
    exampleTWD: 30000,
    foreignAtCash: 1284,
    foreignAtMarketMid: 1309,
    foreignAtBankMid: 1310,
    diffForeign: 25,
    diffTWD: 573,
    diffPct: 1.9,
    cashSell: 23.36,
    cashBuy: 22.45,
    marketMid: 22.913707,
    bankMid: 22.905,
    spotAvailable: true,
  },
  SGD: {
    exampleTWD: 30000,
    foreignAtCash: 1164,
    foreignAtMarketMid: 1180,
    foreignAtBankMid: 1185,
    diffForeign: 16,
    diffTWD: 399,
    diffPct: 1.3,
    cashSell: 25.77,
    cashBuy: 24.86,
    marketMid: 25.427177,
    bankMid: 25.315,
    spotAvailable: true,
  },
  CHF: {
    exampleTWD: 30000,
    foreignAtCash: 777,
    foreignAtMarketMid: 788,
    foreignAtBankMid: 790,
    diffForeign: 11,
    diffTWD: 415,
    diffPct: 1.4,
    cashSell: 38.59,
    cashBuy: 37.39,
    marketMid: 38.056095,
    bankMid: 37.99,
    spotAvailable: true,
  },
  NZD: {
    exampleTWD: 30000,
    foreignAtCash: 1658,
    foreignAtMarketMid: 1700,
    foreignAtBankMid: 1698,
    diffForeign: 42,
    diffTWD: 728,
    diffPct: 2.5,
    cashSell: 18.09,
    cashBuy: 17.24,
    marketMid: 17.651316,
    bankMid: 17.665,
    spotAvailable: true,
  },
  THB: {
    exampleTWD: 30000,
    foreignAtCash: 29121,
    foreignAtMarketMid: 30863,
    foreignAtBankMid: 32079,
    diffForeign: 1742,
    diffTWD: 1694,
    diffPct: 6,
    cashSell: 1.0302,
    cashBuy: 0.8402,
    marketMid: 0.972028,
    bankMid: 0.9352,
    spotAvailable: true,
  },
  PHP: {
    exampleTWD: 30000,
    foreignAtCash: 51546,
    foreignAtMarketMid: 58212,
    foreignAtBankMid: 58140,
    diffForeign: 6666,
    diffTWD: 3435,
    diffPct: 12.9,
    cashSell: 0.582,
    cashBuy: 0.45,
    marketMid: 0.515354,
    bankMid: 0.516,
    spotAvailable: false,
  },
  IDR: {
    exampleTWD: 30000,
    foreignAtCash: 14423077,
    foreignAtMarketMid: 16742740,
    foreignAtBankMid: 17341040,
    diffForeign: 2319663,
    diffTWD: 4156,
    diffPct: 16.1,
    cashSell: 0.00208,
    cashBuy: 0.00138,
    marketMid: 0.001792,
    bankMid: 0.00173,
    spotAvailable: false,
  },
  MYR: {
    exampleTWD: 30000,
    foreignAtCash: 3565,
    foreignAtMarketMid: 3791,
    foreignAtBankMid: 3920,
    diffForeign: 226,
    diffTWD: 1787,
    diffPct: 6.3,
    cashSell: 8.415,
    cashBuy: 6.89,
    marketMid: 7.913834,
    bankMid: 7.6525,
    spotAvailable: false,
  },
  VND: {
    exampleTWD: 30000,
    foreignAtCash: 20833333,
    foreignAtMarketMid: 23660821,
    foreignAtBankMid: 24291498,
    diffForeign: 2827488,
    diffTWD: 3585,
    diffPct: 13.6,
    cashSell: 0.00144,
    cashBuy: 0.00103,
    marketMid: 0.001268,
    bankMid: 0.001235,
    spotAvailable: false,
  },
} as const;

/** 牌告時間（台北時間，YYYY/MM/DD HH:mm:ss）：臺銀發布時間；來源未提供時為本站檢查時間 */
export const SEO_RATE_EXAMPLES_UPDATE_TIME = '2026/12/18 16:20:00';

/** 與 SEO_RATE_EXAMPLES_UPDATE_TIME 同一時間點的 ISO 8601，供 <time dateTime> */
export const SEO_RATE_EXAMPLES_UPDATE_TIME_ISO = '2026-12-18T08:20:00.000Z';

/** 臺灣銀行牌告發布時間（ISO 8601，供 <time dateTime>；來源未提供時為 null） */
export const SEO_RATE_EXAMPLES_SOURCE_PUBLISHED_AT: string | null = '2026-12-18T08:20:00.000Z';

export const SEO_RATE_EXAMPLES_BOARD_DATE: string | null = '2026-12-18';

/** 生成日期 */
export const SEO_RATE_EXAMPLES_DATE = '2026-12-18';
