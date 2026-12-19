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
 * 匯率時間：2026/12/19 09:25:00
 * 生成日期：2026-12-19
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
    foreignAtMarketMid: 906,
    foreignAtBankMid: 908,
    diffForeign: 7,
    diffTWD: 228,
    diffPct: 0.8,
    cashSell: 33.37,
    cashBuy: 32.7,
    marketMid: 33.115872,
    bankMid: 33.035,
    spotAvailable: true,
  },
  JPY: {
    exampleTWD: 30000,
    foreignAtCash: 144092,
    foreignAtMarketMid: 146548,
    foreignAtBankMid: 148662,
    diffForeign: 2456,
    diffTWD: 503,
    diffPct: 1.7,
    cashSell: 0.2082,
    cashBuy: 0.1954,
    marketMid: 0.204711,
    bankMid: 0.2018,
    spotAvailable: true,
  },
  EUR: {
    exampleTWD: 30000,
    foreignAtCash: 837,
    foreignAtMarketMid: 849,
    foreignAtBankMid: 853,
    diffForeign: 12,
    diffTWD: 411,
    diffPct: 1.4,
    cashSell: 35.84,
    cashBuy: 34.5,
    marketMid: 35.349429,
    bankMid: 35.17,
    spotAvailable: true,
  },
  GBP: {
    exampleTWD: 30000,
    foreignAtCash: 694,
    foreignAtMarketMid: 709,
    foreignAtBankMid: 712,
    diffForeign: 15,
    diffTWD: 631,
    diffPct: 2.1,
    cashSell: 43.21,
    cashBuy: 41.09,
    marketMid: 42.301184,
    bankMid: 42.15,
    spotAvailable: true,
  },
  CNY: {
    exampleTWD: 30000,
    foreignAtCash: 6002,
    foreignAtMarketMid: 6087,
    foreignAtBankMid: 6101,
    diffForeign: 85,
    diffTWD: 417,
    diffPct: 1.4,
    cashSell: 4.998,
    cashBuy: 4.836,
    marketMid: 4.928536,
    bankMid: 4.917,
    spotAvailable: true,
  },
  KRW: {
    exampleTWD: 30000,
    foreignAtCash: 1120239,
    foreignAtMarketMid: 1217198,
    foreignAtBankMid: 1208216,
    diffForeign: 96959,
    diffTWD: 2390,
    diffPct: 8.7,
    cashSell: 0.02678,
    cashBuy: 0.02288,
    marketMid: 0.024647,
    bankMid: 0.02483,
    spotAvailable: false,
  },
  HKD: {
    exampleTWD: 30000,
    foreignAtCash: 7021,
    foreignAtMarketMid: 7100,
    foreignAtBankMid: 7193,
    diffForeign: 79,
    diffTWD: 334,
    diffPct: 1.1,
    cashSell: 4.273,
    cashBuy: 4.069,
    marketMid: 4.225453,
    bankMid: 4.171,
    spotAvailable: true,
  },
  AUD: {
    exampleTWD: 30000,
    foreignAtCash: 1377,
    foreignAtMarketMid: 1403,
    foreignAtBankMid: 1403,
    diffForeign: 26,
    diffTWD: 546,
    diffPct: 1.9,
    cashSell: 21.78,
    cashBuy: 21,
    marketMid: 21.383513,
    bankMid: 21.39,
    spotAvailable: true,
  },
  CAD: {
    exampleTWD: 30000,
    foreignAtCash: 1284,
    foreignAtMarketMid: 1307,
    foreignAtBankMid: 1309,
    diffForeign: 23,
    diffTWD: 543,
    diffPct: 1.8,
    cashSell: 23.37,
    cashBuy: 22.46,
    marketMid: 22.947359,
    bankMid: 22.915,
    spotAvailable: true,
  },
  SGD: {
    exampleTWD: 30000,
    foreignAtCash: 1166,
    foreignAtMarketMid: 1180,
    foreignAtBankMid: 1186,
    diffForeign: 14,
    diffTWD: 377,
    diffPct: 1.3,
    cashSell: 25.74,
    cashBuy: 24.83,
    marketMid: 25.416836,
    bankMid: 25.285,
    spotAvailable: true,
  },
  CHF: {
    exampleTWD: 30000,
    foreignAtCash: 780,
    foreignAtMarketMid: 787,
    foreignAtBankMid: 792,
    diffForeign: 7,
    diffTWD: 291,
    diffPct: 1,
    cashSell: 38.47,
    cashBuy: 37.27,
    marketMid: 38.096689,
    bankMid: 37.87,
    spotAvailable: true,
  },
  NZD: {
    exampleTWD: 30000,
    foreignAtCash: 1659,
    foreignAtMarketMid: 1693,
    foreignAtBankMid: 1699,
    diffForeign: 34,
    diffTWD: 603,
    diffPct: 2.1,
    cashSell: 18.08,
    cashBuy: 17.23,
    marketMid: 17.716361,
    bankMid: 17.655,
    spotAvailable: true,
  },
  THB: {
    exampleTWD: 30000,
    foreignAtCash: 29180,
    foreignAtMarketMid: 31025,
    foreignAtBankMid: 32151,
    diffForeign: 1845,
    diffTWD: 1784,
    diffPct: 6.3,
    cashSell: 1.0281,
    cashBuy: 0.8381,
    marketMid: 0.966958,
    bankMid: 0.9331,
    spotAvailable: true,
  },
  PHP: {
    exampleTWD: 30000,
    foreignAtCash: 51493,
    foreignAtMarketMid: 58131,
    foreignAtBankMid: 58072,
    diffForeign: 6638,
    diffTWD: 3425,
    diffPct: 12.9,
    cashSell: 0.5826,
    cashBuy: 0.4506,
    marketMid: 0.516079,
    bankMid: 0.5166,
    spotAvailable: false,
  },
  IDR: {
    exampleTWD: 30000,
    foreignAtCash: 14423077,
    foreignAtMarketMid: 16709299,
    foreignAtBankMid: 17341040,
    diffForeign: 2286222,
    diffTWD: 4105,
    diffPct: 15.9,
    cashSell: 0.00208,
    cashBuy: 0.00138,
    marketMid: 0.001795,
    bankMid: 0.00173,
    spotAvailable: false,
  },
  MYR: {
    exampleTWD: 30000,
    foreignAtCash: 3568,
    foreignAtMarketMid: 3793,
    foreignAtBankMid: 3924,
    diffForeign: 225,
    diffTWD: 1773,
    diffPct: 6.3,
    cashSell: 8.407,
    cashBuy: 6.882,
    marketMid: 7.910266,
    bankMid: 7.6445,
    spotAvailable: false,
  },
  VND: {
    exampleTWD: 30000,
    foreignAtCash: 20833333,
    foreignAtMarketMid: 23585566,
    foreignAtBankMid: 24291498,
    diffForeign: 2752233,
    diffTWD: 3501,
    diffPct: 13.2,
    cashSell: 0.00144,
    cashBuy: 0.00103,
    marketMid: 0.001272,
    bankMid: 0.001235,
    spotAvailable: false,
  },
} as const;

/** 牌告時間（台北時間，YYYY/MM/DD HH:mm:ss）：臺銀發布時間；來源未提供時為本站檢查時間 */
export const SEO_RATE_EXAMPLES_UPDATE_TIME = '2026/12/19 09:25:00';

/** 與 SEO_RATE_EXAMPLES_UPDATE_TIME 同一時間點的 ISO 8601，供 <time dateTime> */
export const SEO_RATE_EXAMPLES_UPDATE_TIME_ISO = '2026-12-19T01:25:00.000Z';

/** 臺灣銀行牌告發布時間（ISO 8601，供 <time dateTime>；來源未提供時為 null） */
export const SEO_RATE_EXAMPLES_SOURCE_PUBLISHED_AT: string | null = '2026-12-19T01:25:00.000Z';

export const SEO_RATE_EXAMPLES_BOARD_DATE: string | null = '2026-12-19';

/** 生成日期 */
export const SEO_RATE_EXAMPLES_DATE = '2026-12-19';
