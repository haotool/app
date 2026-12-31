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
 * 匯率時間：2026/12/31 17:06:00
 * 生成日期：2026-12-31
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
    diffTWD: 232,
    diffPct: 0.8,
    cashSell: 33.37,
    cashBuy: 32.7,
    marketMid: 33.111486,
    bankMid: 33.035,
    spotAvailable: true,
  },
  JPY: {
    exampleTWD: 30000,
    foreignAtCash: 144718,
    foreignAtMarketMid: 147352,
    foreignAtBankMid: 149328,
    diffForeign: 2634,
    diffTWD: 536,
    diffPct: 1.8,
    cashSell: 0.2073,
    cashBuy: 0.1945,
    marketMid: 0.203594,
    bankMid: 0.2009,
    spotAvailable: true,
  },
  EUR: {
    exampleTWD: 30000,
    foreignAtCash: 843,
    foreignAtMarketMid: 855,
    foreignAtBankMid: 859,
    diffForeign: 12,
    diffTWD: 428,
    diffPct: 1.4,
    cashSell: 35.58,
    cashBuy: 34.24,
    marketMid: 35.072952,
    bankMid: 34.91,
    spotAvailable: true,
  },
  GBP: {
    exampleTWD: 30000,
    foreignAtCash: 698,
    foreignAtMarketMid: 714,
    foreignAtBankMid: 716,
    diffForeign: 16,
    diffTWD: 660,
    diffPct: 2.2,
    cashSell: 42.98,
    cashBuy: 40.86,
    marketMid: 42.034468,
    bankMid: 41.92,
    spotAvailable: true,
  },
  CNY: {
    exampleTWD: 30000,
    foreignAtCash: 5967,
    foreignAtMarketMid: 6057,
    foreignAtBankMid: 6064,
    diffForeign: 90,
    diffTWD: 448,
    diffPct: 1.5,
    cashSell: 5.028,
    cashBuy: 4.866,
    marketMid: 4.952947,
    bankMid: 4.947,
    spotAvailable: true,
  },
  KRW: {
    exampleTWD: 30000,
    foreignAtCash: 1110700,
    foreignAtMarketMid: 1208822,
    foreignAtBankMid: 1197127,
    diffForeign: 98122,
    diffTWD: 2435,
    diffPct: 8.8,
    cashSell: 0.02701,
    cashBuy: 0.02311,
    marketMid: 0.024818,
    bankMid: 0.02506,
    spotAvailable: false,
  },
  HKD: {
    exampleTWD: 30000,
    foreignAtCash: 7027,
    foreignAtMarketMid: 7111,
    foreignAtBankMid: 7199,
    diffForeign: 84,
    diffTWD: 354,
    diffPct: 1.2,
    cashSell: 4.269,
    cashBuy: 4.065,
    marketMid: 4.218662,
    bankMid: 4.167,
    spotAvailable: true,
  },
  AUD: {
    exampleTWD: 30000,
    foreignAtCash: 1372,
    foreignAtMarketMid: 1400,
    foreignAtBankMid: 1397,
    diffForeign: 28,
    diffTWD: 582,
    diffPct: 2,
    cashSell: 21.86,
    cashBuy: 21.08,
    marketMid: 21.435768,
    bankMid: 21.47,
    spotAvailable: true,
  },
  CAD: {
    exampleTWD: 30000,
    foreignAtCash: 1284,
    foreignAtMarketMid: 1309,
    foreignAtBankMid: 1309,
    diffForeign: 25,
    diffTWD: 569,
    diffPct: 1.9,
    cashSell: 23.37,
    cashBuy: 22.46,
    marketMid: 22.92684,
    bankMid: 22.915,
    spotAvailable: true,
  },
  SGD: {
    exampleTWD: 30000,
    foreignAtCash: 1166,
    foreignAtMarketMid: 1181,
    foreignAtBankMid: 1186,
    diffForeign: 15,
    diffTWD: 402,
    diffPct: 1.4,
    cashSell: 25.74,
    cashBuy: 24.83,
    marketMid: 25.394891,
    bankMid: 25.285,
    spotAvailable: true,
  },
  CHF: {
    exampleTWD: 30000,
    foreignAtCash: 782,
    foreignAtMarketMid: 787,
    foreignAtBankMid: 794,
    diffForeign: 5,
    diffTWD: 206,
    diffPct: 0.7,
    cashSell: 38.37,
    cashBuy: 37.17,
    marketMid: 38.106852,
    bankMid: 37.77,
    spotAvailable: true,
  },
  NZD: {
    exampleTWD: 30000,
    foreignAtCash: 1665,
    foreignAtMarketMid: 1692,
    foreignAtBankMid: 1705,
    diffForeign: 27,
    diffTWD: 481,
    diffPct: 1.6,
    cashSell: 18.02,
    cashBuy: 17.17,
    marketMid: 17.730811,
    bankMid: 17.595,
    spotAvailable: true,
  },
  THB: {
    exampleTWD: 30000,
    foreignAtCash: 29084,
    foreignAtMarketMid: 30843,
    foreignAtBankMid: 32034,
    diffForeign: 1759,
    diffTWD: 1711,
    diffPct: 6,
    cashSell: 1.0315,
    cashBuy: 0.8415,
    marketMid: 0.972659,
    bankMid: 0.9365,
    spotAvailable: true,
  },
  PHP: {
    exampleTWD: 30000,
    foreignAtCash: 51662,
    foreignAtMarketMid: 58223,
    foreignAtBankMid: 58286,
    diffForeign: 6561,
    diffTWD: 3381,
    diffPct: 12.7,
    cashSell: 0.5807,
    cashBuy: 0.4487,
    marketMid: 0.51526,
    bankMid: 0.5147,
    spotAvailable: false,
  },
  IDR: {
    exampleTWD: 30000,
    foreignAtCash: 14423077,
    foreignAtMarketMid: 16756417,
    foreignAtBankMid: 17341040,
    diffForeign: 2333340,
    diffTWD: 4178,
    diffPct: 16.2,
    cashSell: 0.00208,
    cashBuy: 0.00138,
    marketMid: 0.00179,
    bankMid: 0.00173,
    spotAvailable: false,
  },
  MYR: {
    exampleTWD: 30000,
    foreignAtCash: 3563,
    foreignAtMarketMid: 3779,
    foreignAtBankMid: 3918,
    diffForeign: 216,
    diffTWD: 1715,
    diffPct: 6.1,
    cashSell: 8.419,
    cashBuy: 6.894,
    marketMid: 7.937768,
    bankMid: 7.6565,
    spotAvailable: false,
  },
  VND: {
    exampleTWD: 30000,
    foreignAtCash: 20833333,
    foreignAtMarketMid: 23537226,
    foreignAtBankMid: 24291498,
    diffForeign: 2703893,
    diffTWD: 3446,
    diffPct: 13,
    cashSell: 0.00144,
    cashBuy: 0.00103,
    marketMid: 0.001275,
    bankMid: 0.001235,
    spotAvailable: false,
  },
} as const;

/** 牌告時間（台北時間，YYYY/MM/DD HH:mm:ss）：臺銀發布時間；來源未提供時為本站檢查時間 */
export const SEO_RATE_EXAMPLES_UPDATE_TIME = '2026/12/31 17:06:00';

/** 與 SEO_RATE_EXAMPLES_UPDATE_TIME 同一時間點的 ISO 8601，供 <time dateTime> */
export const SEO_RATE_EXAMPLES_UPDATE_TIME_ISO = '2026-12-31T09:06:00.000Z';

/** 臺灣銀行牌告發布時間（ISO 8601，供 <time dateTime>；來源未提供時為 null） */
export const SEO_RATE_EXAMPLES_SOURCE_PUBLISHED_AT: string | null = '2026-12-31T09:06:00.000Z';

export const SEO_RATE_EXAMPLES_BOARD_DATE: string | null = '2026-12-31';

/** 生成日期 */
export const SEO_RATE_EXAMPLES_DATE = '2026-12-31';
