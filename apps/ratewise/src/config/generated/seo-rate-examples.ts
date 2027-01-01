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
 * 匯率時間：2027/01/01 12:05:00
 * 生成日期：2027-01-01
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
    foreignAtMarketMid: 904,
    foreignAtBankMid: 908,
    diffForeign: 5,
    diffTWD: 181,
    diffPct: 0.6,
    cashSell: 33.37,
    cashBuy: 32.7,
    marketMid: 33.168596,
    bankMid: 33.035,
    spotAvailable: true,
  },
  JPY: {
    exampleTWD: 30000,
    foreignAtCash: 145138,
    foreignAtMarketMid: 147322,
    foreignAtBankMid: 149775,
    diffForeign: 2184,
    diffTWD: 445,
    diffPct: 1.5,
    cashSell: 0.2067,
    cashBuy: 0.1939,
    marketMid: 0.203636,
    bankMid: 0.2003,
    spotAvailable: true,
  },
  EUR: {
    exampleTWD: 30000,
    foreignAtCash: 847,
    foreignAtMarketMid: 856,
    foreignAtBankMid: 863,
    diffForeign: 9,
    diffTWD: 324,
    diffPct: 1.1,
    cashSell: 35.43,
    cashBuy: 34.09,
    marketMid: 35.047138,
    bankMid: 34.76,
    spotAvailable: true,
  },
  GBP: {
    exampleTWD: 30000,
    foreignAtCash: 699,
    foreignAtMarketMid: 713,
    foreignAtBankMid: 717,
    diffForeign: 14,
    diffTWD: 577,
    diffPct: 2,
    cashSell: 42.89,
    cashBuy: 40.77,
    marketMid: 42.064527,
    bankMid: 41.83,
    spotAvailable: true,
  },
  CNY: {
    exampleTWD: 30000,
    foreignAtCash: 5964,
    foreignAtMarketMid: 6036,
    foreignAtBankMid: 6062,
    diffForeign: 72,
    diffTWD: 357,
    diffPct: 1.2,
    cashSell: 5.03,
    cashBuy: 4.868,
    marketMid: 4.970179,
    bankMid: 4.949,
    spotAvailable: true,
  },
  KRW: {
    exampleTWD: 30000,
    foreignAtCash: 1109878,
    foreignAtMarketMid: 1202536,
    foreignAtBankMid: 1196172,
    diffForeign: 92658,
    diffTWD: 2312,
    diffPct: 8.3,
    cashSell: 0.02703,
    cashBuy: 0.02313,
    marketMid: 0.024947,
    bankMid: 0.02508,
    spotAvailable: false,
  },
  HKD: {
    exampleTWD: 30000,
    foreignAtCash: 7027,
    foreignAtMarketMid: 7107,
    foreignAtBankMid: 7199,
    diffForeign: 80,
    diffTWD: 334,
    diffPct: 1.1,
    cashSell: 4.269,
    cashBuy: 4.065,
    marketMid: 4.221458,
    bankMid: 4.167,
    spotAvailable: true,
  },
  AUD: {
    exampleTWD: 30000,
    foreignAtCash: 1374,
    foreignAtMarketMid: 1395,
    foreignAtBankMid: 1399,
    diffForeign: 21,
    diffTWD: 448,
    diffPct: 1.5,
    cashSell: 21.83,
    cashBuy: 21.05,
    marketMid: 21.503989,
    bankMid: 21.44,
    spotAvailable: true,
  },
  CAD: {
    exampleTWD: 30000,
    foreignAtCash: 1287,
    foreignAtMarketMid: 1307,
    foreignAtBankMid: 1313,
    diffForeign: 20,
    diffTWD: 465,
    diffPct: 1.6,
    cashSell: 23.31,
    cashBuy: 22.4,
    marketMid: 22.948939,
    bankMid: 22.855,
    spotAvailable: true,
  },
  SGD: {
    exampleTWD: 30000,
    foreignAtCash: 1166,
    foreignAtMarketMid: 1180,
    foreignAtBankMid: 1187,
    diffForeign: 14,
    diffTWD: 353,
    diffPct: 1.2,
    cashSell: 25.72,
    cashBuy: 24.81,
    marketMid: 25.417482,
    bankMid: 25.265,
    spotAvailable: true,
  },
  CHF: {
    exampleTWD: 30000,
    foreignAtCash: 785,
    foreignAtMarketMid: 789,
    foreignAtBankMid: 797,
    diffForeign: 4,
    diffTWD: 139,
    diffPct: 0.5,
    cashSell: 38.22,
    cashBuy: 37.02,
    marketMid: 38.043065,
    bankMid: 37.62,
    spotAvailable: true,
  },
  NZD: {
    exampleTWD: 30000,
    foreignAtCash: 1669,
    foreignAtMarketMid: 1698,
    foreignAtBankMid: 1709,
    diffForeign: 29,
    diffTWD: 515,
    diffPct: 1.7,
    cashSell: 17.98,
    cashBuy: 17.13,
    marketMid: 17.671279,
    bankMid: 17.555,
    spotAvailable: true,
  },
  THB: {
    exampleTWD: 30000,
    foreignAtCash: 29073,
    foreignAtMarketMid: 30859,
    foreignAtBankMid: 32020,
    diffForeign: 1786,
    diffTWD: 1737,
    diffPct: 6.1,
    cashSell: 1.0319,
    cashBuy: 0.8419,
    marketMid: 0.97217,
    bankMid: 0.9369,
    spotAvailable: true,
  },
  PHP: {
    exampleTWD: 30000,
    foreignAtCash: 51680,
    foreignAtMarketMid: 58170,
    foreignAtBankMid: 58309,
    diffForeign: 6490,
    diffTWD: 3347,
    diffPct: 12.6,
    cashSell: 0.5805,
    cashBuy: 0.4485,
    marketMid: 0.515733,
    bankMid: 0.5145,
    spotAvailable: false,
  },
  IDR: {
    exampleTWD: 30000,
    foreignAtCash: 14423077,
    foreignAtMarketMid: 16728527,
    foreignAtBankMid: 17341040,
    diffForeign: 2305450,
    diffTWD: 4134,
    diffPct: 16,
    cashSell: 0.00208,
    cashBuy: 0.00138,
    marketMid: 0.001793,
    bankMid: 0.00173,
    spotAvailable: false,
  },
  MYR: {
    exampleTWD: 30000,
    foreignAtCash: 3564,
    foreignAtMarketMid: 3786,
    foreignAtBankMid: 3919,
    diffForeign: 222,
    diffTWD: 1762,
    diffPct: 6.2,
    cashSell: 8.418,
    cashBuy: 6.893,
    marketMid: 7.923491,
    bankMid: 7.6555,
    spotAvailable: false,
  },
  VND: {
    exampleTWD: 30000,
    foreignAtCash: 20833333,
    foreignAtMarketMid: 23570693,
    foreignAtBankMid: 24291498,
    diffForeign: 2737360,
    diffTWD: 3484,
    diffPct: 13.1,
    cashSell: 0.00144,
    cashBuy: 0.00103,
    marketMid: 0.001273,
    bankMid: 0.001235,
    spotAvailable: false,
  },
} as const;

/** 牌告時間（台北時間，YYYY/MM/DD HH:mm:ss）：臺銀發布時間；來源未提供時為本站檢查時間 */
export const SEO_RATE_EXAMPLES_UPDATE_TIME = '2027/01/01 12:05:00';

/** 與 SEO_RATE_EXAMPLES_UPDATE_TIME 同一時間點的 ISO 8601，供 <time dateTime> */
export const SEO_RATE_EXAMPLES_UPDATE_TIME_ISO = '2027-01-01T04:05:00.000Z';

/** 臺灣銀行牌告發布時間（ISO 8601，供 <time dateTime>；來源未提供時為 null） */
export const SEO_RATE_EXAMPLES_SOURCE_PUBLISHED_AT: string | null = '2027-01-01T04:05:00.000Z';

export const SEO_RATE_EXAMPLES_BOARD_DATE: string | null = '2027-01-01';

/** 生成日期 */
export const SEO_RATE_EXAMPLES_DATE = '2027-01-01';
