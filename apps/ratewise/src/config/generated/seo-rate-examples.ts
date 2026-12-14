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
 * 匯率時間：2026/12/15 01:00:00
 * 生成日期：2026-12-15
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
    foreignAtMarketMid: 907,
    foreignAtBankMid: 910,
    diffForeign: 6,
    diffTWD: 223,
    diffPct: 0.7,
    cashSell: 33.31,
    cashBuy: 32.64,
    marketMid: 33.062223,
    bankMid: 32.975,
    spotAvailable: true,
  },
  JPY: {
    exampleTWD: 30000,
    foreignAtCash: 144370,
    foreignAtMarketMid: 146401,
    foreignAtBankMid: 148957,
    diffForeign: 2031,
    diffTWD: 416,
    diffPct: 1.4,
    cashSell: 0.2078,
    cashBuy: 0.195,
    marketMid: 0.204917,
    bankMid: 0.2014,
    spotAvailable: true,
  },
  EUR: {
    exampleTWD: 30000,
    foreignAtCash: 831,
    foreignAtMarketMid: 842,
    foreignAtBankMid: 847,
    diffForeign: 11,
    diffTWD: 358,
    diffPct: 1.2,
    cashSell: 36.08,
    cashBuy: 34.74,
    marketMid: 35.649353,
    bankMid: 35.41,
    spotAvailable: true,
  },
  GBP: {
    exampleTWD: 30000,
    foreignAtCash: 691,
    foreignAtMarketMid: 703,
    foreignAtBankMid: 708,
    diffForeign: 12,
    diffTWD: 489,
    diffPct: 1.7,
    cashSell: 43.41,
    cashBuy: 41.29,
    marketMid: 42.702195,
    bankMid: 42.35,
    spotAvailable: true,
  },
  CNY: {
    exampleTWD: 30000,
    foreignAtCash: 5999,
    foreignAtMarketMid: 6060,
    foreignAtBankMid: 6098,
    diffForeign: 61,
    diffTWD: 303,
    diffPct: 1,
    cashSell: 5.001,
    cashBuy: 4.839,
    marketMid: 4.950495,
    bankMid: 4.92,
    spotAvailable: true,
  },
  KRW: {
    exampleTWD: 30000,
    foreignAtCash: 1107011,
    foreignAtMarketMid: 1202762,
    foreignAtBankMid: 1192843,
    diffForeign: 95751,
    diffTWD: 2388,
    diffPct: 8.6,
    cashSell: 0.0271,
    cashBuy: 0.0232,
    marketMid: 0.024943,
    bankMid: 0.02515,
    spotAvailable: false,
  },
  HKD: {
    exampleTWD: 30000,
    foreignAtCash: 7031,
    foreignAtMarketMid: 7108,
    foreignAtBankMid: 7203,
    diffForeign: 77,
    diffTWD: 325,
    diffPct: 1.1,
    cashSell: 4.267,
    cashBuy: 4.063,
    marketMid: 4.220798,
    bankMid: 4.165,
    spotAvailable: true,
  },
  AUD: {
    exampleTWD: 30000,
    foreignAtCash: 1381,
    foreignAtMarketMid: 1391,
    foreignAtBankMid: 1406,
    diffForeign: 10,
    diffTWD: 224,
    diffPct: 0.8,
    cashSell: 21.73,
    cashBuy: 20.95,
    marketMid: 21.567528,
    bankMid: 21.34,
    spotAvailable: true,
  },
  CAD: {
    exampleTWD: 30000,
    foreignAtCash: 1287,
    foreignAtMarketMid: 1305,
    foreignAtBankMid: 1313,
    diffForeign: 18,
    diffTWD: 416,
    diffPct: 1.4,
    cashSell: 23.31,
    cashBuy: 22.4,
    marketMid: 22.986392,
    bankMid: 22.855,
    spotAvailable: true,
  },
  SGD: {
    exampleTWD: 30000,
    foreignAtCash: 1164,
    foreignAtMarketMid: 1177,
    foreignAtBankMid: 1185,
    diffForeign: 13,
    diffTWD: 327,
    diffPct: 1.1,
    cashSell: 25.77,
    cashBuy: 24.86,
    marketMid: 25.489396,
    bankMid: 25.315,
    spotAvailable: true,
  },
  CHF: {
    exampleTWD: 30000,
    foreignAtCash: 778,
    foreignAtMarketMid: 783,
    foreignAtBankMid: 790,
    diffForeign: 5,
    diffTWD: 189,
    diffPct: 0.6,
    cashSell: 38.56,
    cashBuy: 37.36,
    marketMid: 38.317112,
    bankMid: 37.96,
    spotAvailable: true,
  },
  NZD: {
    exampleTWD: 30000,
    foreignAtCash: 1662,
    foreignAtMarketMid: 1685,
    foreignAtBankMid: 1702,
    diffForeign: 23,
    diffTWD: 412,
    diffPct: 1.4,
    cashSell: 18.05,
    cashBuy: 17.2,
    marketMid: 17.802147,
    bankMid: 17.625,
    spotAvailable: true,
  },
  THB: {
    exampleTWD: 30000,
    foreignAtCash: 29098,
    foreignAtMarketMid: 30809,
    foreignAtBankMid: 32051,
    diffForeign: 1711,
    diffTWD: 1666,
    diffPct: 5.9,
    cashSell: 1.031,
    cashBuy: 0.841,
    marketMid: 0.973737,
    bankMid: 0.936,
    spotAvailable: true,
  },
  PHP: {
    exampleTWD: 30000,
    foreignAtCash: 51617,
    foreignAtMarketMid: 58149,
    foreignAtBankMid: 58230,
    diffForeign: 6532,
    diffTWD: 3370,
    diffPct: 12.7,
    cashSell: 0.5812,
    cashBuy: 0.4492,
    marketMid: 0.515915,
    bankMid: 0.5152,
    spotAvailable: false,
  },
  IDR: {
    exampleTWD: 30000,
    foreignAtCash: 14423077,
    foreignAtMarketMid: 16704248,
    foreignAtBankMid: 17341040,
    diffForeign: 2281171,
    diffTWD: 4097,
    diffPct: 15.8,
    cashSell: 0.00208,
    cashBuy: 0.00138,
    marketMid: 0.001796,
    bankMid: 0.00173,
    spotAvailable: false,
  },
  MYR: {
    exampleTWD: 30000,
    foreignAtCash: 3564,
    foreignAtMarketMid: 3785,
    foreignAtBankMid: 3919,
    diffForeign: 221,
    diffTWD: 1752,
    diffPct: 6.2,
    cashSell: 8.417,
    cashBuy: 6.892,
    marketMid: 7.925437,
    bankMid: 7.6545,
    spotAvailable: false,
  },
  VND: {
    exampleTWD: 30000,
    foreignAtCash: 20979021,
    foreignAtMarketMid: 23549618,
    foreignAtBankMid: 24489796,
    diffForeign: 2570597,
    diffTWD: 3275,
    diffPct: 12.3,
    cashSell: 0.00143,
    cashBuy: 0.00102,
    marketMid: 0.001274,
    bankMid: 0.001225,
    spotAvailable: false,
  },
} as const;

/** 牌告時間（台北時間，YYYY/MM/DD HH:mm:ss）：臺銀發布時間；來源未提供時為本站檢查時間 */
export const SEO_RATE_EXAMPLES_UPDATE_TIME = '2026/12/15 01:00:00';

/** 與 SEO_RATE_EXAMPLES_UPDATE_TIME 同一時間點的 ISO 8601，供 <time dateTime> */
export const SEO_RATE_EXAMPLES_UPDATE_TIME_ISO = '2026-12-14T17:00:00.000Z';

/** 臺灣銀行牌告發布時間（ISO 8601，供 <time dateTime>；來源未提供時為 null） */
export const SEO_RATE_EXAMPLES_SOURCE_PUBLISHED_AT: string | null = '2026-12-14T17:00:00.000Z';

export const SEO_RATE_EXAMPLES_BOARD_DATE: string | null = '2026-12-15';

/** 生成日期 */
export const SEO_RATE_EXAMPLES_DATE = '2026-12-15';
