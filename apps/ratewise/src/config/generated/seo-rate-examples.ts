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
 * 匯率時間：2026/12/16 21:01:00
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
    foreignAtCash: 899,
    foreignAtMarketMid: 906,
    foreignAtBankMid: 908,
    diffForeign: 7,
    diffTWD: 226,
    diffPct: 0.8,
    cashSell: 33.37,
    cashBuy: 32.7,
    marketMid: 33.118066,
    bankMid: 33.035,
    spotAvailable: true,
  },
  JPY: {
    exampleTWD: 30000,
    foreignAtCash: 144300,
    foreignAtMarketMid: 146677,
    foreignAtBankMid: 148883,
    diffForeign: 2377,
    diffTWD: 486,
    diffPct: 1.6,
    cashSell: 0.2079,
    cashBuy: 0.1951,
    marketMid: 0.204531,
    bankMid: 0.2015,
    spotAvailable: true,
  },
  EUR: {
    exampleTWD: 30000,
    foreignAtCash: 834,
    foreignAtMarketMid: 843,
    foreignAtBankMid: 850,
    diffForeign: 9,
    diffTWD: 295,
    diffPct: 1,
    cashSell: 35.96,
    cashBuy: 34.62,
    marketMid: 35.606195,
    bankMid: 35.29,
    spotAvailable: true,
  },
  GBP: {
    exampleTWD: 30000,
    foreignAtCash: 695,
    foreignAtMarketMid: 706,
    foreignAtBankMid: 713,
    diffForeign: 11,
    diffTWD: 443,
    diffPct: 1.5,
    cashSell: 43.15,
    cashBuy: 41.03,
    marketMid: 42.513392,
    bankMid: 42.09,
    spotAvailable: true,
  },
  CNY: {
    exampleTWD: 30000,
    foreignAtCash: 6005,
    foreignAtMarketMid: 6075,
    foreignAtBankMid: 6104,
    diffForeign: 70,
    diffTWD: 347,
    diffPct: 1.2,
    cashSell: 4.996,
    cashBuy: 4.834,
    marketMid: 4.938272,
    bankMid: 4.915,
    spotAvailable: true,
  },
  KRW: {
    exampleTWD: 30000,
    foreignAtCash: 1125281,
    foreignAtMarketMid: 1214861,
    foreignAtBankMid: 1214083,
    diffForeign: 89580,
    diffTWD: 2212,
    diffPct: 8,
    cashSell: 0.02666,
    cashBuy: 0.02276,
    marketMid: 0.024694,
    bankMid: 0.02471,
    spotAvailable: false,
  },
  HKD: {
    exampleTWD: 30000,
    foreignAtCash: 7019,
    foreignAtMarketMid: 7100,
    foreignAtBankMid: 7191,
    diffForeign: 81,
    diffTWD: 340,
    diffPct: 1.1,
    cashSell: 4.274,
    cashBuy: 4.07,
    marketMid: 4.225632,
    bankMid: 4.172,
    spotAvailable: true,
  },
  AUD: {
    exampleTWD: 30000,
    foreignAtCash: 1390,
    foreignAtMarketMid: 1407,
    foreignAtBankMid: 1416,
    diffForeign: 17,
    diffTWD: 361,
    diffPct: 1.2,
    cashSell: 21.58,
    cashBuy: 20.8,
    marketMid: 21.320598,
    bankMid: 21.19,
    spotAvailable: true,
  },
  CAD: {
    exampleTWD: 30000,
    foreignAtCash: 1286,
    foreignAtMarketMid: 1307,
    foreignAtBankMid: 1311,
    diffForeign: 21,
    diffTWD: 473,
    diffPct: 1.6,
    cashSell: 23.33,
    cashBuy: 22.42,
    marketMid: 22.962113,
    bankMid: 22.875,
    spotAvailable: true,
  },
  SGD: {
    exampleTWD: 30000,
    foreignAtCash: 1166,
    foreignAtMarketMid: 1178,
    foreignAtBankMid: 1186,
    diffForeign: 12,
    diffTWD: 328,
    diffPct: 1.1,
    cashSell: 25.74,
    cashBuy: 24.83,
    marketMid: 25.458897,
    bankMid: 25.285,
    spotAvailable: true,
  },
  CHF: {
    exampleTWD: 30000,
    foreignAtCash: 781,
    foreignAtMarketMid: 786,
    foreignAtBankMid: 794,
    diffForeign: 5,
    diffTWD: 187,
    diffPct: 0.6,
    cashSell: 38.39,
    cashBuy: 37.19,
    marketMid: 38.150465,
    bankMid: 37.79,
    spotAvailable: true,
  },
  NZD: {
    exampleTWD: 30000,
    foreignAtCash: 1664,
    foreignAtMarketMid: 1690,
    foreignAtBankMid: 1704,
    diffForeign: 26,
    diffTWD: 472,
    diffPct: 1.6,
    cashSell: 18.03,
    cashBuy: 17.18,
    marketMid: 17.746544,
    bankMid: 17.605,
    spotAvailable: true,
  },
  THB: {
    exampleTWD: 30000,
    foreignAtCash: 28974,
    foreignAtMarketMid: 30773,
    foreignAtBankMid: 31901,
    diffForeign: 1799,
    diffTWD: 1753,
    diffPct: 6.2,
    cashSell: 1.0354,
    cashBuy: 0.8454,
    marketMid: 0.974894,
    bankMid: 0.9404,
    spotAvailable: true,
  },
  PHP: {
    exampleTWD: 30000,
    foreignAtCash: 51458,
    foreignAtMarketMid: 57881,
    foreignAtBankMid: 58027,
    diffForeign: 6423,
    diffTWD: 3329,
    diffPct: 12.5,
    cashSell: 0.583,
    cashBuy: 0.451,
    marketMid: 0.518302,
    bankMid: 0.517,
    spotAvailable: false,
  },
  IDR: {
    exampleTWD: 30000,
    foreignAtCash: 14423077,
    foreignAtMarketMid: 16698132,
    foreignAtBankMid: 17341040,
    diffForeign: 2275055,
    diffTWD: 4087,
    diffPct: 15.8,
    cashSell: 0.00208,
    cashBuy: 0.00138,
    marketMid: 0.001797,
    bankMid: 0.00173,
    spotAvailable: false,
  },
  MYR: {
    exampleTWD: 30000,
    foreignAtCash: 3566,
    foreignAtMarketMid: 3788,
    foreignAtBankMid: 3921,
    diffForeign: 222,
    diffTWD: 1757,
    diffPct: 6.2,
    cashSell: 8.413,
    cashBuy: 6.888,
    marketMid: 7.920353,
    bankMid: 7.6505,
    spotAvailable: false,
  },
  VND: {
    exampleTWD: 30000,
    foreignAtCash: 20979021,
    foreignAtMarketMid: 23599643,
    foreignAtBankMid: 24489796,
    diffForeign: 2620622,
    diffTWD: 3331,
    diffPct: 12.5,
    cashSell: 0.00143,
    cashBuy: 0.00102,
    marketMid: 0.001271,
    bankMid: 0.001225,
    spotAvailable: false,
  },
} as const;

/** 牌告時間（台北時間，YYYY/MM/DD HH:mm:ss）：臺銀發布時間；來源未提供時為本站檢查時間 */
export const SEO_RATE_EXAMPLES_UPDATE_TIME = '2026/12/16 21:01:00';

/** 與 SEO_RATE_EXAMPLES_UPDATE_TIME 同一時間點的 ISO 8601，供 <time dateTime> */
export const SEO_RATE_EXAMPLES_UPDATE_TIME_ISO = '2026-12-16T13:01:00.000Z';

/** 臺灣銀行牌告發布時間（ISO 8601，供 <time dateTime>；來源未提供時為 null） */
export const SEO_RATE_EXAMPLES_SOURCE_PUBLISHED_AT: string | null = '2026-12-16T13:01:00.000Z';

export const SEO_RATE_EXAMPLES_BOARD_DATE: string | null = '2026-12-16';

/** 生成日期 */
export const SEO_RATE_EXAMPLES_DATE = '2026-12-16';
