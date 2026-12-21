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
 * 匯率時間：2026/12/21 09:24:00
 * 生成日期：2026-12-21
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
    diffTWD: 231,
    diffPct: 0.8,
    cashSell: 33.37,
    cashBuy: 32.7,
    marketMid: 33.112583,
    bankMid: 33.035,
    spotAvailable: true,
  },
  JPY: {
    exampleTWD: 30000,
    foreignAtCash: 144023,
    foreignAtMarketMid: 146611,
    foreignAtBankMid: 148588,
    diffForeign: 2588,
    diffTWD: 530,
    diffPct: 1.8,
    cashSell: 0.2083,
    cashBuy: 0.1955,
    marketMid: 0.204623,
    bankMid: 0.2019,
    spotAvailable: true,
  },
  EUR: {
    exampleTWD: 30000,
    foreignAtCash: 836,
    foreignAtMarketMid: 849,
    foreignAtBankMid: 852,
    diffForeign: 13,
    diffTWD: 471,
    diffPct: 1.6,
    cashSell: 35.9,
    cashBuy: 34.56,
    marketMid: 35.336938,
    bankMid: 35.23,
    spotAvailable: true,
  },
  GBP: {
    exampleTWD: 30000,
    foreignAtCash: 694,
    foreignAtMarketMid: 709,
    foreignAtBankMid: 711,
    diffForeign: 15,
    diffTWD: 661,
    diffPct: 2.3,
    cashSell: 43.25,
    cashBuy: 41.13,
    marketMid: 42.297606,
    bankMid: 42.19,
    spotAvailable: true,
  },
  CNY: {
    exampleTWD: 30000,
    foreignAtCash: 6002,
    foreignAtMarketMid: 6087,
    foreignAtBankMid: 6101,
    diffForeign: 85,
    diffTWD: 417,
    diffPct: 1.4,
    cashSell: 4.998,
    cashBuy: 4.836,
    marketMid: 4.928536,
    bankMid: 4.917,
    spotAvailable: true,
  },
  KRW: {
    exampleTWD: 30000,
    foreignAtCash: 1118568,
    foreignAtMarketMid: 1215586,
    foreignAtBankMid: 1206273,
    diffForeign: 97018,
    diffTWD: 2394,
    diffPct: 8.7,
    cashSell: 0.02682,
    cashBuy: 0.02292,
    marketMid: 0.024679,
    bankMid: 0.02487,
    spotAvailable: false,
  },
  HKD: {
    exampleTWD: 30000,
    foreignAtCash: 7021,
    foreignAtMarketMid: 7102,
    foreignAtBankMid: 7193,
    diffForeign: 81,
    diffTWD: 345,
    diffPct: 1.2,
    cashSell: 4.273,
    cashBuy: 4.069,
    marketMid: 4.223865,
    bankMid: 4.171,
    spotAvailable: true,
  },
  AUD: {
    exampleTWD: 30000,
    foreignAtCash: 1376,
    foreignAtMarketMid: 1401,
    foreignAtBankMid: 1401,
    diffForeign: 25,
    diffTWD: 545,
    diffPct: 1.9,
    cashSell: 21.81,
    cashBuy: 21.03,
    marketMid: 21.413735,
    bankMid: 21.42,
    spotAvailable: true,
  },
  CAD: {
    exampleTWD: 30000,
    foreignAtCash: 1283,
    foreignAtMarketMid: 1307,
    foreignAtBankMid: 1308,
    diffForeign: 24,
    diffTWD: 559,
    diffPct: 1.9,
    cashSell: 23.39,
    cashBuy: 22.48,
    marketMid: 22.954206,
    bankMid: 22.935,
    spotAvailable: true,
  },
  SGD: {
    exampleTWD: 30000,
    foreignAtCash: 1165,
    foreignAtMarketMid: 1180,
    foreignAtBankMid: 1186,
    diffForeign: 15,
    diffTWD: 402,
    diffPct: 1.4,
    cashSell: 25.76,
    cashBuy: 24.85,
    marketMid: 25.414898,
    bankMid: 25.305,
    spotAvailable: true,
  },
  CHF: {
    exampleTWD: 30000,
    foreignAtCash: 778,
    foreignAtMarketMid: 787,
    foreignAtBankMid: 790,
    diffForeign: 9,
    diffTWD: 361,
    diffPct: 1.2,
    cashSell: 38.57,
    cashBuy: 37.37,
    marketMid: 38.1054,
    bankMid: 37.97,
    spotAvailable: true,
  },
  NZD: {
    exampleTWD: 30000,
    foreignAtCash: 1654,
    foreignAtMarketMid: 1691,
    foreignAtBankMid: 1693,
    diffForeign: 37,
    diffTWD: 662,
    diffPct: 2.3,
    cashSell: 18.14,
    cashBuy: 17.29,
    marketMid: 17.739618,
    bankMid: 17.715,
    spotAvailable: true,
  },
  THB: {
    exampleTWD: 30000,
    foreignAtCash: 29169,
    foreignAtMarketMid: 31021,
    foreignAtBankMid: 32137,
    diffForeign: 1852,
    diffTWD: 1791,
    diffPct: 6.3,
    cashSell: 1.0285,
    cashBuy: 0.8385,
    marketMid: 0.967091,
    bankMid: 0.9335,
    spotAvailable: true,
  },
  PHP: {
    exampleTWD: 30000,
    foreignAtCash: 51564,
    foreignAtMarketMid: 58104,
    foreignAtBankMid: 58162,
    diffForeign: 6540,
    diffTWD: 3377,
    diffPct: 12.7,
    cashSell: 0.5818,
    cashBuy: 0.4498,
    marketMid: 0.516316,
    bankMid: 0.5158,
    spotAvailable: false,
  },
  IDR: {
    exampleTWD: 30000,
    foreignAtCash: 14084507,
    foreignAtMarketMid: 16692791,
    foreignAtBankMid: 16853933,
    diffForeign: 2608284,
    diffTWD: 4688,
    diffPct: 18.5,
    cashSell: 0.00213,
    cashBuy: 0.00143,
    marketMid: 0.001797,
    bankMid: 0.00178,
    spotAvailable: false,
  },
  MYR: {
    exampleTWD: 30000,
    foreignAtCash: 3565,
    foreignAtMarketMid: 3794,
    foreignAtBankMid: 3920,
    diffForeign: 229,
    diffTWD: 1809,
    diffPct: 6.4,
    cashSell: 8.415,
    cashBuy: 6.89,
    marketMid: 7.907639,
    bankMid: 7.6525,
    spotAvailable: false,
  },
  VND: {
    exampleTWD: 30000,
    foreignAtCash: 20547945,
    foreignAtMarketMid: 23605497,
    foreignAtBankMid: 23904382,
    diffForeign: 3057552,
    diffTWD: 3886,
    diffPct: 14.9,
    cashSell: 0.00146,
    cashBuy: 0.00105,
    marketMid: 0.001271,
    bankMid: 0.001255,
    spotAvailable: false,
  },
} as const;

/** 牌告時間（台北時間，YYYY/MM/DD HH:mm:ss）：臺銀發布時間；來源未提供時為本站檢查時間 */
export const SEO_RATE_EXAMPLES_UPDATE_TIME = '2026/12/21 09:24:00';

/** 與 SEO_RATE_EXAMPLES_UPDATE_TIME 同一時間點的 ISO 8601，供 <time dateTime> */
export const SEO_RATE_EXAMPLES_UPDATE_TIME_ISO = '2026-12-21T01:24:00.000Z';

/** 臺灣銀行牌告發布時間（ISO 8601，供 <time dateTime>；來源未提供時為 null） */
export const SEO_RATE_EXAMPLES_SOURCE_PUBLISHED_AT: string | null = '2026-12-21T01:24:00.000Z';

export const SEO_RATE_EXAMPLES_BOARD_DATE: string | null = '2026-12-21';

/** 生成日期 */
export const SEO_RATE_EXAMPLES_DATE = '2026-12-21';
