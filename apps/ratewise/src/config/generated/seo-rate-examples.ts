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
 * 匯率時間：2026/12/17 09:28:00
 * 生成日期：2026-12-17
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
    foreignAtBankMid: 909,
    diffForeign: 7,
    diffTWD: 227,
    diffPct: 0.8,
    cashSell: 33.355,
    cashBuy: 32.685,
    marketMid: 33.102718,
    bankMid: 33.02,
    spotAvailable: true,
  },
  JPY: {
    exampleTWD: 30000,
    foreignAtCash: 144439,
    foreignAtMarketMid: 146827,
    foreignAtBankMid: 149031,
    diffForeign: 2388,
    diffTWD: 488,
    diffPct: 1.7,
    cashSell: 0.2077,
    cashBuy: 0.1949,
    marketMid: 0.204323,
    bankMid: 0.2013,
    spotAvailable: true,
  },
  EUR: {
    exampleTWD: 30000,
    foreignAtCash: 837,
    foreignAtMarketMid: 846,
    foreignAtBankMid: 853,
    diffForeign: 9,
    diffTWD: 324,
    diffPct: 1.1,
    cashSell: 35.85,
    cashBuy: 34.51,
    marketMid: 35.46225,
    bankMid: 35.18,
    spotAvailable: true,
  },
  GBP: {
    exampleTWD: 30000,
    foreignAtCash: 695,
    foreignAtMarketMid: 709,
    foreignAtBankMid: 713,
    diffForeign: 14,
    diffTWD: 573,
    diffPct: 1.9,
    cashSell: 43.15,
    cashBuy: 41.03,
    marketMid: 42.326251,
    bankMid: 42.09,
    spotAvailable: true,
  },
  CNY: {
    exampleTWD: 30000,
    foreignAtCash: 6011,
    foreignAtMarketMid: 6072,
    foreignAtBankMid: 6110,
    diffForeign: 61,
    diffTWD: 302,
    diffPct: 1,
    cashSell: 4.991,
    cashBuy: 4.829,
    marketMid: 4.940711,
    bankMid: 4.91,
    spotAvailable: true,
  },
  KRW: {
    exampleTWD: 30000,
    foreignAtCash: 1127820,
    foreignAtMarketMid: 1227908,
    foreignAtBankMid: 1217039,
    diffForeign: 100088,
    diffTWD: 2445,
    diffPct: 8.9,
    cashSell: 0.0266,
    cashBuy: 0.0227,
    marketMid: 0.024432,
    bankMid: 0.02465,
    spotAvailable: false,
  },
  HKD: {
    exampleTWD: 30000,
    foreignAtCash: 7024,
    foreignAtMarketMid: 7097,
    foreignAtBankMid: 7196,
    diffForeign: 73,
    diffTWD: 307,
    diffPct: 1,
    cashSell: 4.271,
    cashBuy: 4.067,
    marketMid: 4.227275,
    bankMid: 4.169,
    spotAvailable: true,
  },
  AUD: {
    exampleTWD: 30000,
    foreignAtCash: 1391,
    foreignAtMarketMid: 1418,
    foreignAtBankMid: 1416,
    diffForeign: 27,
    diffTWD: 568,
    diffPct: 1.9,
    cashSell: 21.57,
    cashBuy: 20.79,
    marketMid: 21.161782,
    bankMid: 21.18,
    spotAvailable: true,
  },
  CAD: {
    exampleTWD: 30000,
    foreignAtCash: 1289,
    foreignAtMarketMid: 1309,
    foreignAtBankMid: 1315,
    diffForeign: 20,
    diffTWD: 453,
    diffPct: 1.5,
    cashSell: 23.27,
    cashBuy: 22.36,
    marketMid: 22.918959,
    bankMid: 22.815,
    spotAvailable: true,
  },
  SGD: {
    exampleTWD: 30000,
    foreignAtCash: 1167,
    foreignAtMarketMid: 1180,
    foreignAtBankMid: 1188,
    diffForeign: 13,
    diffTWD: 334,
    diffPct: 1.1,
    cashSell: 25.71,
    cashBuy: 24.8,
    marketMid: 25.423944,
    bankMid: 25.255,
    spotAvailable: true,
  },
  CHF: {
    exampleTWD: 30000,
    foreignAtCash: 783,
    foreignAtMarketMid: 789,
    foreignAtBankMid: 796,
    diffForeign: 6,
    diffTWD: 223,
    diffPct: 0.7,
    cashSell: 38.3,
    cashBuy: 37.1,
    marketMid: 38.015586,
    bankMid: 37.7,
    spotAvailable: true,
  },
  NZD: {
    exampleTWD: 30000,
    foreignAtCash: 1669,
    foreignAtMarketMid: 1703,
    foreignAtBankMid: 1710,
    diffForeign: 34,
    diffTWD: 595,
    diffPct: 2,
    cashSell: 17.97,
    cashBuy: 17.12,
    marketMid: 17.613386,
    bankMid: 17.545,
    spotAvailable: true,
  },
  THB: {
    exampleTWD: 30000,
    foreignAtCash: 28974,
    foreignAtMarketMid: 30813,
    foreignAtBankMid: 31901,
    diffForeign: 1839,
    diffTWD: 1791,
    diffPct: 6.3,
    cashSell: 1.0354,
    cashBuy: 0.8454,
    marketMid: 0.9736,
    bankMid: 0.9404,
    spotAvailable: true,
  },
  PHP: {
    exampleTWD: 30000,
    foreignAtCash: 51555,
    foreignAtMarketMid: 58156,
    foreignAtBankMid: 58151,
    diffForeign: 6601,
    diffTWD: 3405,
    diffPct: 12.8,
    cashSell: 0.5819,
    cashBuy: 0.4499,
    marketMid: 0.515856,
    bankMid: 0.5159,
    spotAvailable: false,
  },
  IDR: {
    exampleTWD: 30000,
    foreignAtCash: 14084507,
    foreignAtMarketMid: 16677005,
    foreignAtBankMid: 16853933,
    diffForeign: 2592498,
    diffTWD: 4664,
    diffPct: 18.4,
    cashSell: 0.00213,
    cashBuy: 0.00143,
    marketMid: 0.001799,
    bankMid: 0.00178,
    spotAvailable: false,
  },
  MYR: {
    exampleTWD: 30000,
    foreignAtCash: 3571,
    foreignAtMarketMid: 3789,
    foreignAtBankMid: 3927,
    diffForeign: 218,
    diffTWD: 1730,
    diffPct: 6.1,
    cashSell: 8.402,
    cashBuy: 6.877,
    marketMid: 7.917468,
    bankMid: 7.6395,
    spotAvailable: false,
  },
  VND: {
    exampleTWD: 30000,
    foreignAtCash: 20547945,
    foreignAtMarketMid: 23602096,
    foreignAtBankMid: 23904382,
    diffForeign: 3054151,
    diffTWD: 3882,
    diffPct: 14.9,
    cashSell: 0.00146,
    cashBuy: 0.00105,
    marketMid: 0.001271,
    bankMid: 0.001255,
    spotAvailable: false,
  },
} as const;

/** 牌告時間（台北時間，YYYY/MM/DD HH:mm:ss）：臺銀發布時間；來源未提供時為本站檢查時間 */
export const SEO_RATE_EXAMPLES_UPDATE_TIME = '2026/12/17 09:28:00';

/** 與 SEO_RATE_EXAMPLES_UPDATE_TIME 同一時間點的 ISO 8601，供 <time dateTime> */
export const SEO_RATE_EXAMPLES_UPDATE_TIME_ISO = '2026-12-17T01:28:00.000Z';

/** 臺灣銀行牌告發布時間（ISO 8601，供 <time dateTime>；來源未提供時為 null） */
export const SEO_RATE_EXAMPLES_SOURCE_PUBLISHED_AT: string | null = '2026-12-17T01:28:00.000Z';

export const SEO_RATE_EXAMPLES_BOARD_DATE: string | null = '2026-12-17';

/** 生成日期 */
export const SEO_RATE_EXAMPLES_DATE = '2026-12-17';
