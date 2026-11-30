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
 * 匯率時間：2026/11/30 17:58:51
 * 生成日期：2026-11-30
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
    foreignAtCash: 903,
    foreignAtMarketMid: 910,
    foreignAtBankMid: 912,
    diffForeign: 7,
    diffTWD: 235,
    diffPct: 0.8,
    cashSell: 33.225,
    cashBuy: 32.555,
    marketMid: 32.965222,
    bankMid: 32.89,
    spotAvailable: true,
  },
  JPY: {
    exampleTWD: 30000,
    foreignAtCash: 142857,
    foreignAtMarketMid: 145125,
    foreignAtBankMid: 147348,
    diffForeign: 2268,
    diffTWD: 469,
    diffPct: 1.6,
    cashSell: 0.21,
    cashBuy: 0.1972,
    marketMid: 0.206718,
    bankMid: 0.2036,
    spotAvailable: true,
  },
  EUR: {
    exampleTWD: 30000,
    foreignAtCash: 821,
    foreignAtMarketMid: 832,
    foreignAtBankMid: 837,
    diffForeign: 11,
    diffTWD: 363,
    diffPct: 1.2,
    cashSell: 36.52,
    cashBuy: 35.18,
    marketMid: 36.077639,
    bankMid: 35.85,
    spotAvailable: true,
  },
  GBP: {
    exampleTWD: 30000,
    foreignAtCash: 681,
    foreignAtMarketMid: 694,
    foreignAtBankMid: 698,
    diffForeign: 13,
    diffTWD: 563,
    diffPct: 1.9,
    cashSell: 44.04,
    cashBuy: 41.92,
    marketMid: 43.213344,
    bankMid: 42.98,
    spotAvailable: true,
  },
  CNY: {
    exampleTWD: 30000,
    foreignAtCash: 5977,
    foreignAtMarketMid: 6069,
    foreignAtBankMid: 6075,
    diffForeign: 92,
    diffTWD: 453,
    diffPct: 1.5,
    cashSell: 5.019,
    cashBuy: 4.857,
    marketMid: 4.943154,
    bankMid: 4.938,
    spotAvailable: true,
  },
  KRW: {
    exampleTWD: 30000,
    foreignAtCash: 1111935,
    foreignAtMarketMid: 1214730,
    foreignAtBankMid: 1198562,
    diffForeign: 102795,
    diffTWD: 2539,
    diffPct: 9.2,
    cashSell: 0.02698,
    cashBuy: 0.02308,
    marketMid: 0.024697,
    bankMid: 0.02503,
    spotAvailable: false,
    alternativeProviders: [
      {
        name: '明洞換匯所',
        nameEn: 'Myeongdong Exchange',
        rate: 40.8,
        rateBuy: 41.1,
        rateInverse: 0.02451,
        source: 'MoneyBox',
        sourceUrl: 'https://moneybox-exchange.com/zh-CHT/exchange',
        rateDate: '2026-11-30',
        note: '適用：現場持 TWD 現金換 KRW，需親自前往',
      },
    ],
  },
  HKD: {
    exampleTWD: 30000,
    foreignAtCash: 7049,
    foreignAtMarketMid: 7121,
    foreignAtBankMid: 7222,
    diffForeign: 72,
    diffTWD: 302,
    diffPct: 1,
    cashSell: 4.256,
    cashBuy: 4.052,
    marketMid: 4.213152,
    bankMid: 4.154,
    spotAvailable: true,
  },
  AUD: {
    exampleTWD: 30000,
    foreignAtCash: 1352,
    foreignAtMarketMid: 1370,
    foreignAtBankMid: 1376,
    diffForeign: 18,
    diffTWD: 386,
    diffPct: 1.3,
    cashSell: 22.19,
    cashBuy: 21.41,
    marketMid: 21.904845,
    bankMid: 21.8,
    spotAvailable: true,
  },
  CAD: {
    exampleTWD: 30000,
    foreignAtCash: 1275,
    foreignAtMarketMid: 1296,
    foreignAtBankMid: 1300,
    diffForeign: 21,
    diffTWD: 490,
    diffPct: 1.7,
    cashSell: 23.53,
    cashBuy: 22.62,
    marketMid: 23.145469,
    bankMid: 23.075,
    spotAvailable: true,
  },
  SGD: {
    exampleTWD: 30000,
    foreignAtCash: 1160,
    foreignAtMarketMid: 1174,
    foreignAtBankMid: 1180,
    diffForeign: 14,
    diffTWD: 360,
    diffPct: 1.2,
    cashSell: 25.87,
    cashBuy: 24.96,
    marketMid: 25.559759,
    bankMid: 25.415,
    spotAvailable: true,
  },
  CHF: {
    exampleTWD: 30000,
    foreignAtCash: 756,
    foreignAtMarketMid: 761,
    foreignAtBankMid: 768,
    diffForeign: 5,
    diffTWD: 168,
    diffPct: 0.6,
    cashSell: 39.66,
    cashBuy: 38.46,
    marketMid: 39.438397,
    bankMid: 39.06,
    spotAvailable: true,
  },
  NZD: {
    exampleTWD: 30000,
    foreignAtCash: 1638,
    foreignAtMarketMid: 1666,
    foreignAtBankMid: 1677,
    diffForeign: 28,
    diffTWD: 495,
    diffPct: 1.7,
    cashSell: 18.31,
    cashBuy: 17.46,
    marketMid: 18.00796,
    bankMid: 17.885,
    spotAvailable: true,
  },
  THB: {
    exampleTWD: 30000,
    foreignAtCash: 28974,
    foreignAtMarketMid: 30850,
    foreignAtBankMid: 31901,
    diffForeign: 1876,
    diffTWD: 1824,
    diffPct: 6.5,
    cashSell: 1.0354,
    cashBuy: 0.8454,
    marketMid: 0.972446,
    bankMid: 0.9404,
    spotAvailable: true,
  },
  PHP: {
    exampleTWD: 30000,
    foreignAtCash: 51440,
    foreignAtMarketMid: 58040,
    foreignAtBankMid: 58005,
    diffForeign: 6600,
    diffTWD: 3411,
    diffPct: 12.8,
    cashSell: 0.5832,
    cashBuy: 0.4512,
    marketMid: 0.516888,
    bankMid: 0.5172,
    spotAvailable: false,
  },
  IDR: {
    exampleTWD: 30000,
    foreignAtCash: 14423077,
    foreignAtMarketMid: 16690906,
    foreignAtBankMid: 17341040,
    diffForeign: 2267829,
    diffTWD: 4076,
    diffPct: 15.7,
    cashSell: 0.00208,
    cashBuy: 0.00138,
    marketMid: 0.001797,
    bankMid: 0.00173,
    spotAvailable: false,
  },
  MYR: {
    exampleTWD: 30000,
    foreignAtCash: 3531,
    foreignAtMarketMid: 3750,
    foreignAtBankMid: 3880,
    diffForeign: 219,
    diffTWD: 1744,
    diffPct: 6.2,
    cashSell: 8.495,
    cashBuy: 6.97,
    marketMid: 8.001024,
    bankMid: 7.7325,
    spotAvailable: false,
  },
  VND: {
    exampleTWD: 30000,
    foreignAtCash: 20833333,
    foreignAtMarketMid: 23492053,
    foreignAtBankMid: 24291498,
    diffForeign: 2658720,
    diffTWD: 3395,
    diffPct: 12.8,
    cashSell: 0.00144,
    cashBuy: 0.00103,
    marketMid: 0.001277,
    bankMid: 0.001235,
    spotAvailable: false,
  },
} as const;

/** 資料更新時間（台灣銀行） */
export const SEO_RATE_EXAMPLES_UPDATE_TIME = '2026/11/30 17:58:51';

export const SEO_RATE_EXAMPLES_BOARD_DATE: string | null = '2026-11-30';

/** 生成日期 */
export const SEO_RATE_EXAMPLES_DATE = '2026-11-30';
