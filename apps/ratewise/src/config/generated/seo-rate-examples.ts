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
 * 匯率時間：2026/12/11 00:40:00
 * 生成日期：2026-12-11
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
    foreignAtCash: 902,
    foreignAtMarketMid: 908,
    foreignAtBankMid: 911,
    diffForeign: 6,
    diffTWD: 216,
    diffPct: 0.7,
    cashSell: 33.27,
    cashBuy: 32.6,
    marketMid: 33.030553,
    bankMid: 32.935,
    spotAvailable: true,
  },
  JPY: {
    exampleTWD: 30000,
    foreignAtCash: 144231,
    foreignAtMarketMid: 146430,
    foreignAtBankMid: 148810,
    diffForeign: 2199,
    diffTWD: 450,
    diffPct: 1.5,
    cashSell: 0.208,
    cashBuy: 0.1952,
    marketMid: 0.204877,
    bankMid: 0.2016,
    spotAvailable: true,
  },
  EUR: {
    exampleTWD: 30000,
    foreignAtCash: 830,
    foreignAtMarketMid: 835,
    foreignAtBankMid: 845,
    diffForeign: 5,
    diffTWD: 187,
    diffPct: 0.6,
    cashSell: 36.16,
    cashBuy: 34.82,
    marketMid: 35.935029,
    bankMid: 35.49,
    spotAvailable: true,
  },
  GBP: {
    exampleTWD: 30000,
    foreignAtCash: 687,
    foreignAtMarketMid: 696,
    foreignAtBankMid: 704,
    diffForeign: 9,
    diffTWD: 408,
    diffPct: 1.4,
    cashSell: 43.67,
    cashBuy: 41.55,
    marketMid: 43.075598,
    bankMid: 42.61,
    spotAvailable: true,
  },
  CNY: {
    exampleTWD: 30000,
    foreignAtCash: 5990,
    foreignAtMarketMid: 6069,
    foreignAtBankMid: 6089,
    diffForeign: 79,
    diffTWD: 388,
    diffPct: 1.3,
    cashSell: 5.008,
    cashBuy: 4.846,
    marketMid: 4.943154,
    bankMid: 4.927,
    spotAvailable: true,
  },
  KRW: {
    exampleTWD: 30000,
    foreignAtCash: 1109057,
    foreignAtMarketMid: 1198070,
    foreignAtBankMid: 1195219,
    diffForeign: 89013,
    diffTWD: 2229,
    diffPct: 8,
    cashSell: 0.02705,
    cashBuy: 0.02315,
    marketMid: 0.02504,
    bankMid: 0.0251,
    spotAvailable: false,
  },
  HKD: {
    exampleTWD: 30000,
    foreignAtCash: 7039,
    foreignAtMarketMid: 7112,
    foreignAtBankMid: 7212,
    diffForeign: 73,
    diffTWD: 308,
    diffPct: 1,
    cashSell: 4.262,
    cashBuy: 4.058,
    marketMid: 4.218181,
    bankMid: 4.16,
    spotAvailable: true,
  },
  AUD: {
    exampleTWD: 30000,
    foreignAtCash: 1368,
    foreignAtMarketMid: 1377,
    foreignAtBankMid: 1393,
    diffForeign: 9,
    diffTWD: 196,
    diffPct: 0.7,
    cashSell: 21.93,
    cashBuy: 21.15,
    marketMid: 21.786967,
    bankMid: 21.54,
    spotAvailable: true,
  },
  CAD: {
    exampleTWD: 30000,
    foreignAtCash: 1284,
    foreignAtMarketMid: 1297,
    foreignAtBankMid: 1310,
    diffForeign: 13,
    diffTWD: 303,
    diffPct: 1,
    cashSell: 23.36,
    cashBuy: 22.45,
    marketMid: 23.124061,
    bankMid: 22.905,
    spotAvailable: true,
  },
  SGD: {
    exampleTWD: 30000,
    foreignAtCash: 1164,
    foreignAtMarketMid: 1174,
    foreignAtBankMid: 1185,
    diffForeign: 10,
    diffTWD: 265,
    diffPct: 0.9,
    cashSell: 25.78,
    cashBuy: 24.87,
    marketMid: 25.551922,
    bankMid: 25.325,
    spotAvailable: true,
  },
  CHF: {
    exampleTWD: 30000,
    foreignAtCash: 776,
    foreignAtMarketMid: 776,
    foreignAtBankMid: 789,
    diffForeign: 0,
    diffTWD: 4,
    diffPct: 0,
    cashSell: 38.64,
    cashBuy: 37.44,
    marketMid: 38.635398,
    bankMid: 38.04,
    spotAvailable: true,
  },
  NZD: {
    exampleTWD: 30000,
    foreignAtCash: 1650,
    foreignAtMarketMid: 1671,
    foreignAtBankMid: 1690,
    diffForeign: 21,
    diffTWD: 380,
    diffPct: 1.3,
    cashSell: 18.18,
    cashBuy: 17.33,
    marketMid: 17.949777,
    bankMid: 17.755,
    spotAvailable: true,
  },
  THB: {
    exampleTWD: 30000,
    foreignAtCash: 29070,
    foreignAtMarketMid: 30764,
    foreignAtBankMid: 32017,
    diffForeign: 1694,
    diffTWD: 1653,
    diffPct: 5.8,
    cashSell: 1.032,
    cashBuy: 0.842,
    marketMid: 0.975151,
    bankMid: 0.937,
    spotAvailable: true,
  },
  PHP: {
    exampleTWD: 30000,
    foreignAtCash: 51644,
    foreignAtMarketMid: 58325,
    foreignAtBankMid: 58264,
    diffForeign: 6681,
    diffTWD: 3437,
    diffPct: 12.9,
    cashSell: 0.5809,
    cashBuy: 0.4489,
    marketMid: 0.514356,
    bankMid: 0.5149,
    spotAvailable: false,
  },
  IDR: {
    exampleTWD: 30000,
    foreignAtCash: 14423077,
    foreignAtMarketMid: 16672754,
    foreignAtBankMid: 17341040,
    diffForeign: 2249677,
    diffTWD: 4048,
    diffPct: 15.6,
    cashSell: 0.00208,
    cashBuy: 0.00138,
    marketMid: 0.001799,
    bankMid: 0.00173,
    spotAvailable: false,
  },
  MYR: {
    exampleTWD: 30000,
    foreignAtCash: 3548,
    foreignAtMarketMid: 3758,
    foreignAtBankMid: 3899,
    diffForeign: 210,
    diffTWD: 1675,
    diffPct: 5.9,
    cashSell: 8.456,
    cashBuy: 6.931,
    marketMid: 7.983904,
    bankMid: 7.6935,
    spotAvailable: false,
  },
  VND: {
    exampleTWD: 30000,
    foreignAtCash: 20979021,
    foreignAtMarketMid: 23569865,
    foreignAtBankMid: 24489796,
    diffForeign: 2590844,
    diffTWD: 3298,
    diffPct: 12.3,
    cashSell: 0.00143,
    cashBuy: 0.00102,
    marketMid: 0.001273,
    bankMid: 0.001225,
    spotAvailable: false,
  },
} as const;

/** 牌告時間（台北時間，YYYY/MM/DD HH:mm:ss）：臺銀發布時間；來源未提供時為本站檢查時間 */
export const SEO_RATE_EXAMPLES_UPDATE_TIME = '2026/12/11 00:40:00';

/** 與 SEO_RATE_EXAMPLES_UPDATE_TIME 同一時間點的 ISO 8601，供 <time dateTime> */
export const SEO_RATE_EXAMPLES_UPDATE_TIME_ISO = '2026-12-10T16:40:00.000Z';

/** 臺灣銀行牌告發布時間（ISO 8601，供 <time dateTime>；來源未提供時為 null） */
export const SEO_RATE_EXAMPLES_SOURCE_PUBLISHED_AT: string | null = '2026-12-10T16:40:00.000Z';

export const SEO_RATE_EXAMPLES_BOARD_DATE: string | null = '2026-12-11';

/** 生成日期 */
export const SEO_RATE_EXAMPLES_DATE = '2026-12-11';
