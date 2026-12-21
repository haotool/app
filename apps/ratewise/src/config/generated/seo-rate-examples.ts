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
 * 匯率時間：2026/12/21 16:24:00
 * 生成日期：2026-12-21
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
    foreignAtCash: 901,
    foreignAtMarketMid: 906,
    foreignAtBankMid: 910,
    diffForeign: 5,
    diffTWD: 173,
    diffPct: 0.6,
    cashSell: 33.305,
    cashBuy: 32.635,
    marketMid: 33.112583,
    bankMid: 32.97,
    spotAvailable: true,
  },
  JPY: {
    exampleTWD: 30000,
    foreignAtCash: 144231,
    foreignAtMarketMid: 146611,
    foreignAtBankMid: 148810,
    diffForeign: 2380,
    diffTWD: 487,
    diffPct: 1.7,
    cashSell: 0.208,
    cashBuy: 0.1952,
    marketMid: 0.204623,
    bankMid: 0.2016,
    spotAvailable: true,
  },
  EUR: {
    exampleTWD: 30000,
    foreignAtCash: 838,
    foreignAtMarketMid: 849,
    foreignAtBankMid: 854,
    diffForeign: 11,
    diffTWD: 388,
    diffPct: 1.3,
    cashSell: 35.8,
    cashBuy: 34.46,
    marketMid: 35.336938,
    bankMid: 35.13,
    spotAvailable: true,
  },
  GBP: {
    exampleTWD: 30000,
    foreignAtCash: 696,
    foreignAtMarketMid: 709,
    foreignAtBankMid: 714,
    diffForeign: 13,
    diffTWD: 559,
    diffPct: 1.9,
    cashSell: 43.1,
    cashBuy: 40.98,
    marketMid: 42.297606,
    bankMid: 42.04,
    spotAvailable: true,
  },
  CNY: {
    exampleTWD: 30000,
    foreignAtCash: 6017,
    foreignAtMarketMid: 6087,
    foreignAtBankMid: 6116,
    diffForeign: 70,
    diffTWD: 346,
    diffPct: 1.2,
    cashSell: 4.986,
    cashBuy: 4.824,
    marketMid: 4.928536,
    bankMid: 4.905,
    spotAvailable: true,
  },
  KRW: {
    exampleTWD: 30000,
    foreignAtCash: 1114413,
    foreignAtMarketMid: 1215586,
    foreignAtBankMid: 1201442,
    diffForeign: 101173,
    diffTWD: 2497,
    diffPct: 9.1,
    cashSell: 0.02692,
    cashBuy: 0.02302,
    marketMid: 0.024679,
    bankMid: 0.02497,
    spotAvailable: false,
  },
  HKD: {
    exampleTWD: 30000,
    foreignAtCash: 7031,
    foreignAtMarketMid: 7102,
    foreignAtBankMid: 7203,
    diffForeign: 71,
    diffTWD: 303,
    diffPct: 1,
    cashSell: 4.267,
    cashBuy: 4.063,
    marketMid: 4.223865,
    bankMid: 4.165,
    spotAvailable: true,
  },
  AUD: {
    exampleTWD: 30000,
    foreignAtCash: 1376,
    foreignAtMarketMid: 1401,
    foreignAtBankMid: 1401,
    diffForeign: 25,
    diffTWD: 532,
    diffPct: 1.8,
    cashSell: 21.8,
    cashBuy: 21.02,
    marketMid: 21.413735,
    bankMid: 21.41,
    spotAvailable: true,
  },
  CAD: {
    exampleTWD: 30000,
    foreignAtCash: 1285,
    foreignAtMarketMid: 1307,
    foreignAtBankMid: 1311,
    diffForeign: 22,
    diffTWD: 496,
    diffPct: 1.7,
    cashSell: 23.34,
    cashBuy: 22.43,
    marketMid: 22.954206,
    bankMid: 22.885,
    spotAvailable: true,
  },
  SGD: {
    exampleTWD: 30000,
    foreignAtCash: 1168,
    foreignAtMarketMid: 1180,
    foreignAtBankMid: 1189,
    diffForeign: 12,
    diffTWD: 321,
    diffPct: 1.1,
    cashSell: 25.69,
    cashBuy: 24.78,
    marketMid: 25.414898,
    bankMid: 25.235,
    spotAvailable: true,
  },
  CHF: {
    exampleTWD: 30000,
    foreignAtCash: 781,
    foreignAtMarketMid: 787,
    foreignAtBankMid: 793,
    diffForeign: 6,
    diffTWD: 246,
    diffPct: 0.8,
    cashSell: 38.42,
    cashBuy: 37.22,
    marketMid: 38.1054,
    bankMid: 37.82,
    spotAvailable: true,
  },
  NZD: {
    exampleTWD: 30000,
    foreignAtCash: 1660,
    foreignAtMarketMid: 1691,
    foreignAtBankMid: 1700,
    diffForeign: 31,
    diffTWD: 549,
    diffPct: 1.9,
    cashSell: 18.07,
    cashBuy: 17.22,
    marketMid: 17.739618,
    bankMid: 17.645,
    spotAvailable: true,
  },
  THB: {
    exampleTWD: 30000,
    foreignAtCash: 29237,
    foreignAtMarketMid: 31021,
    foreignAtBankMid: 32220,
    diffForeign: 1784,
    diffTWD: 1725,
    diffPct: 6.1,
    cashSell: 1.0261,
    cashBuy: 0.8361,
    marketMid: 0.967091,
    bankMid: 0.9311,
    spotAvailable: true,
  },
  PHP: {
    exampleTWD: 30000,
    foreignAtCash: 51706,
    foreignAtMarketMid: 58104,
    foreignAtBankMid: 58343,
    diffForeign: 6398,
    diffTWD: 3303,
    diffPct: 12.4,
    cashSell: 0.5802,
    cashBuy: 0.4482,
    marketMid: 0.516316,
    bankMid: 0.5142,
    spotAvailable: false,
  },
  IDR: {
    exampleTWD: 30000,
    foreignAtCash: 14423077,
    foreignAtMarketMid: 16692791,
    foreignAtBankMid: 17341040,
    diffForeign: 2269714,
    diffTWD: 4079,
    diffPct: 15.7,
    cashSell: 0.00208,
    cashBuy: 0.00138,
    marketMid: 0.001797,
    bankMid: 0.00173,
    spotAvailable: false,
  },
  MYR: {
    exampleTWD: 30000,
    foreignAtCash: 3575,
    foreignAtMarketMid: 3794,
    foreignAtBankMid: 3933,
    diffForeign: 219,
    diffTWD: 1728,
    diffPct: 6.1,
    cashSell: 8.391,
    cashBuy: 6.866,
    marketMid: 7.907639,
    bankMid: 7.6285,
    spotAvailable: false,
  },
  VND: {
    exampleTWD: 30000,
    foreignAtCash: 20979021,
    foreignAtMarketMid: 23605497,
    foreignAtBankMid: 24489796,
    diffForeign: 2626476,
    diffTWD: 3338,
    diffPct: 12.5,
    cashSell: 0.00143,
    cashBuy: 0.00102,
    marketMid: 0.001271,
    bankMid: 0.001225,
    spotAvailable: false,
  },
} as const;

/** 牌告時間（台北時間，YYYY/MM/DD HH:mm:ss）：臺銀發布時間；來源未提供時為本站檢查時間 */
export const SEO_RATE_EXAMPLES_UPDATE_TIME = '2026/12/21 16:24:00';

/** 與 SEO_RATE_EXAMPLES_UPDATE_TIME 同一時間點的 ISO 8601，供 <time dateTime> */
export const SEO_RATE_EXAMPLES_UPDATE_TIME_ISO = '2026-12-21T08:24:00.000Z';

/** 臺灣銀行牌告發布時間（ISO 8601，供 <time dateTime>；來源未提供時為 null） */
export const SEO_RATE_EXAMPLES_SOURCE_PUBLISHED_AT: string | null = '2026-12-21T08:24:00.000Z';

export const SEO_RATE_EXAMPLES_BOARD_DATE: string | null = '2026-12-21';

/** 生成日期 */
export const SEO_RATE_EXAMPLES_DATE = '2026-12-21';
