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
 * 匯率時間：2026/12/22 16:22:00
 * 生成日期：2026-12-22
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
    foreignAtMarketMid: 908,
    foreignAtBankMid: 907,
    diffForeign: 10,
    diffTWD: 305,
    diffPct: 1,
    cashSell: 33.395,
    cashBuy: 32.725,
    marketMid: 33.055666,
    bankMid: 33.06,
    spotAvailable: true,
  },
  JPY: {
    exampleTWD: 30000,
    foreignAtCash: 143678,
    foreignAtMarketMid: 146847,
    foreignAtBankMid: 148221,
    diffForeign: 3169,
    diffTWD: 647,
    diffPct: 2.2,
    cashSell: 0.2088,
    cashBuy: 0.196,
    marketMid: 0.204295,
    bankMid: 0.2024,
    spotAvailable: true,
  },
  EUR: {
    exampleTWD: 30000,
    foreignAtCash: 833,
    foreignAtMarketMid: 849,
    foreignAtBankMid: 849,
    diffForeign: 16,
    diffTWD: 548,
    diffPct: 1.9,
    cashSell: 36.01,
    cashBuy: 34.67,
    marketMid: 35.351928,
    bankMid: 35.34,
    spotAvailable: true,
  },
  GBP: {
    exampleTWD: 30000,
    foreignAtCash: 693,
    foreignAtMarketMid: 710,
    foreignAtBankMid: 711,
    diffForeign: 17,
    diffTWD: 708,
    diffPct: 2.4,
    cashSell: 43.27,
    cashBuy: 41.15,
    marketMid: 42.249356,
    bankMid: 42.21,
    spotAvailable: true,
  },
  CNY: {
    exampleTWD: 30000,
    foreignAtCash: 5998,
    foreignAtMarketMid: 6078,
    foreignAtBankMid: 6096,
    diffForeign: 80,
    diffTWD: 397,
    diffPct: 1.3,
    cashSell: 5.002,
    cashBuy: 4.84,
    marketMid: 4.935834,
    bankMid: 4.921,
    spotAvailable: true,
  },
  KRW: {
    exampleTWD: 30000,
    foreignAtCash: 1116071,
    foreignAtMarketMid: 1210574,
    foreignAtBankMid: 1203369,
    diffForeign: 94503,
    diffTWD: 2342,
    diffPct: 8.5,
    cashSell: 0.02688,
    cashBuy: 0.02298,
    marketMid: 0.024782,
    bankMid: 0.02493,
    spotAvailable: false,
  },
  HKD: {
    exampleTWD: 30000,
    foreignAtCash: 7014,
    foreignAtMarketMid: 7112,
    foreignAtBankMid: 7186,
    diffForeign: 98,
    diffTWD: 411,
    diffPct: 1.4,
    cashSell: 4.277,
    cashBuy: 4.073,
    marketMid: 4.218377,
    bankMid: 4.175,
    spotAvailable: true,
  },
  AUD: {
    exampleTWD: 30000,
    foreignAtCash: 1369,
    foreignAtMarketMid: 1399,
    foreignAtBankMid: 1394,
    diffForeign: 30,
    diffTWD: 642,
    diffPct: 2.2,
    cashSell: 21.91,
    cashBuy: 21.13,
    marketMid: 21.441283,
    bankMid: 21.52,
    spotAvailable: true,
  },
  CAD: {
    exampleTWD: 30000,
    foreignAtCash: 1277,
    foreignAtMarketMid: 1307,
    foreignAtBankMid: 1302,
    diffForeign: 30,
    diffTWD: 694,
    diffPct: 2.4,
    cashSell: 23.49,
    cashBuy: 22.58,
    marketMid: 22.946306,
    bankMid: 23.035,
    spotAvailable: true,
  },
  SGD: {
    exampleTWD: 30000,
    foreignAtCash: 1163,
    foreignAtMarketMid: 1182,
    foreignAtBankMid: 1184,
    diffForeign: 19,
    diffTWD: 479,
    diffPct: 1.6,
    cashSell: 25.8,
    cashBuy: 24.89,
    marketMid: 25.388443,
    bankMid: 25.345,
    spotAvailable: true,
  },
  CHF: {
    exampleTWD: 30000,
    foreignAtCash: 776,
    foreignAtMarketMid: 787,
    foreignAtBankMid: 788,
    diffForeign: 11,
    diffTWD: 412,
    diffPct: 1.4,
    cashSell: 38.67,
    cashBuy: 37.47,
    marketMid: 38.138825,
    bankMid: 38.07,
    spotAvailable: true,
  },
  NZD: {
    exampleTWD: 30000,
    foreignAtCash: 1652,
    foreignAtMarketMid: 1691,
    foreignAtBankMid: 1692,
    diffForeign: 39,
    diffTWD: 691,
    diffPct: 2.4,
    cashSell: 18.16,
    cashBuy: 17.31,
    marketMid: 17.741506,
    bankMid: 17.735,
    spotAvailable: true,
  },
  THB: {
    exampleTWD: 30000,
    foreignAtCash: 29059,
    foreignAtMarketMid: 31031,
    foreignAtBankMid: 32003,
    diffForeign: 1972,
    diffTWD: 1907,
    diffPct: 6.8,
    cashSell: 1.0324,
    cashBuy: 0.8424,
    marketMid: 0.966774,
    bankMid: 0.9374,
    spotAvailable: true,
  },
  PHP: {
    exampleTWD: 30000,
    foreignAtCash: 51520,
    foreignAtMarketMid: 58333,
    foreignAtBankMid: 58106,
    diffForeign: 6813,
    diffTWD: 3504,
    diffPct: 13.2,
    cashSell: 0.5823,
    cashBuy: 0.4503,
    marketMid: 0.514291,
    bankMid: 0.5163,
    spotAvailable: false,
  },
  IDR: {
    exampleTWD: 30000,
    foreignAtCash: 14423077,
    foreignAtMarketMid: 16718491,
    foreignAtBankMid: 17341040,
    diffForeign: 2295414,
    diffTWD: 4119,
    diffPct: 15.9,
    cashSell: 0.00208,
    cashBuy: 0.00138,
    marketMid: 0.001794,
    bankMid: 0.00173,
    spotAvailable: false,
  },
  MYR: {
    exampleTWD: 30000,
    foreignAtCash: 3557,
    foreignAtMarketMid: 3803,
    foreignAtBankMid: 3911,
    diffForeign: 246,
    diffTWD: 1936,
    diffPct: 6.9,
    cashSell: 8.433,
    cashBuy: 6.908,
    marketMid: 7.888737,
    bankMid: 7.6705,
    spotAvailable: false,
  },
  VND: {
    exampleTWD: 30000,
    foreignAtCash: 20979021,
    foreignAtMarketMid: 23699711,
    foreignAtBankMid: 24489796,
    diffForeign: 2720690,
    diffTWD: 3444,
    diffPct: 13,
    cashSell: 0.00143,
    cashBuy: 0.00102,
    marketMid: 0.001266,
    bankMid: 0.001225,
    spotAvailable: false,
  },
} as const;

/** 牌告時間（台北時間，YYYY/MM/DD HH:mm:ss）：臺銀發布時間；來源未提供時為本站檢查時間 */
export const SEO_RATE_EXAMPLES_UPDATE_TIME = '2026/12/22 16:22:00';

/** 與 SEO_RATE_EXAMPLES_UPDATE_TIME 同一時間點的 ISO 8601，供 <time dateTime> */
export const SEO_RATE_EXAMPLES_UPDATE_TIME_ISO = '2026-12-22T08:22:00.000Z';

/** 臺灣銀行牌告發布時間（ISO 8601，供 <time dateTime>；來源未提供時為 null） */
export const SEO_RATE_EXAMPLES_SOURCE_PUBLISHED_AT: string | null = '2026-12-22T08:22:00.000Z';

export const SEO_RATE_EXAMPLES_BOARD_DATE: string | null = '2026-12-22';

/** 生成日期 */
export const SEO_RATE_EXAMPLES_DATE = '2026-12-22';
