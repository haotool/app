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
 * 匯率時間：2026/12/31 16:05:00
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
    diffTWD: 223,
    diffPct: 0.8,
    cashSell: 33.36,
    cashBuy: 32.69,
    marketMid: 33.111486,
    bankMid: 33.025,
    spotAvailable: true,
  },
  JPY: {
    exampleTWD: 30000,
    foreignAtCash: 144788,
    foreignAtMarketMid: 147352,
    foreignAtBankMid: 149402,
    diffForeign: 2564,
    diffTWD: 522,
    diffPct: 1.8,
    cashSell: 0.2072,
    cashBuy: 0.1944,
    marketMid: 0.203594,
    bankMid: 0.2008,
    spotAvailable: true,
  },
  EUR: {
    exampleTWD: 30000,
    foreignAtCash: 846,
    foreignAtMarketMid: 855,
    foreignAtBankMid: 862,
    diffForeign: 9,
    diffTWD: 344,
    diffPct: 1.2,
    cashSell: 35.48,
    cashBuy: 34.14,
    marketMid: 35.072952,
    bankMid: 34.81,
    spotAvailable: true,
  },
  GBP: {
    exampleTWD: 30000,
    foreignAtCash: 700,
    foreignAtMarketMid: 714,
    foreignAtBankMid: 718,
    diffForeign: 14,
    diffTWD: 564,
    diffPct: 1.9,
    cashSell: 42.84,
    cashBuy: 40.72,
    marketMid: 42.034468,
    bankMid: 41.78,
    spotAvailable: true,
  },
  CNY: {
    exampleTWD: 30000,
    foreignAtCash: 5969,
    foreignAtMarketMid: 6057,
    foreignAtBankMid: 6067,
    diffForeign: 88,
    diffTWD: 436,
    diffPct: 1.5,
    cashSell: 5.026,
    cashBuy: 4.864,
    marketMid: 4.952947,
    bankMid: 4.945,
    spotAvailable: true,
  },
  KRW: {
    exampleTWD: 30000,
    foreignAtCash: 1109057,
    foreignAtMarketMid: 1208822,
    foreignAtBankMid: 1195219,
    diffForeign: 99765,
    diffTWD: 2476,
    diffPct: 9,
    cashSell: 0.02705,
    cashBuy: 0.02315,
    marketMid: 0.024818,
    bankMid: 0.0251,
    spotAvailable: false,
  },
  HKD: {
    exampleTWD: 30000,
    foreignAtCash: 7031,
    foreignAtMarketMid: 7111,
    foreignAtBankMid: 7203,
    diffForeign: 80,
    diffTWD: 340,
    diffPct: 1.1,
    cashSell: 4.267,
    cashBuy: 4.063,
    marketMid: 4.218662,
    bankMid: 4.165,
    spotAvailable: true,
  },
  AUD: {
    exampleTWD: 30000,
    foreignAtCash: 1375,
    foreignAtMarketMid: 1400,
    foreignAtBankMid: 1400,
    diffForeign: 25,
    diffTWD: 528,
    diffPct: 1.8,
    cashSell: 21.82,
    cashBuy: 21.04,
    marketMid: 21.435768,
    bankMid: 21.43,
    spotAvailable: true,
  },
  CAD: {
    exampleTWD: 30000,
    foreignAtCash: 1286,
    foreignAtMarketMid: 1309,
    foreignAtBankMid: 1311,
    diffForeign: 23,
    diffTWD: 518,
    diffPct: 1.8,
    cashSell: 23.33,
    cashBuy: 22.42,
    marketMid: 22.92684,
    bankMid: 22.875,
    spotAvailable: true,
  },
  SGD: {
    exampleTWD: 30000,
    foreignAtCash: 1166,
    foreignAtMarketMid: 1181,
    foreignAtBankMid: 1187,
    diffForeign: 15,
    diffTWD: 379,
    diffPct: 1.3,
    cashSell: 25.72,
    cashBuy: 24.81,
    marketMid: 25.394891,
    bankMid: 25.265,
    spotAvailable: true,
  },
  CHF: {
    exampleTWD: 30000,
    foreignAtCash: 783,
    foreignAtMarketMid: 787,
    foreignAtBankMid: 795,
    diffForeign: 4,
    diffTWD: 167,
    diffPct: 0.6,
    cashSell: 38.32,
    cashBuy: 37.12,
    marketMid: 38.106852,
    bankMid: 37.72,
    spotAvailable: true,
  },
  NZD: {
    exampleTWD: 30000,
    foreignAtCash: 1667,
    foreignAtMarketMid: 1692,
    foreignAtBankMid: 1707,
    diffForeign: 25,
    diffTWD: 449,
    diffPct: 1.5,
    cashSell: 18,
    cashBuy: 17.15,
    marketMid: 17.730811,
    bankMid: 17.575,
    spotAvailable: true,
  },
  THB: {
    exampleTWD: 30000,
    foreignAtCash: 29002,
    foreignAtMarketMid: 30843,
    foreignAtBankMid: 31935,
    diffForeign: 1841,
    diffTWD: 1791,
    diffPct: 6.3,
    cashSell: 1.0344,
    cashBuy: 0.8444,
    marketMid: 0.972659,
    bankMid: 0.9394,
    spotAvailable: true,
  },
  PHP: {
    exampleTWD: 30000,
    foreignAtCash: 51635,
    foreignAtMarketMid: 58223,
    foreignAtBankMid: 58252,
    diffForeign: 6588,
    diffTWD: 3395,
    diffPct: 12.8,
    cashSell: 0.581,
    cashBuy: 0.449,
    marketMid: 0.51526,
    bankMid: 0.515,
    spotAvailable: false,
  },
  IDR: {
    exampleTWD: 30000,
    foreignAtCash: 14084507,
    foreignAtMarketMid: 16756417,
    foreignAtBankMid: 16853933,
    diffForeign: 2671910,
    diffTWD: 4784,
    diffPct: 19,
    cashSell: 0.00213,
    cashBuy: 0.00143,
    marketMid: 0.00179,
    bankMid: 0.00178,
    spotAvailable: false,
  },
  MYR: {
    exampleTWD: 30000,
    foreignAtCash: 3565,
    foreignAtMarketMid: 3779,
    foreignAtBankMid: 3920,
    diffForeign: 214,
    diffTWD: 1701,
    diffPct: 6,
    cashSell: 8.415,
    cashBuy: 6.89,
    marketMid: 7.937768,
    bankMid: 7.6525,
    spotAvailable: false,
  },
  VND: {
    exampleTWD: 30000,
    foreignAtCash: 20547945,
    foreignAtMarketMid: 23537226,
    foreignAtBankMid: 23904382,
    diffForeign: 2989281,
    diffTWD: 3810,
    diffPct: 14.5,
    cashSell: 0.00146,
    cashBuy: 0.00105,
    marketMid: 0.001275,
    bankMid: 0.001255,
    spotAvailable: false,
  },
} as const;

/** 牌告時間（台北時間，YYYY/MM/DD HH:mm:ss）：臺銀發布時間；來源未提供時為本站檢查時間 */
export const SEO_RATE_EXAMPLES_UPDATE_TIME = '2026/12/31 16:05:00';

/** 與 SEO_RATE_EXAMPLES_UPDATE_TIME 同一時間點的 ISO 8601，供 <time dateTime> */
export const SEO_RATE_EXAMPLES_UPDATE_TIME_ISO = '2026-12-31T08:05:00.000Z';

/** 臺灣銀行牌告發布時間（ISO 8601，供 <time dateTime>；來源未提供時為 null） */
export const SEO_RATE_EXAMPLES_SOURCE_PUBLISHED_AT: string | null = '2026-12-31T08:05:00.000Z';

export const SEO_RATE_EXAMPLES_BOARD_DATE: string | null = '2026-12-31';

/** 生成日期 */
export const SEO_RATE_EXAMPLES_DATE = '2026-12-31';
