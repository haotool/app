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
 * 匯率時間：2026/12/10 09:18:00
 * 生成日期：2026-12-10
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
    foreignAtBankMid: 911,
    diffForeign: 7,
    diffTWD: 225,
    diffPct: 0.8,
    cashSell: 33.28,
    cashBuy: 32.61,
    marketMid: 33.030553,
    bankMid: 32.945,
    spotAvailable: true,
  },
  JPY: {
    exampleTWD: 30000,
    foreignAtCash: 143678,
    foreignAtMarketMid: 146430,
    foreignAtBankMid: 148221,
    diffForeign: 2752,
    diffTWD: 564,
    diffPct: 1.9,
    cashSell: 0.2088,
    cashBuy: 0.196,
    marketMid: 0.204877,
    bankMid: 0.2024,
    spotAvailable: true,
  },
  EUR: {
    exampleTWD: 30000,
    foreignAtCash: 823,
    foreignAtMarketMid: 835,
    foreignAtBankMid: 838,
    diffForeign: 12,
    diffTWD: 432,
    diffPct: 1.5,
    cashSell: 36.46,
    cashBuy: 35.12,
    marketMid: 35.935029,
    bankMid: 35.79,
    spotAvailable: true,
  },
  GBP: {
    exampleTWD: 30000,
    foreignAtCash: 682,
    foreignAtMarketMid: 696,
    foreignAtBankMid: 699,
    diffForeign: 14,
    diffTWD: 617,
    diffPct: 2.1,
    cashSell: 43.98,
    cashBuy: 41.86,
    marketMid: 43.075598,
    bankMid: 42.92,
    spotAvailable: true,
  },
  CNY: {
    exampleTWD: 30000,
    foreignAtCash: 5984,
    foreignAtMarketMid: 6069,
    foreignAtBankMid: 6083,
    diffForeign: 85,
    diffTWD: 418,
    diffPct: 1.4,
    cashSell: 5.013,
    cashBuy: 4.851,
    marketMid: 4.943154,
    bankMid: 4.932,
    spotAvailable: true,
  },
  KRW: {
    exampleTWD: 30000,
    foreignAtCash: 1103753,
    foreignAtMarketMid: 1198070,
    foreignAtBankMid: 1189061,
    diffForeign: 94317,
    diffTWD: 2362,
    diffPct: 8.5,
    cashSell: 0.02718,
    cashBuy: 0.02328,
    marketMid: 0.02504,
    bankMid: 0.02523,
    spotAvailable: false,
  },
  HKD: {
    exampleTWD: 30000,
    foreignAtCash: 7036,
    foreignAtMarketMid: 7112,
    foreignAtBankMid: 7208,
    diffForeign: 76,
    diffTWD: 322,
    diffPct: 1.1,
    cashSell: 4.264,
    cashBuy: 4.06,
    marketMid: 4.218181,
    bankMid: 4.162,
    spotAvailable: true,
  },
  AUD: {
    exampleTWD: 30000,
    foreignAtCash: 1356,
    foreignAtMarketMid: 1377,
    foreignAtBankMid: 1380,
    diffForeign: 21,
    diffTWD: 465,
    diffPct: 1.6,
    cashSell: 22.13,
    cashBuy: 21.35,
    marketMid: 21.786967,
    bankMid: 21.74,
    spotAvailable: true,
  },
  CAD: {
    exampleTWD: 30000,
    foreignAtCash: 1276,
    foreignAtMarketMid: 1297,
    foreignAtBankMid: 1301,
    diffForeign: 21,
    diffTWD: 492,
    diffPct: 1.7,
    cashSell: 23.51,
    cashBuy: 22.6,
    marketMid: 23.124061,
    bankMid: 23.055,
    spotAvailable: true,
  },
  SGD: {
    exampleTWD: 30000,
    foreignAtCash: 1159,
    foreignAtMarketMid: 1174,
    foreignAtBankMid: 1179,
    diffForeign: 15,
    diffTWD: 392,
    diffPct: 1.3,
    cashSell: 25.89,
    cashBuy: 24.98,
    marketMid: 25.551922,
    bankMid: 25.435,
    spotAvailable: true,
  },
  CHF: {
    exampleTWD: 30000,
    foreignAtCash: 767,
    foreignAtMarketMid: 776,
    foreignAtBankMid: 779,
    diffForeign: 9,
    diffTWD: 349,
    diffPct: 1.2,
    cashSell: 39.09,
    cashBuy: 37.89,
    marketMid: 38.635398,
    bankMid: 38.49,
    spotAvailable: true,
  },
  NZD: {
    exampleTWD: 30000,
    foreignAtCash: 1639,
    foreignAtMarketMid: 1671,
    foreignAtBankMid: 1678,
    diffForeign: 32,
    diffTWD: 574,
    diffPct: 2,
    cashSell: 18.3,
    cashBuy: 17.45,
    marketMid: 17.949777,
    bankMid: 17.875,
    spotAvailable: true,
  },
  THB: {
    exampleTWD: 30000,
    foreignAtCash: 28949,
    foreignAtMarketMid: 30764,
    foreignAtBankMid: 31871,
    diffForeign: 1815,
    diffTWD: 1770,
    diffPct: 6.3,
    cashSell: 1.0363,
    cashBuy: 0.8463,
    marketMid: 0.975151,
    bankMid: 0.9413,
    spotAvailable: true,
  },
  PHP: {
    exampleTWD: 30000,
    foreignAtCash: 51600,
    foreignAtMarketMid: 58325,
    foreignAtBankMid: 58207,
    diffForeign: 6725,
    diffTWD: 3459,
    diffPct: 13,
    cashSell: 0.5814,
    cashBuy: 0.4494,
    marketMid: 0.514356,
    bankMid: 0.5154,
    spotAvailable: false,
  },
  IDR: {
    exampleTWD: 30000,
    foreignAtCash: 14084507,
    foreignAtMarketMid: 16672754,
    foreignAtBankMid: 16853933,
    diffForeign: 2588247,
    diffTWD: 4657,
    diffPct: 18.4,
    cashSell: 0.00213,
    cashBuy: 0.00143,
    marketMid: 0.001799,
    bankMid: 0.00178,
    spotAvailable: false,
  },
  MYR: {
    exampleTWD: 30000,
    foreignAtCash: 3530,
    foreignAtMarketMid: 3758,
    foreignAtBankMid: 3878,
    diffForeign: 228,
    diffTWD: 1818,
    diffPct: 6.5,
    cashSell: 8.499,
    cashBuy: 6.974,
    marketMid: 7.983904,
    bankMid: 7.7365,
    spotAvailable: false,
  },
  VND: {
    exampleTWD: 30000,
    foreignAtCash: 20547945,
    foreignAtMarketMid: 23569865,
    foreignAtBankMid: 23904382,
    diffForeign: 3021920,
    diffTWD: 3846,
    diffPct: 14.7,
    cashSell: 0.00146,
    cashBuy: 0.00105,
    marketMid: 0.001273,
    bankMid: 0.001255,
    spotAvailable: false,
  },
} as const;

/** 牌告時間（台北時間，YYYY/MM/DD HH:mm:ss）：臺銀發布時間；來源未提供時為本站檢查時間 */
export const SEO_RATE_EXAMPLES_UPDATE_TIME = '2026/12/10 09:18:00';

/** 與 SEO_RATE_EXAMPLES_UPDATE_TIME 同一時間點的 ISO 8601，供 <time dateTime> */
export const SEO_RATE_EXAMPLES_UPDATE_TIME_ISO = '2026-12-10T01:18:00.000Z';

/** 臺灣銀行牌告發布時間（ISO 8601，供 <time dateTime>；來源未提供時為 null） */
export const SEO_RATE_EXAMPLES_SOURCE_PUBLISHED_AT: string | null = '2026-12-10T01:18:00.000Z';

export const SEO_RATE_EXAMPLES_BOARD_DATE: string | null = '2026-12-10';

/** 生成日期 */
export const SEO_RATE_EXAMPLES_DATE = '2026-12-10';
