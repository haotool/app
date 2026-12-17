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
 * 匯率時間：2026/12/17 16:20:00
 * 生成日期：2026-12-17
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
    foreignAtCash: 898,
    foreignAtMarketMid: 906,
    foreignAtBankMid: 908,
    diffForeign: 8,
    diffTWD: 258,
    diffPct: 0.9,
    cashSell: 33.39,
    cashBuy: 32.72,
    marketMid: 33.102718,
    bankMid: 33.055,
    spotAvailable: true,
  },
  JPY: {
    exampleTWD: 30000,
    foreignAtCash: 144231,
    foreignAtMarketMid: 146827,
    foreignAtBankMid: 148810,
    diffForeign: 2596,
    diffTWD: 530,
    diffPct: 1.8,
    cashSell: 0.208,
    cashBuy: 0.1952,
    marketMid: 0.204323,
    bankMid: 0.2016,
    spotAvailable: true,
  },
  EUR: {
    exampleTWD: 30000,
    foreignAtCash: 835,
    foreignAtMarketMid: 846,
    foreignAtBankMid: 851,
    diffForeign: 11,
    diffTWD: 391,
    diffPct: 1.3,
    cashSell: 35.93,
    cashBuy: 34.59,
    marketMid: 35.46225,
    bankMid: 35.26,
    spotAvailable: true,
  },
  GBP: {
    exampleTWD: 30000,
    foreignAtCash: 694,
    foreignAtMarketMid: 709,
    foreignAtBankMid: 712,
    diffForeign: 15,
    diffTWD: 620,
    diffPct: 2.1,
    cashSell: 43.22,
    cashBuy: 41.1,
    marketMid: 42.326251,
    bankMid: 42.16,
    spotAvailable: true,
  },
  CNY: {
    exampleTWD: 30000,
    foreignAtCash: 6004,
    foreignAtMarketMid: 6072,
    foreignAtBankMid: 6103,
    diffForeign: 68,
    diffTWD: 338,
    diffPct: 1.1,
    cashSell: 4.997,
    cashBuy: 4.835,
    marketMid: 4.940711,
    bankMid: 4.916,
    spotAvailable: true,
  },
  KRW: {
    exampleTWD: 30000,
    foreignAtCash: 1121076,
    foreignAtMarketMid: 1227908,
    foreignAtBankMid: 1209190,
    diffForeign: 106832,
    diffTWD: 2610,
    diffPct: 9.5,
    cashSell: 0.02676,
    cashBuy: 0.02286,
    marketMid: 0.024432,
    bankMid: 0.02481,
    spotAvailable: false,
  },
  HKD: {
    exampleTWD: 30000,
    foreignAtCash: 7016,
    foreignAtMarketMid: 7097,
    foreignAtBankMid: 7187,
    diffForeign: 81,
    diffTWD: 342,
    diffPct: 1.2,
    cashSell: 4.276,
    cashBuy: 4.072,
    marketMid: 4.227275,
    bankMid: 4.174,
    spotAvailable: true,
  },
  AUD: {
    exampleTWD: 30000,
    foreignAtCash: 1389,
    foreignAtMarketMid: 1418,
    foreignAtBankMid: 1414,
    diffForeign: 29,
    diffTWD: 609,
    diffPct: 2.1,
    cashSell: 21.6,
    cashBuy: 20.82,
    marketMid: 21.161782,
    bankMid: 21.21,
    spotAvailable: true,
  },
  CAD: {
    exampleTWD: 30000,
    foreignAtCash: 1286,
    foreignAtMarketMid: 1309,
    foreignAtBankMid: 1312,
    diffForeign: 23,
    diffTWD: 516,
    diffPct: 1.7,
    cashSell: 23.32,
    cashBuy: 22.41,
    marketMid: 22.918959,
    bankMid: 22.865,
    spotAvailable: true,
  },
  SGD: {
    exampleTWD: 30000,
    foreignAtCash: 1166,
    foreignAtMarketMid: 1180,
    foreignAtBankMid: 1187,
    diffForeign: 14,
    diffTWD: 357,
    diffPct: 1.2,
    cashSell: 25.73,
    cashBuy: 24.82,
    marketMid: 25.423944,
    bankMid: 25.275,
    spotAvailable: true,
  },
  CHF: {
    exampleTWD: 30000,
    foreignAtCash: 782,
    foreignAtMarketMid: 789,
    foreignAtBankMid: 795,
    diffForeign: 7,
    diffTWD: 254,
    diffPct: 0.9,
    cashSell: 38.34,
    cashBuy: 37.14,
    marketMid: 38.015586,
    bankMid: 37.74,
    spotAvailable: true,
  },
  NZD: {
    exampleTWD: 30000,
    foreignAtCash: 1670,
    foreignAtMarketMid: 1703,
    foreignAtBankMid: 1711,
    diffForeign: 33,
    diffTWD: 579,
    diffPct: 2,
    cashSell: 17.96,
    cashBuy: 17.11,
    marketMid: 17.613386,
    bankMid: 17.535,
    spotAvailable: true,
  },
  THB: {
    exampleTWD: 30000,
    foreignAtCash: 29056,
    foreignAtMarketMid: 30813,
    foreignAtBankMid: 32000,
    diffForeign: 1757,
    diffTWD: 1711,
    diffPct: 6,
    cashSell: 1.0325,
    cashBuy: 0.8425,
    marketMid: 0.9736,
    bankMid: 0.9375,
    spotAvailable: true,
  },
  PHP: {
    exampleTWD: 30000,
    foreignAtCash: 51546,
    foreignAtMarketMid: 58156,
    foreignAtBankMid: 58140,
    diffForeign: 6610,
    diffTWD: 3410,
    diffPct: 12.8,
    cashSell: 0.582,
    cashBuy: 0.45,
    marketMid: 0.515856,
    bankMid: 0.516,
    spotAvailable: false,
  },
  IDR: {
    exampleTWD: 30000,
    foreignAtCash: 14423077,
    foreignAtMarketMid: 16677005,
    foreignAtBankMid: 17341040,
    diffForeign: 2253928,
    diffTWD: 4055,
    diffPct: 15.6,
    cashSell: 0.00208,
    cashBuy: 0.00138,
    marketMid: 0.001799,
    bankMid: 0.00173,
    spotAvailable: false,
  },
  MYR: {
    exampleTWD: 30000,
    foreignAtCash: 3570,
    foreignAtMarketMid: 3789,
    foreignAtBankMid: 3926,
    diffForeign: 219,
    diffTWD: 1733,
    diffPct: 6.1,
    cashSell: 8.403,
    cashBuy: 6.878,
    marketMid: 7.917468,
    bankMid: 7.6405,
    spotAvailable: false,
  },
  VND: {
    exampleTWD: 30000,
    foreignAtCash: 20979021,
    foreignAtMarketMid: 23602096,
    foreignAtBankMid: 24489796,
    diffForeign: 2623075,
    diffTWD: 3334,
    diffPct: 12.5,
    cashSell: 0.00143,
    cashBuy: 0.00102,
    marketMid: 0.001271,
    bankMid: 0.001225,
    spotAvailable: false,
  },
} as const;

/** 牌告時間（台北時間，YYYY/MM/DD HH:mm:ss）：臺銀發布時間；來源未提供時為本站檢查時間 */
export const SEO_RATE_EXAMPLES_UPDATE_TIME = '2026/12/17 16:20:00';

/** 與 SEO_RATE_EXAMPLES_UPDATE_TIME 同一時間點的 ISO 8601，供 <time dateTime> */
export const SEO_RATE_EXAMPLES_UPDATE_TIME_ISO = '2026-12-17T08:20:00.000Z';

/** 臺灣銀行牌告發布時間（ISO 8601，供 <time dateTime>；來源未提供時為 null） */
export const SEO_RATE_EXAMPLES_SOURCE_PUBLISHED_AT: string | null = '2026-12-17T08:20:00.000Z';

export const SEO_RATE_EXAMPLES_BOARD_DATE: string | null = '2026-12-17';

/** 生成日期 */
export const SEO_RATE_EXAMPLES_DATE = '2026-12-17';
