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
 * 匯率時間：2026/12/24 16:21:00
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
    foreignAtCash: 901,
    foreignAtMarketMid: 906,
    foreignAtBankMid: 910,
    diffForeign: 5,
    diffTWD: 191,
    diffPct: 0.6,
    cashSell: 33.31,
    cashBuy: 32.64,
    marketMid: 33.098335,
    bankMid: 32.975,
    spotAvailable: true,
  },
  JPY: {
    exampleTWD: 30000,
    foreignAtCash: 144439,
    foreignAtMarketMid: 146783,
    foreignAtBankMid: 149031,
    diffForeign: 2344,
    diffTWD: 479,
    diffPct: 1.6,
    cashSell: 0.2077,
    cashBuy: 0.1949,
    marketMid: 0.204384,
    bankMid: 0.2013,
    spotAvailable: true,
  },
  EUR: {
    exampleTWD: 30000,
    foreignAtCash: 838,
    foreignAtMarketMid: 850,
    foreignAtBankMid: 853,
    diffForeign: 12,
    diffTWD: 423,
    diffPct: 1.4,
    cashSell: 35.82,
    cashBuy: 34.48,
    marketMid: 35.314475,
    bankMid: 35.15,
    spotAvailable: true,
  },
  GBP: {
    exampleTWD: 30000,
    foreignAtCash: 696,
    foreignAtMarketMid: 710,
    foreignAtBankMid: 714,
    diffForeign: 14,
    diffTWD: 605,
    diffPct: 2.1,
    cashSell: 43.1,
    cashBuy: 40.98,
    marketMid: 42.231513,
    bankMid: 42.04,
    spotAvailable: true,
  },
  CNY: {
    exampleTWD: 30000,
    foreignAtCash: 5989,
    foreignAtMarketMid: 6084,
    foreignAtBankMid: 6088,
    diffForeign: 95,
    diffTWD: 467,
    diffPct: 1.6,
    cashSell: 5.009,
    cashBuy: 4.847,
    marketMid: 4.930966,
    bankMid: 4.928,
    spotAvailable: true,
  },
  KRW: {
    exampleTWD: 30000,
    foreignAtCash: 1116487,
    foreignAtMarketMid: 1213009,
    foreignAtBankMid: 1203852,
    diffForeign: 96522,
    diffTWD: 2387,
    diffPct: 8.6,
    cashSell: 0.02687,
    cashBuy: 0.02297,
    marketMid: 0.024732,
    bankMid: 0.02492,
    spotAvailable: false,
  },
  HKD: {
    exampleTWD: 30000,
    foreignAtCash: 7036,
    foreignAtMarketMid: 7107,
    foreignAtBankMid: 7208,
    diffForeign: 71,
    diffTWD: 302,
    diffPct: 1,
    cashSell: 4.264,
    cashBuy: 4.06,
    marketMid: 4.221119,
    bankMid: 4.162,
    spotAvailable: true,
  },
  AUD: {
    exampleTWD: 30000,
    foreignAtCash: 1369,
    foreignAtMarketMid: 1395,
    foreignAtBankMid: 1393,
    diffForeign: 26,
    diffTWD: 559,
    diffPct: 1.9,
    cashSell: 21.92,
    cashBuy: 21.14,
    marketMid: 21.511853,
    bankMid: 21.53,
    spotAvailable: true,
  },
  CAD: {
    exampleTWD: 30000,
    foreignAtCash: 1280,
    foreignAtMarketMid: 1303,
    foreignAtBankMid: 1306,
    diffForeign: 23,
    diffTWD: 527,
    diffPct: 1.8,
    cashSell: 23.43,
    cashBuy: 22.52,
    marketMid: 23.018138,
    bankMid: 22.975,
    spotAvailable: true,
  },
  SGD: {
    exampleTWD: 30000,
    foreignAtCash: 1165,
    foreignAtMarketMid: 1181,
    foreignAtBankMid: 1186,
    diffForeign: 16,
    diffTWD: 404,
    diffPct: 1.4,
    cashSell: 25.76,
    cashBuy: 24.85,
    marketMid: 25.412961,
    bankMid: 25.305,
    spotAvailable: true,
  },
  CHF: {
    exampleTWD: 30000,
    foreignAtCash: 777,
    foreignAtMarketMid: 785,
    foreignAtBankMid: 789,
    diffForeign: 8,
    diffTWD: 304,
    diffPct: 1,
    cashSell: 38.61,
    cashBuy: 37.41,
    marketMid: 38.218995,
    bankMid: 38.01,
    spotAvailable: true,
  },
  NZD: {
    exampleTWD: 30000,
    foreignAtCash: 1651,
    foreignAtMarketMid: 1687,
    foreignAtBankMid: 1691,
    diffForeign: 36,
    diffTWD: 631,
    diffPct: 2.1,
    cashSell: 18.17,
    cashBuy: 17.32,
    marketMid: 17.787897,
    bankMid: 17.745,
    spotAvailable: true,
  },
  THB: {
    exampleTWD: 30000,
    foreignAtCash: 29014,
    foreignAtMarketMid: 30898,
    foreignAtBankMid: 31949,
    diffForeign: 1884,
    diffTWD: 1829,
    diffPct: 6.5,
    cashSell: 1.034,
    cashBuy: 0.844,
    marketMid: 0.970944,
    bankMid: 0.939,
    spotAvailable: true,
  },
  PHP: {
    exampleTWD: 30000,
    foreignAtCash: 51591,
    foreignAtMarketMid: 58147,
    foreignAtBankMid: 58196,
    diffForeign: 6556,
    diffTWD: 3383,
    diffPct: 12.7,
    cashSell: 0.5815,
    cashBuy: 0.4495,
    marketMid: 0.515932,
    bankMid: 0.5155,
    spotAvailable: false,
  },
  IDR: {
    exampleTWD: 30000,
    foreignAtCash: 14423077,
    foreignAtMarketMid: 16708104,
    foreignAtBankMid: 17341040,
    diffForeign: 2285027,
    diffTWD: 4103,
    diffPct: 15.8,
    cashSell: 0.00208,
    cashBuy: 0.00138,
    marketMid: 0.001796,
    bankMid: 0.00173,
    spotAvailable: false,
  },
  MYR: {
    exampleTWD: 30000,
    foreignAtCash: 3551,
    foreignAtMarketMid: 3783,
    foreignAtBankMid: 3903,
    diffForeign: 232,
    diffTWD: 1841,
    diffPct: 6.5,
    cashSell: 8.448,
    cashBuy: 6.923,
    marketMid: 7.92946,
    bankMid: 7.6855,
    spotAvailable: false,
  },
  VND: {
    exampleTWD: 30000,
    foreignAtCash: 20833333,
    foreignAtMarketMid: 23608448,
    foreignAtBankMid: 24291498,
    diffForeign: 2775115,
    diffTWD: 3526,
    diffPct: 13.3,
    cashSell: 0.00144,
    cashBuy: 0.00103,
    marketMid: 0.001271,
    bankMid: 0.001235,
    spotAvailable: false,
  },
} as const;

/** 牌告時間（台北時間，YYYY/MM/DD HH:mm:ss）：臺銀發布時間；來源未提供時為本站檢查時間 */
export const SEO_RATE_EXAMPLES_UPDATE_TIME = '2026/12/24 16:21:00';

/** 與 SEO_RATE_EXAMPLES_UPDATE_TIME 同一時間點的 ISO 8601，供 <time dateTime> */
export const SEO_RATE_EXAMPLES_UPDATE_TIME_ISO = '2026-12-24T08:21:00.000Z';

/** 臺灣銀行牌告發布時間（ISO 8601，供 <time dateTime>；來源未提供時為 null） */
export const SEO_RATE_EXAMPLES_SOURCE_PUBLISHED_AT: string | null = '2026-12-24T08:21:00.000Z';

export const SEO_RATE_EXAMPLES_BOARD_DATE: string | null = '2026-12-24';

/** 生成日期 */
export const SEO_RATE_EXAMPLES_DATE = '2026-12-24';
