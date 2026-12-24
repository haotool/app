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
 * 匯率時間：2026/12/24 09:23:00
 * 生成日期：2026-12-24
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
    diffTWD: 258,
    diffPct: 0.9,
    cashSell: 33.385,
    cashBuy: 32.715,
    marketMid: 33.098335,
    bankMid: 33.05,
    spotAvailable: true,
  },
  JPY: {
    exampleTWD: 30000,
    foreignAtCash: 144092,
    foreignAtMarketMid: 146783,
    foreignAtBankMid: 148662,
    diffForeign: 2691,
    diffTWD: 550,
    diffPct: 1.9,
    cashSell: 0.2082,
    cashBuy: 0.1954,
    marketMid: 0.204384,
    bankMid: 0.2018,
    spotAvailable: true,
  },
  EUR: {
    exampleTWD: 30000,
    foreignAtCash: 836,
    foreignAtMarketMid: 850,
    foreignAtBankMid: 852,
    diffForeign: 14,
    diffTWD: 465,
    diffPct: 1.6,
    cashSell: 35.87,
    cashBuy: 34.53,
    marketMid: 35.314475,
    bankMid: 35.2,
    spotAvailable: true,
  },
  GBP: {
    exampleTWD: 30000,
    foreignAtCash: 695,
    foreignAtMarketMid: 710,
    foreignAtBankMid: 713,
    diffForeign: 15,
    diffTWD: 645,
    diffPct: 2.2,
    cashSell: 43.16,
    cashBuy: 41.04,
    marketMid: 42.231513,
    bankMid: 42.1,
    spotAvailable: true,
  },
  CNY: {
    exampleTWD: 30000,
    foreignAtCash: 5998,
    foreignAtMarketMid: 6084,
    foreignAtBankMid: 6096,
    diffForeign: 86,
    diffTWD: 426,
    diffPct: 1.4,
    cashSell: 5.002,
    cashBuy: 4.84,
    marketMid: 4.930966,
    bankMid: 4.921,
    spotAvailable: true,
  },
  KRW: {
    exampleTWD: 30000,
    foreignAtCash: 1113173,
    foreignAtMarketMid: 1213009,
    foreignAtBankMid: 1200000,
    diffForeign: 99836,
    diffTWD: 2469,
    diffPct: 9,
    cashSell: 0.02695,
    cashBuy: 0.02305,
    marketMid: 0.024732,
    bankMid: 0.025,
    spotAvailable: false,
  },
  HKD: {
    exampleTWD: 30000,
    foreignAtCash: 7021,
    foreignAtMarketMid: 7107,
    foreignAtBankMid: 7193,
    diffForeign: 86,
    diffTWD: 364,
    diffPct: 1.2,
    cashSell: 4.273,
    cashBuy: 4.069,
    marketMid: 4.221119,
    bankMid: 4.171,
    spotAvailable: true,
  },
  AUD: {
    exampleTWD: 30000,
    foreignAtCash: 1368,
    foreignAtMarketMid: 1395,
    foreignAtBankMid: 1393,
    diffForeign: 27,
    diffTWD: 572,
    diffPct: 1.9,
    cashSell: 21.93,
    cashBuy: 21.15,
    marketMid: 21.511853,
    bankMid: 21.54,
    spotAvailable: true,
  },
  CAD: {
    exampleTWD: 30000,
    foreignAtCash: 1278,
    foreignAtMarketMid: 1303,
    foreignAtBankMid: 1303,
    diffForeign: 25,
    diffTWD: 578,
    diffPct: 2,
    cashSell: 23.47,
    cashBuy: 22.56,
    marketMid: 23.018138,
    bankMid: 23.015,
    spotAvailable: true,
  },
  SGD: {
    exampleTWD: 30000,
    foreignAtCash: 1163,
    foreignAtMarketMid: 1181,
    foreignAtBankMid: 1184,
    diffForeign: 18,
    diffTWD: 439,
    diffPct: 1.5,
    cashSell: 25.79,
    cashBuy: 24.88,
    marketMid: 25.412961,
    bankMid: 25.335,
    spotAvailable: true,
  },
  CHF: {
    exampleTWD: 30000,
    foreignAtCash: 776,
    foreignAtMarketMid: 785,
    foreignAtBankMid: 788,
    diffForeign: 9,
    diffTWD: 350,
    diffPct: 1.2,
    cashSell: 38.67,
    cashBuy: 37.47,
    marketMid: 38.218995,
    bankMid: 38.07,
    spotAvailable: true,
  },
  NZD: {
    exampleTWD: 30000,
    foreignAtCash: 1650,
    foreignAtMarketMid: 1687,
    foreignAtBankMid: 1690,
    diffForeign: 37,
    diffTWD: 647,
    diffPct: 2.2,
    cashSell: 18.18,
    cashBuy: 17.33,
    marketMid: 17.787897,
    bankMid: 17.755,
    spotAvailable: true,
  },
  THB: {
    exampleTWD: 30000,
    foreignAtCash: 29050,
    foreignAtMarketMid: 30898,
    foreignAtBankMid: 31993,
    diffForeign: 1848,
    diffTWD: 1794,
    diffPct: 6.4,
    cashSell: 1.0327,
    cashBuy: 0.8427,
    marketMid: 0.970944,
    bankMid: 0.9377,
    spotAvailable: true,
  },
  PHP: {
    exampleTWD: 30000,
    foreignAtCash: 51493,
    foreignAtMarketMid: 58147,
    foreignAtBankMid: 58072,
    diffForeign: 6654,
    diffTWD: 3433,
    diffPct: 12.9,
    cashSell: 0.5826,
    cashBuy: 0.4506,
    marketMid: 0.515932,
    bankMid: 0.5166,
    spotAvailable: false,
  },
  IDR: {
    exampleTWD: 30000,
    foreignAtCash: 14084507,
    foreignAtMarketMid: 16708104,
    foreignAtBankMid: 16853933,
    diffForeign: 2623597,
    diffTWD: 4711,
    diffPct: 18.6,
    cashSell: 0.00213,
    cashBuy: 0.00143,
    marketMid: 0.001796,
    bankMid: 0.00178,
    spotAvailable: false,
  },
  MYR: {
    exampleTWD: 30000,
    foreignAtCash: 3540,
    foreignAtMarketMid: 3783,
    foreignAtBankMid: 3890,
    diffForeign: 243,
    diffTWD: 1931,
    diffPct: 6.9,
    cashSell: 8.475,
    cashBuy: 6.95,
    marketMid: 7.92946,
    bankMid: 7.7125,
    spotAvailable: false,
  },
  VND: {
    exampleTWD: 30000,
    foreignAtCash: 20547945,
    foreignAtMarketMid: 23608448,
    foreignAtBankMid: 23904382,
    diffForeign: 3060503,
    diffTWD: 3889,
    diffPct: 14.9,
    cashSell: 0.00146,
    cashBuy: 0.00105,
    marketMid: 0.001271,
    bankMid: 0.001255,
    spotAvailable: false,
  },
} as const;

/** 牌告時間（台北時間，YYYY/MM/DD HH:mm:ss）：臺銀發布時間；來源未提供時為本站檢查時間 */
export const SEO_RATE_EXAMPLES_UPDATE_TIME = '2026/12/24 09:23:00';

/** 與 SEO_RATE_EXAMPLES_UPDATE_TIME 同一時間點的 ISO 8601，供 <time dateTime> */
export const SEO_RATE_EXAMPLES_UPDATE_TIME_ISO = '2026-12-24T01:23:00.000Z';

/** 臺灣銀行牌告發布時間（ISO 8601，供 <time dateTime>；來源未提供時為 null） */
export const SEO_RATE_EXAMPLES_SOURCE_PUBLISHED_AT: string | null = '2026-12-24T01:23:00.000Z';

export const SEO_RATE_EXAMPLES_BOARD_DATE: string | null = '2026-12-24';

/** 生成日期 */
export const SEO_RATE_EXAMPLES_DATE = '2026-12-24';
