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
 * 匯率時間：2026/12/18 15:44:00
 * 生成日期：2026-12-18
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
    foreignAtMarketMid: 907,
    foreignAtBankMid: 907,
    diffForeign: 9,
    diffTWD: 283,
    diffPct: 1,
    cashSell: 33.4,
    cashBuy: 32.73,
    marketMid: 33.085194,
    bankMid: 33.065,
    spotAvailable: true,
  },
  JPY: {
    exampleTWD: 30000,
    foreignAtCash: 143609,
    foreignAtMarketMid: 146395,
    foreignAtBankMid: 148148,
    diffForeign: 2786,
    diffTWD: 571,
    diffPct: 1.9,
    cashSell: 0.2089,
    cashBuy: 0.1961,
    marketMid: 0.204926,
    bankMid: 0.2025,
    spotAvailable: true,
  },
  EUR: {
    exampleTWD: 30000,
    foreignAtCash: 833,
    foreignAtMarketMid: 846,
    foreignAtBankMid: 848,
    diffForeign: 13,
    diffTWD: 467,
    diffPct: 1.6,
    cashSell: 36.03,
    cashBuy: 34.69,
    marketMid: 35.468539,
    bankMid: 35.36,
    spotAvailable: true,
  },
  GBP: {
    exampleTWD: 30000,
    foreignAtCash: 693,
    foreignAtMarketMid: 709,
    foreignAtBankMid: 711,
    diffForeign: 16,
    diffTWD: 679,
    diffPct: 2.3,
    cashSell: 43.27,
    cashBuy: 41.15,
    marketMid: 42.290451,
    bankMid: 42.21,
    spotAvailable: true,
  },
  CNY: {
    exampleTWD: 30000,
    foreignAtCash: 5998,
    foreignAtMarketMid: 6090,
    foreignAtBankMid: 6096,
    diffForeign: 92,
    diffTWD: 455,
    diffPct: 1.5,
    cashSell: 5.002,
    cashBuy: 4.84,
    marketMid: 4.926108,
    bankMid: 4.921,
    spotAvailable: true,
  },
  KRW: {
    exampleTWD: 30000,
    foreignAtCash: 1118985,
    foreignAtMarketMid: 1216486,
    foreignAtBankMid: 1206758,
    diffForeign: 97501,
    diffTWD: 2404,
    diffPct: 8.7,
    cashSell: 0.02681,
    cashBuy: 0.02291,
    marketMid: 0.024661,
    bankMid: 0.02486,
    spotAvailable: false,
  },
  HKD: {
    exampleTWD: 30000,
    foreignAtCash: 7016,
    foreignAtMarketMid: 7099,
    foreignAtBankMid: 7187,
    diffForeign: 83,
    diffTWD: 352,
    diffPct: 1.2,
    cashSell: 4.276,
    cashBuy: 4.072,
    marketMid: 4.22581,
    bankMid: 4.174,
    spotAvailable: true,
  },
  AUD: {
    exampleTWD: 30000,
    foreignAtCash: 1376,
    foreignAtMarketMid: 1410,
    foreignAtBankMid: 1401,
    diffForeign: 34,
    diffTWD: 725,
    diffPct: 2.5,
    cashSell: 21.8,
    cashBuy: 21.02,
    marketMid: 21.272975,
    bankMid: 21.41,
    spotAvailable: true,
  },
  CAD: {
    exampleTWD: 30000,
    foreignAtCash: 1284,
    foreignAtMarketMid: 1309,
    foreignAtBankMid: 1310,
    diffForeign: 25,
    diffTWD: 573,
    diffPct: 1.9,
    cashSell: 23.36,
    cashBuy: 22.45,
    marketMid: 22.913707,
    bankMid: 22.905,
    spotAvailable: true,
  },
  SGD: {
    exampleTWD: 30000,
    foreignAtCash: 1163,
    foreignAtMarketMid: 1180,
    foreignAtBankMid: 1184,
    diffForeign: 17,
    diffTWD: 422,
    diffPct: 1.4,
    cashSell: 25.79,
    cashBuy: 24.88,
    marketMid: 25.427177,
    bankMid: 25.335,
    spotAvailable: true,
  },
  CHF: {
    exampleTWD: 30000,
    foreignAtCash: 777,
    foreignAtMarketMid: 788,
    foreignAtBankMid: 789,
    diffForeign: 11,
    diffTWD: 430,
    diffPct: 1.5,
    cashSell: 38.61,
    cashBuy: 37.41,
    marketMid: 38.056095,
    bankMid: 38.01,
    spotAvailable: true,
  },
  NZD: {
    exampleTWD: 30000,
    foreignAtCash: 1659,
    foreignAtMarketMid: 1700,
    foreignAtBankMid: 1699,
    diffForeign: 41,
    diffTWD: 711,
    diffPct: 2.4,
    cashSell: 18.08,
    cashBuy: 17.23,
    marketMid: 17.651316,
    bankMid: 17.655,
    spotAvailable: true,
  },
  THB: {
    exampleTWD: 30000,
    foreignAtCash: 29106,
    foreignAtMarketMid: 30863,
    foreignAtBankMid: 32062,
    diffForeign: 1757,
    diffTWD: 1708,
    diffPct: 6,
    cashSell: 1.0307,
    cashBuy: 0.8407,
    marketMid: 0.972028,
    bankMid: 0.9357,
    spotAvailable: true,
  },
  PHP: {
    exampleTWD: 30000,
    foreignAtCash: 51529,
    foreignAtMarketMid: 58212,
    foreignAtBankMid: 58117,
    diffForeign: 6683,
    diffTWD: 3444,
    diffPct: 13,
    cashSell: 0.5822,
    cashBuy: 0.4502,
    marketMid: 0.515354,
    bankMid: 0.5162,
    spotAvailable: false,
  },
  IDR: {
    exampleTWD: 30000,
    foreignAtCash: 14084507,
    foreignAtMarketMid: 16742740,
    foreignAtBankMid: 16853933,
    diffForeign: 2658233,
    diffTWD: 4763,
    diffPct: 18.9,
    cashSell: 0.00213,
    cashBuy: 0.00143,
    marketMid: 0.001792,
    bankMid: 0.00178,
    spotAvailable: false,
  },
  MYR: {
    exampleTWD: 30000,
    foreignAtCash: 3560,
    foreignAtMarketMid: 3791,
    foreignAtBankMid: 3915,
    diffForeign: 231,
    diffTWD: 1824,
    diffPct: 6.5,
    cashSell: 8.426,
    cashBuy: 6.901,
    marketMid: 7.913834,
    bankMid: 7.6635,
    spotAvailable: false,
  },
  VND: {
    exampleTWD: 30000,
    foreignAtCash: 20547945,
    foreignAtMarketMid: 23660821,
    foreignAtBankMid: 23904382,
    diffForeign: 3112876,
    diffTWD: 3947,
    diffPct: 15.1,
    cashSell: 0.00146,
    cashBuy: 0.00105,
    marketMid: 0.001268,
    bankMid: 0.001255,
    spotAvailable: false,
  },
} as const;

/** 牌告時間（台北時間，YYYY/MM/DD HH:mm:ss）：臺銀發布時間；來源未提供時為本站檢查時間 */
export const SEO_RATE_EXAMPLES_UPDATE_TIME = '2026/12/18 15:44:00';

/** 與 SEO_RATE_EXAMPLES_UPDATE_TIME 同一時間點的 ISO 8601，供 <time dateTime> */
export const SEO_RATE_EXAMPLES_UPDATE_TIME_ISO = '2026-12-18T07:44:00.000Z';

/** 臺灣銀行牌告發布時間（ISO 8601，供 <time dateTime>；來源未提供時為 null） */
export const SEO_RATE_EXAMPLES_SOURCE_PUBLISHED_AT: string | null = '2026-12-18T07:44:00.000Z';

export const SEO_RATE_EXAMPLES_BOARD_DATE: string | null = '2026-12-18';

/** 生成日期 */
export const SEO_RATE_EXAMPLES_DATE = '2026-12-18';
