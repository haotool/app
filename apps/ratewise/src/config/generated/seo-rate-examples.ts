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
 * 匯率時間：2026/12/08 17:31:53
 * 生成日期：2026-12-08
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
    foreignAtCash: 902,
    foreignAtMarketMid: 909,
    foreignAtBankMid: 911,
    diffForeign: 7,
    diffTWD: 236,
    diffPct: 0.8,
    cashSell: 33.25,
    cashBuy: 32.58,
    marketMid: 32.988058,
    bankMid: 32.915,
    spotAvailable: true,
  },
  JPY: {
    exampleTWD: 30000,
    foreignAtCash: 143541,
    foreignAtMarketMid: 145937,
    foreignAtBankMid: 148075,
    diffForeign: 2396,
    diffTWD: 493,
    diffPct: 1.7,
    cashSell: 0.209,
    cashBuy: 0.1962,
    marketMid: 0.205568,
    bankMid: 0.2026,
    spotAvailable: true,
  },
  EUR: {
    exampleTWD: 30000,
    foreignAtCash: 826,
    foreignAtMarketMid: 837,
    foreignAtBankMid: 842,
    diffForeign: 11,
    diffTWD: 405,
    diffPct: 1.4,
    cashSell: 36.32,
    cashBuy: 34.98,
    marketMid: 35.829452,
    bankMid: 35.65,
    spotAvailable: true,
  },
  GBP: {
    exampleTWD: 30000,
    foreignAtCash: 685,
    foreignAtMarketMid: 700,
    foreignAtBankMid: 702,
    diffForeign: 15,
    diffTWD: 642,
    diffPct: 2.2,
    cashSell: 43.78,
    cashBuy: 41.66,
    marketMid: 42.843066,
    bankMid: 42.72,
    spotAvailable: true,
  },
  CNY: {
    exampleTWD: 30000,
    foreignAtCash: 5989,
    foreignAtMarketMid: 6051,
    foreignAtBankMid: 6088,
    diffForeign: 62,
    diffTWD: 306,
    diffPct: 1,
    cashSell: 5.009,
    cashBuy: 4.847,
    marketMid: 4.957858,
    bankMid: 4.928,
    spotAvailable: true,
  },
  KRW: {
    exampleTWD: 30000,
    foreignAtCash: 1105380,
    foreignAtMarketMid: 1193815,
    foreignAtBankMid: 1190949,
    diffForeign: 88435,
    diffTWD: 2222,
    diffPct: 8,
    cashSell: 0.02714,
    cashBuy: 0.02324,
    marketMid: 0.02513,
    bankMid: 0.02519,
    spotAvailable: false,
  },
  HKD: {
    exampleTWD: 30000,
    foreignAtCash: 7044,
    foreignAtMarketMid: 7130,
    foreignAtBankMid: 7217,
    diffForeign: 86,
    diffTWD: 361,
    diffPct: 1.2,
    cashSell: 4.259,
    cashBuy: 4.055,
    marketMid: 4.207727,
    bankMid: 4.157,
    spotAvailable: true,
  },
  AUD: {
    exampleTWD: 30000,
    foreignAtCash: 1359,
    foreignAtMarketMid: 1382,
    foreignAtBankMid: 1384,
    diffForeign: 23,
    diffTWD: 482,
    diffPct: 1.6,
    cashSell: 22.07,
    cashBuy: 21.29,
    marketMid: 21.715527,
    bankMid: 21.68,
    spotAvailable: true,
  },
  CAD: {
    exampleTWD: 30000,
    foreignAtCash: 1273,
    foreignAtMarketMid: 1295,
    foreignAtBankMid: 1298,
    diffForeign: 22,
    diffTWD: 525,
    diffPct: 1.8,
    cashSell: 23.57,
    cashBuy: 22.66,
    marketMid: 23.157261,
    bankMid: 23.115,
    spotAvailable: true,
  },
  SGD: {
    exampleTWD: 30000,
    foreignAtCash: 1161,
    foreignAtMarketMid: 1177,
    foreignAtBankMid: 1182,
    diffForeign: 16,
    diffTWD: 401,
    diffPct: 1.4,
    cashSell: 25.84,
    cashBuy: 24.93,
    marketMid: 25.494595,
    bankMid: 25.385,
    spotAvailable: true,
  },
  CHF: {
    exampleTWD: 30000,
    foreignAtCash: 770,
    foreignAtMarketMid: 776,
    foreignAtBankMid: 782,
    diffForeign: 6,
    diffTWD: 225,
    diffPct: 0.8,
    cashSell: 38.97,
    cashBuy: 37.77,
    marketMid: 38.677238,
    bankMid: 38.37,
    spotAvailable: true,
  },
  NZD: {
    exampleTWD: 30000,
    foreignAtCash: 1649,
    foreignAtMarketMid: 1685,
    foreignAtBankMid: 1689,
    diffForeign: 36,
    diffTWD: 633,
    diffPct: 2.2,
    cashSell: 18.19,
    cashBuy: 17.34,
    marketMid: 17.806268,
    bankMid: 17.765,
    spotAvailable: true,
  },
  THB: {
    exampleTWD: 30000,
    foreignAtCash: 29011,
    foreignAtMarketMid: 30820,
    foreignAtBankMid: 31945,
    diffForeign: 1809,
    diffTWD: 1761,
    diffPct: 6.2,
    cashSell: 1.0341,
    cashBuy: 0.8441,
    marketMid: 0.973392,
    bankMid: 0.9391,
    spotAvailable: true,
  },
  PHP: {
    exampleTWD: 30000,
    foreignAtCash: 51688,
    foreignAtMarketMid: 58341,
    foreignAtBankMid: 58320,
    diffForeign: 6653,
    diffTWD: 3421,
    diffPct: 12.9,
    cashSell: 0.5804,
    cashBuy: 0.4484,
    marketMid: 0.514221,
    bankMid: 0.5144,
    spotAvailable: false,
  },
  IDR: {
    exampleTWD: 30000,
    foreignAtCash: 14423077,
    foreignAtMarketMid: 16744299,
    foreignAtBankMid: 17341040,
    diffForeign: 2321222,
    diffTWD: 4159,
    diffPct: 16.1,
    cashSell: 0.00208,
    cashBuy: 0.00138,
    marketMid: 0.001792,
    bankMid: 0.00173,
    spotAvailable: false,
  },
  MYR: {
    exampleTWD: 30000,
    foreignAtCash: 3545,
    foreignAtMarketMid: 3790,
    foreignAtBankMid: 3896,
    diffForeign: 245,
    diffTWD: 1939,
    diffPct: 6.9,
    cashSell: 8.463,
    cashBuy: 6.938,
    marketMid: 7.916027,
    bankMid: 7.7005,
    spotAvailable: false,
  },
  VND: {
    exampleTWD: 30000,
    foreignAtCash: 20979021,
    foreignAtMarketMid: 23636038,
    foreignAtBankMid: 24489796,
    diffForeign: 2657017,
    diffTWD: 3372,
    diffPct: 12.7,
    cashSell: 0.00143,
    cashBuy: 0.00102,
    marketMid: 0.001269,
    bankMid: 0.001225,
    spotAvailable: false,
  },
} as const;

/** 資料更新時間（台灣銀行） */
export const SEO_RATE_EXAMPLES_UPDATE_TIME = '2026/12/08 17:31:53';

export const SEO_RATE_EXAMPLES_BOARD_DATE: string | null = '2026-12-08';

/** 生成日期 */
export const SEO_RATE_EXAMPLES_DATE = '2026-12-08';
