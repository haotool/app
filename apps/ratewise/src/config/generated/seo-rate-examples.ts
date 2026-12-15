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
 * 匯率時間：2026/12/16 04:23:00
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
    foreignAtMarketMid: 907,
    foreignAtBankMid: 908,
    diffForeign: 8,
    diffTWD: 269,
    diffPct: 0.9,
    cashSell: 33.38,
    cashBuy: 32.71,
    marketMid: 33.080816,
    bankMid: 33.045,
    spotAvailable: true,
  },
  JPY: {
    exampleTWD: 30000,
    foreignAtCash: 144023,
    foreignAtMarketMid: 146759,
    foreignAtBankMid: 148588,
    diffForeign: 2736,
    diffTWD: 559,
    diffPct: 1.9,
    cashSell: 0.2083,
    cashBuy: 0.1955,
    marketMid: 0.204417,
    bankMid: 0.2019,
    spotAvailable: true,
  },
  EUR: {
    exampleTWD: 30000,
    foreignAtCash: 829,
    foreignAtMarketMid: 844,
    foreignAtBankMid: 845,
    diffForeign: 15,
    diffTWD: 525,
    diffPct: 1.8,
    cashSell: 36.18,
    cashBuy: 34.84,
    marketMid: 35.546708,
    bankMid: 35.51,
    spotAvailable: true,
  },
  GBP: {
    exampleTWD: 30000,
    foreignAtCash: 690,
    foreignAtMarketMid: 705,
    foreignAtBankMid: 707,
    diffForeign: 15,
    diffTWD: 645,
    diffPct: 2.2,
    cashSell: 43.47,
    cashBuy: 41.35,
    marketMid: 42.535091,
    bankMid: 42.41,
    spotAvailable: true,
  },
  CNY: {
    exampleTWD: 30000,
    foreignAtCash: 5994,
    foreignAtMarketMid: 6066,
    foreignAtBankMid: 6093,
    diffForeign: 72,
    diffTWD: 356,
    diffPct: 1.2,
    cashSell: 5.005,
    cashBuy: 4.843,
    marketMid: 4.945598,
    bankMid: 4.924,
    spotAvailable: true,
  },
  KRW: {
    exampleTWD: 30000,
    foreignAtCash: 1116487,
    foreignAtMarketMid: 1200921,
    foreignAtBankMid: 1203852,
    diffForeign: 84434,
    diffTWD: 2109,
    diffPct: 7.6,
    cashSell: 0.02687,
    cashBuy: 0.02297,
    marketMid: 0.024981,
    bankMid: 0.02492,
    spotAvailable: false,
  },
  HKD: {
    exampleTWD: 30000,
    foreignAtCash: 7016,
    foreignAtMarketMid: 7108,
    foreignAtBankMid: 7187,
    diffForeign: 92,
    diffTWD: 389,
    diffPct: 1.3,
    cashSell: 4.276,
    cashBuy: 4.072,
    marketMid: 4.220549,
    bankMid: 4.174,
    spotAvailable: true,
  },
  AUD: {
    exampleTWD: 30000,
    foreignAtCash: 1381,
    foreignAtMarketMid: 1403,
    foreignAtBankMid: 1406,
    diffForeign: 22,
    diffTWD: 472,
    diffPct: 1.6,
    cashSell: 21.72,
    cashBuy: 20.94,
    marketMid: 21.378485,
    bankMid: 21.33,
    spotAvailable: true,
  },
  CAD: {
    exampleTWD: 30000,
    foreignAtCash: 1282,
    foreignAtMarketMid: 1308,
    foreignAtBankMid: 1307,
    diffForeign: 26,
    diffTWD: 606,
    diffPct: 2.1,
    cashSell: 23.4,
    cashBuy: 22.49,
    marketMid: 22.927366,
    bankMid: 22.945,
    spotAvailable: true,
  },
  SGD: {
    exampleTWD: 30000,
    foreignAtCash: 1163,
    foreignAtMarketMid: 1179,
    foreignAtBankMid: 1184,
    diffForeign: 16,
    diffTWD: 402,
    diffPct: 1.4,
    cashSell: 25.8,
    cashBuy: 24.89,
    marketMid: 25.45436,
    bankMid: 25.345,
    spotAvailable: true,
  },
  CHF: {
    exampleTWD: 30000,
    foreignAtCash: 778,
    foreignAtMarketMid: 786,
    foreignAtBankMid: 790,
    diffForeign: 8,
    diffTWD: 290,
    diffPct: 1,
    cashSell: 38.56,
    cashBuy: 37.36,
    marketMid: 38.186887,
    bankMid: 37.96,
    spotAvailable: true,
  },
  NZD: {
    exampleTWD: 30000,
    foreignAtCash: 1653,
    foreignAtMarketMid: 1694,
    foreignAtBankMid: 1693,
    diffForeign: 41,
    diffTWD: 728,
    diffPct: 2.5,
    cashSell: 18.15,
    cashBuy: 17.3,
    marketMid: 17.709772,
    bankMid: 17.725,
    spotAvailable: true,
  },
  THB: {
    exampleTWD: 30000,
    foreignAtCash: 28952,
    foreignAtMarketMid: 30903,
    foreignAtBankMid: 31874,
    diffForeign: 1951,
    diffTWD: 1894,
    diffPct: 6.7,
    cashSell: 1.0362,
    cashBuy: 0.8462,
    marketMid: 0.970768,
    bankMid: 0.9412,
    spotAvailable: true,
  },
  PHP: {
    exampleTWD: 30000,
    foreignAtCash: 51326,
    foreignAtMarketMid: 58165,
    foreignAtBankMid: 57859,
    diffForeign: 6839,
    diffTWD: 3527,
    diffPct: 13.3,
    cashSell: 0.5845,
    cashBuy: 0.4525,
    marketMid: 0.515774,
    bankMid: 0.5185,
    spotAvailable: false,
  },
  IDR: {
    exampleTWD: 30000,
    foreignAtCash: 14423077,
    foreignAtMarketMid: 16720795,
    foreignAtBankMid: 17341040,
    diffForeign: 2297718,
    diffTWD: 4123,
    diffPct: 15.9,
    cashSell: 0.00208,
    cashBuy: 0.00138,
    marketMid: 0.001794,
    bankMid: 0.00173,
    spotAvailable: false,
  },
  MYR: {
    exampleTWD: 30000,
    foreignAtCash: 3563,
    foreignAtMarketMid: 3789,
    foreignAtBankMid: 3918,
    diffForeign: 226,
    diffTWD: 1783,
    diffPct: 6.3,
    cashSell: 8.419,
    cashBuy: 6.894,
    marketMid: 7.91866,
    bankMid: 7.6565,
    spotAvailable: false,
  },
  VND: {
    exampleTWD: 30000,
    foreignAtCash: 20833333,
    foreignAtMarketMid: 23609262,
    foreignAtBankMid: 24291498,
    diffForeign: 2775929,
    diffTWD: 3527,
    diffPct: 13.3,
    cashSell: 0.00144,
    cashBuy: 0.00103,
    marketMid: 0.001271,
    bankMid: 0.001235,
    spotAvailable: false,
  },
} as const;

/** 牌告時間（台北時間，YYYY/MM/DD HH:mm:ss）：臺銀發布時間；來源未提供時為本站檢查時間 */
export const SEO_RATE_EXAMPLES_UPDATE_TIME = '2026/12/16 04:23:00';

/** 與 SEO_RATE_EXAMPLES_UPDATE_TIME 同一時間點的 ISO 8601，供 <time dateTime> */
export const SEO_RATE_EXAMPLES_UPDATE_TIME_ISO = '2026-12-15T20:23:00.000Z';

/** 臺灣銀行牌告發布時間（ISO 8601，供 <time dateTime>；來源未提供時為 null） */
export const SEO_RATE_EXAMPLES_SOURCE_PUBLISHED_AT: string | null = '2026-12-15T20:23:00.000Z';

export const SEO_RATE_EXAMPLES_BOARD_DATE: string | null = '2026-12-16';

/** 生成日期 */
export const SEO_RATE_EXAMPLES_DATE = '2026-12-16';
