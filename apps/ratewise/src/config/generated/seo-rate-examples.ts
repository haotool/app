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
 * 匯率時間：2026/12/11 09:30:00
 * 生成日期：2026-12-11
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
    foreignAtCash: 900,
    foreignAtMarketMid: 907,
    foreignAtBankMid: 909,
    diffForeign: 7,
    diffTWD: 248,
    diffPct: 0.8,
    cashSell: 33.35,
    cashBuy: 32.68,
    marketMid: 33.074252,
    bankMid: 33.015,
    spotAvailable: true,
  },
  JPY: {
    exampleTWD: 30000,
    foreignAtCash: 144023,
    foreignAtMarketMid: 146404,
    foreignAtBankMid: 148588,
    diffForeign: 2381,
    diffTWD: 488,
    diffPct: 1.7,
    cashSell: 0.2083,
    cashBuy: 0.1955,
    marketMid: 0.204912,
    bankMid: 0.2019,
    spotAvailable: true,
  },
  EUR: {
    exampleTWD: 30000,
    foreignAtCash: 830,
    foreignAtMarketMid: 838,
    foreignAtBankMid: 845,
    diffForeign: 8,
    diffTWD: 289,
    diffPct: 1,
    cashSell: 36.16,
    cashBuy: 34.82,
    marketMid: 35.811488,
    bankMid: 35.49,
    spotAvailable: true,
  },
  GBP: {
    exampleTWD: 30000,
    foreignAtCash: 687,
    foreignAtMarketMid: 699,
    foreignAtBankMid: 705,
    diffForeign: 12,
    diffTWD: 481,
    diffPct: 1.6,
    cashSell: 43.64,
    cashBuy: 41.52,
    marketMid: 42.94057,
    bankMid: 42.58,
    spotAvailable: true,
  },
  CNY: {
    exampleTWD: 30000,
    foreignAtCash: 5982,
    foreignAtMarketMid: 6066,
    foreignAtBankMid: 6080,
    diffForeign: 84,
    diffTWD: 415,
    diffPct: 1.4,
    cashSell: 5.015,
    cashBuy: 4.853,
    marketMid: 4.945598,
    bankMid: 4.934,
    spotAvailable: true,
  },
  KRW: {
    exampleTWD: 30000,
    foreignAtCash: 1111935,
    foreignAtMarketMid: 1206166,
    foreignAtBankMid: 1198562,
    diffForeign: 94231,
    diffTWD: 2344,
    diffPct: 8.5,
    cashSell: 0.02698,
    cashBuy: 0.02308,
    marketMid: 0.024872,
    bankMid: 0.02503,
    spotAvailable: false,
  },
  HKD: {
    exampleTWD: 30000,
    foreignAtCash: 7024,
    foreignAtMarketMid: 7109,
    foreignAtBankMid: 7196,
    diffForeign: 85,
    diffTWD: 359,
    diffPct: 1.2,
    cashSell: 4.271,
    cashBuy: 4.067,
    marketMid: 4.219837,
    bankMid: 4.169,
    spotAvailable: true,
  },
  AUD: {
    exampleTWD: 30000,
    foreignAtCash: 1372,
    foreignAtMarketMid: 1391,
    foreignAtBankMid: 1397,
    diffForeign: 19,
    diffTWD: 409,
    diffPct: 1.4,
    cashSell: 21.87,
    cashBuy: 21.09,
    marketMid: 21.572181,
    bankMid: 21.48,
    spotAvailable: true,
  },
  CAD: {
    exampleTWD: 30000,
    foreignAtCash: 1283,
    foreignAtMarketMid: 1301,
    foreignAtBankMid: 1308,
    diffForeign: 18,
    diffTWD: 426,
    diffPct: 1.4,
    cashSell: 23.39,
    cashBuy: 22.48,
    marketMid: 23.057945,
    bankMid: 22.935,
    spotAvailable: true,
  },
  SGD: {
    exampleTWD: 30000,
    foreignAtCash: 1161,
    foreignAtMarketMid: 1174,
    foreignAtBankMid: 1182,
    diffForeign: 13,
    diffTWD: 333,
    diffPct: 1.1,
    cashSell: 25.83,
    cashBuy: 24.92,
    marketMid: 25.543437,
    bankMid: 25.375,
    spotAvailable: true,
  },
  CHF: {
    exampleTWD: 30000,
    foreignAtCash: 776,
    foreignAtMarketMid: 780,
    foreignAtBankMid: 788,
    diffForeign: 4,
    diffTWD: 172,
    diffPct: 0.6,
    cashSell: 38.68,
    cashBuy: 37.48,
    marketMid: 38.45858,
    bankMid: 38.08,
    spotAvailable: true,
  },
  NZD: {
    exampleTWD: 30000,
    foreignAtCash: 1658,
    foreignAtMarketMid: 1690,
    foreignAtBankMid: 1698,
    diffForeign: 32,
    diffTWD: 553,
    diffPct: 1.9,
    cashSell: 18.09,
    cashBuy: 17.24,
    marketMid: 17.756312,
    bankMid: 17.665,
    spotAvailable: true,
  },
  THB: {
    exampleTWD: 30000,
    foreignAtCash: 29025,
    foreignAtMarketMid: 30779,
    foreignAtBankMid: 31962,
    diffForeign: 1754,
    diffTWD: 1710,
    diffPct: 6,
    cashSell: 1.0336,
    cashBuy: 0.8436,
    marketMid: 0.974702,
    bankMid: 0.9386,
    spotAvailable: true,
  },
  PHP: {
    exampleTWD: 30000,
    foreignAtCash: 51591,
    foreignAtMarketMid: 58217,
    foreignAtBankMid: 58196,
    diffForeign: 6626,
    diffTWD: 3414,
    diffPct: 12.8,
    cashSell: 0.5815,
    cashBuy: 0.4495,
    marketMid: 0.515316,
    bankMid: 0.5155,
    spotAvailable: false,
  },
  IDR: {
    exampleTWD: 30000,
    foreignAtCash: 14084507,
    foreignAtMarketMid: 16698541,
    foreignAtBankMid: 16853933,
    diffForeign: 2614034,
    diffTWD: 4696,
    diffPct: 18.6,
    cashSell: 0.00213,
    cashBuy: 0.00143,
    marketMid: 0.001797,
    bankMid: 0.00178,
    spotAvailable: false,
  },
  MYR: {
    exampleTWD: 30000,
    foreignAtCash: 3555,
    foreignAtMarketMid: 3763,
    foreignAtBankMid: 3908,
    diffForeign: 208,
    diffTWD: 1660,
    diffPct: 5.9,
    cashSell: 8.439,
    cashBuy: 6.914,
    marketMid: 7.972002,
    bankMid: 7.6765,
    spotAvailable: false,
  },
  VND: {
    exampleTWD: 30000,
    foreignAtCash: 20547945,
    foreignAtMarketMid: 23588202,
    foreignAtBankMid: 23904382,
    diffForeign: 3040257,
    diffTWD: 3867,
    diffPct: 14.8,
    cashSell: 0.00146,
    cashBuy: 0.00105,
    marketMid: 0.001272,
    bankMid: 0.001255,
    spotAvailable: false,
  },
} as const;

/** 牌告時間（台北時間，YYYY/MM/DD HH:mm:ss）：臺銀發布時間；來源未提供時為本站檢查時間 */
export const SEO_RATE_EXAMPLES_UPDATE_TIME = '2026/12/11 09:30:00';

/** 與 SEO_RATE_EXAMPLES_UPDATE_TIME 同一時間點的 ISO 8601，供 <time dateTime> */
export const SEO_RATE_EXAMPLES_UPDATE_TIME_ISO = '2026-12-11T01:30:00.000Z';

/** 臺灣銀行牌告發布時間（ISO 8601，供 <time dateTime>；來源未提供時為 null） */
export const SEO_RATE_EXAMPLES_SOURCE_PUBLISHED_AT: string | null = '2026-12-11T01:30:00.000Z';

export const SEO_RATE_EXAMPLES_BOARD_DATE: string | null = '2026-12-11';

/** 生成日期 */
export const SEO_RATE_EXAMPLES_DATE = '2026-12-11';
