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
 * 匯率時間：2026/12/30 16:21:00
 * 生成日期：2026-12-30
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
    foreignAtMarketMid: 908,
    foreignAtBankMid: 909,
    diffForeign: 8,
    diffTWD: 250,
    diffPct: 0.8,
    cashSell: 33.33,
    cashBuy: 32.66,
    marketMid: 33.052388,
    bankMid: 32.995,
    spotAvailable: true,
  },
  JPY: {
    exampleTWD: 30000,
    foreignAtCash: 144858,
    foreignAtMarketMid: 147794,
    foreignAtBankMid: 149477,
    diffForeign: 2936,
    diffTWD: 596,
    diffPct: 2,
    cashSell: 0.2071,
    cashBuy: 0.1943,
    marketMid: 0.202985,
    bankMid: 0.2007,
    spotAvailable: true,
  },
  EUR: {
    exampleTWD: 30000,
    foreignAtCash: 842,
    foreignAtMarketMid: 852,
    foreignAtBankMid: 858,
    diffForeign: 10,
    diffTWD: 338,
    diffPct: 1.1,
    cashSell: 35.62,
    cashBuy: 34.28,
    marketMid: 35.218708,
    bankMid: 34.95,
    spotAvailable: true,
  },
  GBP: {
    exampleTWD: 30000,
    foreignAtCash: 698,
    foreignAtMarketMid: 711,
    foreignAtBankMid: 716,
    diffForeign: 13,
    diffTWD: 547,
    diffPct: 1.9,
    cashSell: 42.97,
    cashBuy: 40.85,
    marketMid: 42.186973,
    bankMid: 41.91,
    spotAvailable: true,
  },
  CNY: {
    exampleTWD: 30000,
    foreignAtCash: 5964,
    foreignAtMarketMid: 6057,
    foreignAtBankMid: 6062,
    diffForeign: 93,
    diffTWD: 460,
    diffPct: 1.6,
    cashSell: 5.03,
    cashBuy: 4.868,
    marketMid: 4.952947,
    bankMid: 4.949,
    spotAvailable: true,
  },
  KRW: {
    exampleTWD: 30000,
    foreignAtCash: 1111935,
    foreignAtMarketMid: 1208710,
    foreignAtBankMid: 1198562,
    diffForeign: 96775,
    diffTWD: 2402,
    diffPct: 8.7,
    cashSell: 0.02698,
    cashBuy: 0.02308,
    marketMid: 0.02482,
    bankMid: 0.02503,
    spotAvailable: false,
  },
  HKD: {
    exampleTWD: 30000,
    foreignAtCash: 7036,
    foreignAtMarketMid: 7123,
    foreignAtBankMid: 7208,
    diffForeign: 87,
    diffTWD: 367,
    diffPct: 1.2,
    cashSell: 4.264,
    cashBuy: 4.06,
    marketMid: 4.211856,
    bankMid: 4.162,
    spotAvailable: true,
  },
  AUD: {
    exampleTWD: 30000,
    foreignAtCash: 1376,
    foreignAtMarketMid: 1397,
    foreignAtBankMid: 1401,
    diffForeign: 21,
    diffTWD: 451,
    diffPct: 1.5,
    cashSell: 21.81,
    cashBuy: 21.03,
    marketMid: 21.482277,
    bankMid: 21.42,
    spotAvailable: true,
  },
  CAD: {
    exampleTWD: 30000,
    foreignAtCash: 1286,
    foreignAtMarketMid: 1306,
    foreignAtBankMid: 1311,
    diffForeign: 20,
    diffTWD: 468,
    diffPct: 1.6,
    cashSell: 23.33,
    cashBuy: 22.42,
    marketMid: 22.966331,
    bankMid: 22.875,
    spotAvailable: true,
  },
  SGD: {
    exampleTWD: 30000,
    foreignAtCash: 1166,
    foreignAtMarketMid: 1182,
    foreignAtBankMid: 1186,
    diffForeign: 16,
    diffTWD: 413,
    diffPct: 1.4,
    cashSell: 25.74,
    cashBuy: 24.83,
    marketMid: 25.385221,
    bankMid: 25.285,
    spotAvailable: true,
  },
  CHF: {
    exampleTWD: 30000,
    foreignAtCash: 780,
    foreignAtMarketMid: 787,
    foreignAtBankMid: 792,
    diffForeign: 7,
    diffTWD: 261,
    diffPct: 0.9,
    cashSell: 38.46,
    cashBuy: 37.26,
    marketMid: 38.125739,
    bankMid: 37.86,
    spotAvailable: true,
  },
  NZD: {
    exampleTWD: 30000,
    foreignAtCash: 1658,
    foreignAtMarketMid: 1692,
    foreignAtBankMid: 1698,
    diffForeign: 34,
    diffTWD: 590,
    diffPct: 2,
    cashSell: 18.09,
    cashBuy: 17.24,
    marketMid: 17.73427,
    bankMid: 17.665,
    spotAvailable: true,
  },
  THB: {
    exampleTWD: 30000,
    foreignAtCash: 29008,
    foreignAtMarketMid: 30886,
    foreignAtBankMid: 31942,
    diffForeign: 1878,
    diffTWD: 1824,
    diffPct: 6.5,
    cashSell: 1.0342,
    cashBuy: 0.8442,
    marketMid: 0.971304,
    bankMid: 0.9392,
    spotAvailable: true,
  },
  PHP: {
    exampleTWD: 30000,
    foreignAtCash: 51733,
    foreignAtMarketMid: 58302,
    foreignAtBankMid: 58377,
    diffForeign: 6569,
    diffTWD: 3380,
    diffPct: 12.7,
    cashSell: 0.5799,
    cashBuy: 0.4479,
    marketMid: 0.514566,
    bankMid: 0.5139,
    spotAvailable: false,
  },
  IDR: {
    exampleTWD: 30000,
    foreignAtCash: 14423077,
    foreignAtMarketMid: 16760440,
    foreignAtBankMid: 17341040,
    diffForeign: 2337363,
    diffTWD: 4184,
    diffPct: 16.2,
    cashSell: 0.00208,
    cashBuy: 0.00138,
    marketMid: 0.00179,
    bankMid: 0.00173,
    spotAvailable: false,
  },
  MYR: {
    exampleTWD: 30000,
    foreignAtCash: 3559,
    foreignAtMarketMid: 3780,
    foreignAtBankMid: 3913,
    diffForeign: 221,
    diffTWD: 1759,
    diffPct: 6.2,
    cashSell: 8.43,
    cashBuy: 6.905,
    marketMid: 7.935815,
    bankMid: 7.6675,
    spotAvailable: false,
  },
  VND: {
    exampleTWD: 30000,
    foreignAtCash: 20833333,
    foreignAtMarketMid: 23564740,
    foreignAtBankMid: 24291498,
    diffForeign: 2731407,
    diffTWD: 3477,
    diffPct: 13.1,
    cashSell: 0.00144,
    cashBuy: 0.00103,
    marketMid: 0.001273,
    bankMid: 0.001235,
    spotAvailable: false,
  },
} as const;

/** 牌告時間（台北時間，YYYY/MM/DD HH:mm:ss）：臺銀發布時間；來源未提供時為本站檢查時間 */
export const SEO_RATE_EXAMPLES_UPDATE_TIME = '2026/12/30 16:21:00';

/** 與 SEO_RATE_EXAMPLES_UPDATE_TIME 同一時間點的 ISO 8601，供 <time dateTime> */
export const SEO_RATE_EXAMPLES_UPDATE_TIME_ISO = '2026-12-30T08:21:00.000Z';

/** 臺灣銀行牌告發布時間（ISO 8601，供 <time dateTime>；來源未提供時為 null） */
export const SEO_RATE_EXAMPLES_SOURCE_PUBLISHED_AT: string | null = '2026-12-30T08:21:00.000Z';

export const SEO_RATE_EXAMPLES_BOARD_DATE: string | null = '2026-12-30';

/** 生成日期 */
export const SEO_RATE_EXAMPLES_DATE = '2026-12-30';
