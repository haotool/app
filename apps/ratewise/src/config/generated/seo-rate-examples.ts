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
 * 匯率時間：2026/12/15 09:29:00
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
    foreignAtCash: 899,
    foreignAtMarketMid: 907,
    foreignAtBankMid: 908,
    diffForeign: 8,
    diffTWD: 264,
    diffPct: 0.9,
    cashSell: 33.375,
    cashBuy: 32.705,
    marketMid: 33.080816,
    bankMid: 33.04,
    spotAvailable: true,
  },
  JPY: {
    exampleTWD: 30000,
    foreignAtCash: 144092,
    foreignAtMarketMid: 146759,
    foreignAtBankMid: 148662,
    diffForeign: 2667,
    diffTWD: 545,
    diffPct: 1.9,
    cashSell: 0.2082,
    cashBuy: 0.1954,
    marketMid: 0.204417,
    bankMid: 0.2018,
    spotAvailable: true,
  },
  EUR: {
    exampleTWD: 30000,
    foreignAtCash: 831,
    foreignAtMarketMid: 844,
    foreignAtBankMid: 847,
    diffForeign: 13,
    diffTWD: 443,
    diffPct: 1.5,
    cashSell: 36.08,
    cashBuy: 34.74,
    marketMid: 35.546708,
    bankMid: 35.41,
    spotAvailable: true,
  },
  GBP: {
    exampleTWD: 30000,
    foreignAtCash: 691,
    foreignAtMarketMid: 705,
    foreignAtBankMid: 708,
    diffForeign: 14,
    diffTWD: 618,
    diffPct: 2.1,
    cashSell: 43.43,
    cashBuy: 41.31,
    marketMid: 42.535091,
    bankMid: 42.37,
    spotAvailable: true,
  },
  CNY: {
    exampleTWD: 30000,
    foreignAtCash: 5990,
    foreignAtMarketMid: 6066,
    foreignAtBankMid: 6089,
    diffForeign: 76,
    diffTWD: 374,
    diffPct: 1.3,
    cashSell: 5.008,
    cashBuy: 4.846,
    marketMid: 4.945598,
    bankMid: 4.927,
    spotAvailable: true,
  },
  KRW: {
    exampleTWD: 30000,
    foreignAtCash: 1109057,
    foreignAtMarketMid: 1200921,
    foreignAtBankMid: 1195219,
    diffForeign: 91864,
    diffTWD: 2295,
    diffPct: 8.3,
    cashSell: 0.02705,
    cashBuy: 0.02315,
    marketMid: 0.024981,
    bankMid: 0.0251,
    spotAvailable: false,
  },
  HKD: {
    exampleTWD: 30000,
    foreignAtCash: 7021,
    foreignAtMarketMid: 7108,
    foreignAtBankMid: 7193,
    diffForeign: 87,
    diffTWD: 368,
    diffPct: 1.2,
    cashSell: 4.273,
    cashBuy: 4.069,
    marketMid: 4.220549,
    bankMid: 4.171,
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
    foreignAtCash: 1285,
    foreignAtMarketMid: 1308,
    foreignAtBankMid: 1310,
    diffForeign: 23,
    diffTWD: 543,
    diffPct: 1.8,
    cashSell: 23.35,
    cashBuy: 22.44,
    marketMid: 22.927366,
    bankMid: 22.895,
    spotAvailable: true,
  },
  SGD: {
    exampleTWD: 30000,
    foreignAtCash: 1162,
    foreignAtMarketMid: 1179,
    foreignAtBankMid: 1183,
    diffForeign: 17,
    diffTWD: 413,
    diffPct: 1.4,
    cashSell: 25.81,
    cashBuy: 24.9,
    marketMid: 25.45436,
    bankMid: 25.355,
    spotAvailable: true,
  },
  CHF: {
    exampleTWD: 30000,
    foreignAtCash: 778,
    foreignAtMarketMid: 786,
    foreignAtBankMid: 790,
    diffForeign: 8,
    diffTWD: 298,
    diffPct: 1,
    cashSell: 38.57,
    cashBuy: 37.37,
    marketMid: 38.186887,
    bankMid: 37.97,
    spotAvailable: true,
  },
  NZD: {
    exampleTWD: 30000,
    foreignAtCash: 1661,
    foreignAtMarketMid: 1694,
    foreignAtBankMid: 1701,
    diffForeign: 33,
    diffTWD: 582,
    diffPct: 2,
    cashSell: 18.06,
    cashBuy: 17.21,
    marketMid: 17.709772,
    bankMid: 17.635,
    spotAvailable: true,
  },
  THB: {
    exampleTWD: 30000,
    foreignAtCash: 29019,
    foreignAtMarketMid: 30903,
    foreignAtBankMid: 31956,
    diffForeign: 1884,
    diffTWD: 1829,
    diffPct: 6.5,
    cashSell: 1.0338,
    cashBuy: 0.8438,
    marketMid: 0.970768,
    bankMid: 0.9388,
    spotAvailable: true,
  },
  PHP: {
    exampleTWD: 30000,
    foreignAtCash: 51564,
    foreignAtMarketMid: 58165,
    foreignAtBankMid: 58162,
    diffForeign: 6601,
    diffTWD: 3405,
    diffPct: 12.8,
    cashSell: 0.5818,
    cashBuy: 0.4498,
    marketMid: 0.515774,
    bankMid: 0.5158,
    spotAvailable: false,
  },
  IDR: {
    exampleTWD: 30000,
    foreignAtCash: 14084507,
    foreignAtMarketMid: 16720795,
    foreignAtBankMid: 16853933,
    diffForeign: 2636288,
    diffTWD: 4730,
    diffPct: 18.7,
    cashSell: 0.00213,
    cashBuy: 0.00143,
    marketMid: 0.001794,
    bankMid: 0.00178,
    spotAvailable: false,
  },
  MYR: {
    exampleTWD: 30000,
    foreignAtCash: 3562,
    foreignAtMarketMid: 3789,
    foreignAtBankMid: 3916,
    diffForeign: 227,
    diffTWD: 1796,
    diffPct: 6.4,
    cashSell: 8.423,
    cashBuy: 6.898,
    marketMid: 7.91866,
    bankMid: 7.6605,
    spotAvailable: false,
  },
  VND: {
    exampleTWD: 30000,
    foreignAtCash: 20547945,
    foreignAtMarketMid: 23609262,
    foreignAtBankMid: 23904382,
    diffForeign: 3061317,
    diffTWD: 3890,
    diffPct: 14.9,
    cashSell: 0.00146,
    cashBuy: 0.00105,
    marketMid: 0.001271,
    bankMid: 0.001255,
    spotAvailable: false,
  },
} as const;

/** 牌告時間（台北時間，YYYY/MM/DD HH:mm:ss）：臺銀發布時間；來源未提供時為本站檢查時間 */
export const SEO_RATE_EXAMPLES_UPDATE_TIME = '2026/12/15 09:29:00';

/** 與 SEO_RATE_EXAMPLES_UPDATE_TIME 同一時間點的 ISO 8601，供 <time dateTime> */
export const SEO_RATE_EXAMPLES_UPDATE_TIME_ISO = '2026-12-15T01:29:00.000Z';

/** 臺灣銀行牌告發布時間（ISO 8601，供 <time dateTime>；來源未提供時為 null） */
export const SEO_RATE_EXAMPLES_SOURCE_PUBLISHED_AT: string | null = '2026-12-15T01:29:00.000Z';

export const SEO_RATE_EXAMPLES_BOARD_DATE: string | null = '2026-12-15';

/** 生成日期 */
export const SEO_RATE_EXAMPLES_DATE = '2026-12-15';
