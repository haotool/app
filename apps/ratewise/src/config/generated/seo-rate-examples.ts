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
 * 匯率時間：2026/12/25 09:25:00
 * 生成日期：2026-12-25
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
    foreignAtMarketMid: 908,
    foreignAtBankMid: 910,
    diffForeign: 7,
    diffTWD: 251,
    diffPct: 0.8,
    cashSell: 33.31,
    cashBuy: 32.64,
    marketMid: 33.031644,
    bankMid: 32.975,
    spotAvailable: true,
  },
  JPY: {
    exampleTWD: 30000,
    foreignAtCash: 144439,
    foreignAtMarketMid: 147239,
    foreignAtBankMid: 149031,
    diffForeign: 2800,
    diffTWD: 570,
    diffPct: 1.9,
    cashSell: 0.2077,
    cashBuy: 0.1949,
    marketMid: 0.203751,
    bankMid: 0.2013,
    spotAvailable: true,
  },
  EUR: {
    exampleTWD: 30000,
    foreignAtCash: 835,
    foreignAtMarketMid: 850,
    foreignAtBankMid: 851,
    diffForeign: 15,
    diffTWD: 504,
    diffPct: 1.7,
    cashSell: 35.91,
    cashBuy: 34.57,
    marketMid: 35.306994,
    bankMid: 35.24,
    spotAvailable: true,
  },
  GBP: {
    exampleTWD: 30000,
    foreignAtCash: 695,
    foreignAtMarketMid: 711,
    foreignAtBankMid: 712,
    diffForeign: 16,
    diffTWD: 685,
    diffPct: 2.3,
    cashSell: 43.18,
    cashBuy: 41.06,
    marketMid: 42.194093,
    bankMid: 42.12,
    spotAvailable: true,
  },
  CNY: {
    exampleTWD: 30000,
    foreignAtCash: 5986,
    foreignAtMarketMid: 6084,
    foreignAtBankMid: 6084,
    diffForeign: 98,
    diffTWD: 485,
    diffPct: 1.6,
    cashSell: 5.012,
    cashBuy: 4.85,
    marketMid: 4.930966,
    bankMid: 4.931,
    spotAvailable: true,
  },
  KRW: {
    exampleTWD: 30000,
    foreignAtCash: 1113173,
    foreignAtMarketMid: 1210957,
    foreignAtBankMid: 1200000,
    diffForeign: 97784,
    diffTWD: 2422,
    diffPct: 8.8,
    cashSell: 0.02695,
    cashBuy: 0.02305,
    marketMid: 0.024774,
    bankMid: 0.025,
    spotAvailable: false,
  },
  HKD: {
    exampleTWD: 30000,
    foreignAtCash: 7036,
    foreignAtMarketMid: 7127,
    foreignAtBankMid: 7208,
    diffForeign: 91,
    diffTWD: 383,
    diffPct: 1.3,
    cashSell: 4.264,
    cashBuy: 4.06,
    marketMid: 4.209551,
    bankMid: 4.162,
    spotAvailable: true,
  },
  AUD: {
    exampleTWD: 30000,
    foreignAtCash: 1368,
    foreignAtMarketMid: 1394,
    foreignAtBankMid: 1393,
    diffForeign: 26,
    diffTWD: 555,
    diffPct: 1.9,
    cashSell: 21.93,
    cashBuy: 21.15,
    marketMid: 21.524355,
    bankMid: 21.54,
    spotAvailable: true,
  },
  CAD: {
    exampleTWD: 30000,
    foreignAtCash: 1278,
    foreignAtMarketMid: 1305,
    foreignAtBankMid: 1303,
    diffForeign: 27,
    diffTWD: 611,
    diffPct: 2.1,
    cashSell: 23.47,
    cashBuy: 22.56,
    marketMid: 22.991677,
    bankMid: 23.015,
    spotAvailable: true,
  },
  SGD: {
    exampleTWD: 30000,
    foreignAtCash: 1164,
    foreignAtMarketMid: 1181,
    foreignAtBankMid: 1185,
    diffForeign: 17,
    diffTWD: 429,
    diffPct: 1.5,
    cashSell: 25.77,
    cashBuy: 24.86,
    marketMid: 25.401341,
    bankMid: 25.315,
    spotAvailable: true,
  },
  CHF: {
    exampleTWD: 30000,
    foreignAtCash: 775,
    foreignAtMarketMid: 785,
    foreignAtBankMid: 787,
    diffForeign: 10,
    diffTWD: 392,
    diffPct: 1.3,
    cashSell: 38.72,
    cashBuy: 37.52,
    marketMid: 38.214613,
    bankMid: 38.12,
    spotAvailable: true,
  },
  NZD: {
    exampleTWD: 30000,
    foreignAtCash: 1650,
    foreignAtMarketMid: 1685,
    foreignAtBankMid: 1690,
    diffForeign: 35,
    diffTWD: 621,
    diffPct: 2.1,
    cashSell: 18.18,
    cashBuy: 17.33,
    marketMid: 17.803732,
    bankMid: 17.755,
    spotAvailable: true,
  },
  THB: {
    exampleTWD: 30000,
    foreignAtCash: 28952,
    foreignAtMarketMid: 30836,
    foreignAtBankMid: 31874,
    diffForeign: 1884,
    diffTWD: 1833,
    diffPct: 6.5,
    cashSell: 1.0362,
    cashBuy: 0.8462,
    marketMid: 0.972902,
    bankMid: 0.9412,
    spotAvailable: true,
  },
  PHP: {
    exampleTWD: 30000,
    foreignAtCash: 51502,
    foreignAtMarketMid: 58220,
    foreignAtBankMid: 58083,
    diffForeign: 6718,
    diffTWD: 3462,
    diffPct: 13,
    cashSell: 0.5825,
    cashBuy: 0.4505,
    marketMid: 0.515287,
    bankMid: 0.5165,
    spotAvailable: false,
  },
  IDR: {
    exampleTWD: 30000,
    foreignAtCash: 14423077,
    foreignAtMarketMid: 16739408,
    foreignAtBankMid: 17341040,
    diffForeign: 2316331,
    diffTWD: 4151,
    diffPct: 16.1,
    cashSell: 0.00208,
    cashBuy: 0.00138,
    marketMid: 0.001792,
    bankMid: 0.00173,
    spotAvailable: false,
  },
  MYR: {
    exampleTWD: 30000,
    foreignAtCash: 3553,
    foreignAtMarketMid: 3782,
    foreignAtBankMid: 3905,
    diffForeign: 229,
    diffTWD: 1816,
    diffPct: 6.4,
    cashSell: 8.444,
    cashBuy: 6.919,
    marketMid: 7.932982,
    bankMid: 7.6815,
    spotAvailable: false,
  },
  VND: {
    exampleTWD: 30000,
    foreignAtCash: 20833333,
    foreignAtMarketMid: 23622539,
    foreignAtBankMid: 24291498,
    diffForeign: 2789206,
    diffTWD: 3542,
    diffPct: 13.4,
    cashSell: 0.00144,
    cashBuy: 0.00103,
    marketMid: 0.00127,
    bankMid: 0.001235,
    spotAvailable: false,
  },
} as const;

/** 牌告時間（台北時間，YYYY/MM/DD HH:mm:ss）：臺銀發布時間；來源未提供時為本站檢查時間 */
export const SEO_RATE_EXAMPLES_UPDATE_TIME = '2026/12/25 09:25:00';

/** 與 SEO_RATE_EXAMPLES_UPDATE_TIME 同一時間點的 ISO 8601，供 <time dateTime> */
export const SEO_RATE_EXAMPLES_UPDATE_TIME_ISO = '2026-12-25T01:25:00.000Z';

/** 臺灣銀行牌告發布時間（ISO 8601，供 <time dateTime>；來源未提供時為 null） */
export const SEO_RATE_EXAMPLES_SOURCE_PUBLISHED_AT: string | null = '2026-12-25T01:25:00.000Z';

export const SEO_RATE_EXAMPLES_BOARD_DATE: string | null = '2026-12-25';

/** 生成日期 */
export const SEO_RATE_EXAMPLES_DATE = '2026-12-25';
