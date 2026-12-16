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
 * 匯率時間：2026/12/16 09:25:00
 * 生成日期：2026-12-16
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
    foreignAtCash: 897,
    foreignAtMarketMid: 906,
    foreignAtBankMid: 906,
    diffForeign: 9,
    diffTWD: 293,
    diffPct: 1,
    cashSell: 33.445,
    cashBuy: 32.775,
    marketMid: 33.118066,
    bankMid: 33.11,
    spotAvailable: true,
  },
  JPY: {
    exampleTWD: 30000,
    foreignAtCash: 143747,
    foreignAtMarketMid: 146677,
    foreignAtBankMid: 148295,
    diffForeign: 2930,
    diffTWD: 599,
    diffPct: 2,
    cashSell: 0.2087,
    cashBuy: 0.1959,
    marketMid: 0.204531,
    bankMid: 0.2023,
    spotAvailable: true,
  },
  EUR: {
    exampleTWD: 30000,
    foreignAtCash: 828,
    foreignAtMarketMid: 843,
    foreignAtBankMid: 844,
    diffForeign: 15,
    diffTWD: 517,
    diffPct: 1.8,
    cashSell: 36.23,
    cashBuy: 34.89,
    marketMid: 35.606195,
    bankMid: 35.56,
    spotAvailable: true,
  },
  GBP: {
    exampleTWD: 30000,
    foreignAtCash: 689,
    foreignAtMarketMid: 706,
    foreignAtBankMid: 707,
    diffForeign: 17,
    diffTWD: 687,
    diffPct: 2.3,
    cashSell: 43.51,
    cashBuy: 41.39,
    marketMid: 42.513392,
    bankMid: 42.45,
    spotAvailable: true,
  },
  CNY: {
    exampleTWD: 30000,
    foreignAtCash: 5987,
    foreignAtMarketMid: 6075,
    foreignAtBankMid: 6085,
    diffForeign: 88,
    diffTWD: 435,
    diffPct: 1.5,
    cashSell: 5.011,
    cashBuy: 4.849,
    marketMid: 4.938272,
    bankMid: 4.93,
    spotAvailable: true,
  },
  KRW: {
    exampleTWD: 30000,
    foreignAtCash: 1122754,
    foreignAtMarketMid: 1214861,
    foreignAtBankMid: 1211143,
    diffForeign: 92107,
    diffTWD: 2274,
    diffPct: 8.2,
    cashSell: 0.02672,
    cashBuy: 0.02282,
    marketMid: 0.024694,
    bankMid: 0.02477,
    spotAvailable: false,
  },
  HKD: {
    exampleTWD: 30000,
    foreignAtCash: 7006,
    foreignAtMarketMid: 7100,
    foreignAtBankMid: 7177,
    diffForeign: 94,
    diffTWD: 395,
    diffPct: 1.3,
    cashSell: 4.282,
    cashBuy: 4.078,
    marketMid: 4.225632,
    bankMid: 4.18,
    spotAvailable: true,
  },
  AUD: {
    exampleTWD: 30000,
    foreignAtCash: 1382,
    foreignAtMarketMid: 1407,
    foreignAtBankMid: 1407,
    diffForeign: 25,
    diffTWD: 538,
    diffPct: 1.8,
    cashSell: 21.71,
    cashBuy: 20.93,
    marketMid: 21.320598,
    bankMid: 21.32,
    spotAvailable: true,
  },
  CAD: {
    exampleTWD: 30000,
    foreignAtCash: 1281,
    foreignAtMarketMid: 1307,
    foreignAtBankMid: 1306,
    diffForeign: 26,
    diffTWD: 587,
    diffPct: 2,
    cashSell: 23.42,
    cashBuy: 22.51,
    marketMid: 22.962113,
    bankMid: 22.965,
    spotAvailable: true,
  },
  SGD: {
    exampleTWD: 30000,
    foreignAtCash: 1161,
    foreignAtMarketMid: 1178,
    foreignAtBankMid: 1181,
    diffForeign: 17,
    diffTWD: 454,
    diffPct: 1.5,
    cashSell: 25.85,
    cashBuy: 24.94,
    marketMid: 25.458897,
    bankMid: 25.395,
    spotAvailable: true,
  },
  CHF: {
    exampleTWD: 30000,
    foreignAtCash: 777,
    foreignAtMarketMid: 786,
    foreignAtBankMid: 789,
    diffForeign: 9,
    diffTWD: 365,
    diffPct: 1.2,
    cashSell: 38.62,
    cashBuy: 37.42,
    marketMid: 38.150465,
    bankMid: 38.02,
    spotAvailable: true,
  },
  NZD: {
    exampleTWD: 30000,
    foreignAtCash: 1652,
    foreignAtMarketMid: 1690,
    foreignAtBankMid: 1692,
    diffForeign: 38,
    diffTWD: 683,
    diffPct: 2.3,
    cashSell: 18.16,
    cashBuy: 17.31,
    marketMid: 17.746544,
    bankMid: 17.735,
    spotAvailable: true,
  },
  THB: {
    exampleTWD: 30000,
    foreignAtCash: 28893,
    foreignAtMarketMid: 30773,
    foreignAtBankMid: 31803,
    diffForeign: 1880,
    diffTWD: 1832,
    diffPct: 6.5,
    cashSell: 1.0383,
    cashBuy: 0.8483,
    marketMid: 0.974894,
    bankMid: 0.9433,
    spotAvailable: true,
  },
  PHP: {
    exampleTWD: 30000,
    foreignAtCash: 51300,
    foreignAtMarketMid: 57881,
    foreignAtBankMid: 57826,
    diffForeign: 6581,
    diffTWD: 3411,
    diffPct: 12.8,
    cashSell: 0.5848,
    cashBuy: 0.4528,
    marketMid: 0.518302,
    bankMid: 0.5188,
    spotAvailable: false,
  },
  IDR: {
    exampleTWD: 30000,
    foreignAtCash: 14084507,
    foreignAtMarketMid: 16698132,
    foreignAtBankMid: 16853933,
    diffForeign: 2613625,
    diffTWD: 4696,
    diffPct: 18.6,
    cashSell: 0.00213,
    cashBuy: 0.00143,
    marketMid: 0.001797,
    bankMid: 0.00178,
    spotAvailable: false,
  },
  MYR: {
    exampleTWD: 30000,
    foreignAtCash: 3551,
    foreignAtMarketMid: 3788,
    foreignAtBankMid: 3903,
    diffForeign: 237,
    diffTWD: 1874,
    diffPct: 6.7,
    cashSell: 8.448,
    cashBuy: 6.923,
    marketMid: 7.920353,
    bankMid: 7.6855,
    spotAvailable: false,
  },
  VND: {
    exampleTWD: 30000,
    foreignAtCash: 20547945,
    foreignAtMarketMid: 23599643,
    foreignAtBankMid: 23904382,
    diffForeign: 3051698,
    diffTWD: 3879,
    diffPct: 14.9,
    cashSell: 0.00146,
    cashBuy: 0.00105,
    marketMid: 0.001271,
    bankMid: 0.001255,
    spotAvailable: false,
  },
} as const;

/** 牌告時間（台北時間，YYYY/MM/DD HH:mm:ss）：臺銀發布時間；來源未提供時為本站檢查時間 */
export const SEO_RATE_EXAMPLES_UPDATE_TIME = '2026/12/16 09:25:00';

/** 與 SEO_RATE_EXAMPLES_UPDATE_TIME 同一時間點的 ISO 8601，供 <time dateTime> */
export const SEO_RATE_EXAMPLES_UPDATE_TIME_ISO = '2026-12-16T01:25:00.000Z';

/** 臺灣銀行牌告發布時間（ISO 8601，供 <time dateTime>；來源未提供時為 null） */
export const SEO_RATE_EXAMPLES_SOURCE_PUBLISHED_AT: string | null = '2026-12-16T01:25:00.000Z';

export const SEO_RATE_EXAMPLES_BOARD_DATE: string | null = '2026-12-16';

/** 生成日期 */
export const SEO_RATE_EXAMPLES_DATE = '2026-12-16';
