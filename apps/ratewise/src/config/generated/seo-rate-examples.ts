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
 * 匯率時間：2026/12/26 09:25:00
 * 生成日期：2026-12-27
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
    foreignAtBankMid: 910,
    diffForeign: 7,
    diffTWD: 249,
    diffPct: 0.8,
    cashSell: 33.31,
    cashBuy: 32.64,
    marketMid: 33.033827,
    bankMid: 32.975,
    spotAvailable: true,
  },
  JPY: {
    exampleTWD: 30000,
    foreignAtCash: 144439,
    foreignAtMarketMid: 147176,
    foreignAtBankMid: 149031,
    diffForeign: 2737,
    diffTWD: 558,
    diffPct: 1.9,
    cashSell: 0.2077,
    cashBuy: 0.1949,
    marketMid: 0.203838,
    bankMid: 0.2013,
    spotAvailable: true,
  },
  EUR: {
    exampleTWD: 30000,
    foreignAtCash: 836,
    foreignAtMarketMid: 850,
    foreignAtBankMid: 852,
    diffForeign: 14,
    diffTWD: 487,
    diffPct: 1.7,
    cashSell: 35.88,
    cashBuy: 34.54,
    marketMid: 35.297024,
    bankMid: 35.21,
    spotAvailable: true,
  },
  GBP: {
    exampleTWD: 30000,
    foreignAtCash: 694,
    foreignAtMarketMid: 711,
    foreignAtBankMid: 712,
    diffForeign: 17,
    diffTWD: 694,
    diffPct: 2.4,
    cashSell: 43.22,
    cashBuy: 41.1,
    marketMid: 42.220815,
    bankMid: 42.16,
    spotAvailable: true,
  },
  CNY: {
    exampleTWD: 30000,
    foreignAtCash: 5989,
    foreignAtMarketMid: 6072,
    foreignAtBankMid: 6088,
    diffForeign: 83,
    diffTWD: 409,
    diffPct: 1.4,
    cashSell: 5.009,
    cashBuy: 4.847,
    marketMid: 4.940711,
    bankMid: 4.928,
    spotAvailable: true,
  },
  KRW: {
    exampleTWD: 30000,
    foreignAtCash: 1113173,
    foreignAtMarketMid: 1210752,
    foreignAtBankMid: 1200000,
    diffForeign: 97579,
    diffTWD: 2418,
    diffPct: 8.8,
    cashSell: 0.02695,
    cashBuy: 0.02305,
    marketMid: 0.024778,
    bankMid: 0.025,
    spotAvailable: false,
  },
  HKD: {
    exampleTWD: 30000,
    foreignAtCash: 7036,
    foreignAtMarketMid: 7127,
    foreignAtBankMid: 7208,
    diffForeign: 91,
    diffTWD: 384,
    diffPct: 1.3,
    cashSell: 4.264,
    cashBuy: 4.06,
    marketMid: 4.209374,
    bankMid: 4.162,
    spotAvailable: true,
  },
  AUD: {
    exampleTWD: 30000,
    foreignAtCash: 1367,
    foreignAtMarketMid: 1393,
    foreignAtBankMid: 1391,
    diffForeign: 26,
    diffTWD: 564,
    diffPct: 1.9,
    cashSell: 21.95,
    cashBuy: 21.17,
    marketMid: 21.537335,
    bankMid: 21.56,
    spotAvailable: true,
  },
  CAD: {
    exampleTWD: 30000,
    foreignAtCash: 1279,
    foreignAtMarketMid: 1304,
    foreignAtBankMid: 1304,
    diffForeign: 25,
    diffTWD: 590,
    diffPct: 2,
    cashSell: 23.46,
    cashBuy: 22.55,
    marketMid: 22.998551,
    bankMid: 23.005,
    spotAvailable: true,
  },
  SGD: {
    exampleTWD: 30000,
    foreignAtCash: 1164,
    foreignAtMarketMid: 1181,
    foreignAtBankMid: 1185,
    diffForeign: 17,
    diffTWD: 431,
    diffPct: 1.5,
    cashSell: 25.77,
    cashBuy: 24.86,
    marketMid: 25.400051,
    bankMid: 25.315,
    spotAvailable: true,
  },
  CHF: {
    exampleTWD: 30000,
    foreignAtCash: 776,
    foreignAtMarketMid: 785,
    foreignAtBankMid: 788,
    diffForeign: 9,
    diffTWD: 361,
    diffPct: 1.2,
    cashSell: 38.68,
    cashBuy: 37.48,
    marketMid: 38.214613,
    bankMid: 38.08,
    spotAvailable: true,
  },
  NZD: {
    exampleTWD: 30000,
    foreignAtCash: 1647,
    foreignAtMarketMid: 1684,
    foreignAtBankMid: 1687,
    diffForeign: 37,
    diffTWD: 648,
    diffPct: 2.2,
    cashSell: 18.21,
    cashBuy: 17.36,
    marketMid: 17.816737,
    bankMid: 17.785,
    spotAvailable: true,
  },
  THB: {
    exampleTWD: 30000,
    foreignAtCash: 29092,
    foreignAtMarketMid: 30833,
    foreignAtBankMid: 32044,
    diffForeign: 1741,
    diffTWD: 1694,
    diffPct: 6,
    cashSell: 1.0312,
    cashBuy: 0.8412,
    marketMid: 0.972982,
    bankMid: 0.9362,
    spotAvailable: true,
  },
  PHP: {
    exampleTWD: 30000,
    foreignAtCash: 51582,
    foreignAtMarketMid: 58222,
    foreignAtBankMid: 58185,
    diffForeign: 6640,
    diffTWD: 3421,
    diffPct: 12.9,
    cashSell: 0.5816,
    cashBuy: 0.4496,
    marketMid: 0.515271,
    bankMid: 0.5156,
    spotAvailable: false,
  },
  IDR: {
    exampleTWD: 30000,
    foreignAtCash: 14423077,
    foreignAtMarketMid: 16741764,
    foreignAtBankMid: 17341040,
    diffForeign: 2318687,
    diffTWD: 4155,
    diffPct: 16.1,
    cashSell: 0.00208,
    cashBuy: 0.00138,
    marketMid: 0.001792,
    bankMid: 0.00173,
    spotAvailable: false,
  },
  MYR: {
    exampleTWD: 30000,
    foreignAtCash: 3553,
    foreignAtMarketMid: 3782,
    foreignAtBankMid: 3905,
    diffForeign: 229,
    diffTWD: 1815,
    diffPct: 6.4,
    cashSell: 8.444,
    cashBuy: 6.919,
    marketMid: 7.933108,
    bankMid: 7.6815,
    spotAvailable: false,
  },
  VND: {
    exampleTWD: 30000,
    foreignAtCash: 20833333,
    foreignAtMarketMid: 23608126,
    foreignAtBankMid: 24291498,
    diffForeign: 2774793,
    diffTWD: 3526,
    diffPct: 13.3,
    cashSell: 0.00144,
    cashBuy: 0.00103,
    marketMid: 0.001271,
    bankMid: 0.001235,
    spotAvailable: false,
  },
} as const;

/** 牌告時間（台北時間，YYYY/MM/DD HH:mm:ss）：臺銀發布時間；來源未提供時為本站檢查時間 */
export const SEO_RATE_EXAMPLES_UPDATE_TIME = '2026/12/26 09:25:00';

/** 與 SEO_RATE_EXAMPLES_UPDATE_TIME 同一時間點的 ISO 8601，供 <time dateTime> */
export const SEO_RATE_EXAMPLES_UPDATE_TIME_ISO = '2026-12-26T01:25:00.000Z';

/** 臺灣銀行牌告發布時間（ISO 8601，供 <time dateTime>；來源未提供時為 null） */
export const SEO_RATE_EXAMPLES_SOURCE_PUBLISHED_AT: string | null = '2026-12-26T01:25:00.000Z';

export const SEO_RATE_EXAMPLES_BOARD_DATE: string | null = '2026-12-26';

/** 生成日期 */
export const SEO_RATE_EXAMPLES_DATE = '2026-12-27';
