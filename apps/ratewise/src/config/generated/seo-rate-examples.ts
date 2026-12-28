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
 * 匯率時間：2026/12/28 16:22:00
 * 生成日期：2026-12-28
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
    foreignAtBankMid: 910,
    diffForeign: 8,
    diffTWD: 241,
    diffPct: 0.8,
    cashSell: 33.315,
    cashBuy: 32.645,
    marketMid: 33.046927,
    bankMid: 32.98,
    spotAvailable: true,
  },
  JPY: {
    exampleTWD: 30000,
    foreignAtCash: 145138,
    foreignAtMarketMid: 147168,
    foreignAtBankMid: 149775,
    diffForeign: 2030,
    diffTWD: 414,
    diffPct: 1.4,
    cashSell: 0.2067,
    cashBuy: 0.1939,
    marketMid: 0.203849,
    bankMid: 0.2003,
    spotAvailable: true,
  },
  EUR: {
    exampleTWD: 30000,
    foreignAtCash: 837,
    foreignAtMarketMid: 850,
    foreignAtBankMid: 853,
    diffForeign: 13,
    diffTWD: 445,
    diffPct: 1.5,
    cashSell: 35.84,
    cashBuy: 34.5,
    marketMid: 35.308241,
    bankMid: 35.17,
    spotAvailable: true,
  },
  GBP: {
    exampleTWD: 30000,
    foreignAtCash: 696,
    foreignAtMarketMid: 711,
    foreignAtBankMid: 714,
    diffForeign: 15,
    diffTWD: 613,
    diffPct: 2.1,
    cashSell: 43.1,
    cashBuy: 40.98,
    marketMid: 42.219032,
    bankMid: 42.04,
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
    foreignAtCash: 1117735,
    foreignAtMarketMid: 1210839,
    foreignAtBankMid: 1205303,
    diffForeign: 93104,
    diffTWD: 2307,
    diffPct: 8.3,
    cashSell: 0.02684,
    cashBuy: 0.02294,
    marketMid: 0.024776,
    bankMid: 0.02489,
    spotAvailable: false,
  },
  HKD: {
    exampleTWD: 30000,
    foreignAtCash: 7036,
    foreignAtMarketMid: 7123,
    foreignAtBankMid: 7208,
    diffForeign: 87,
    diffTWD: 369,
    diffPct: 1.2,
    cashSell: 4.264,
    cashBuy: 4.06,
    marketMid: 4.211537,
    bankMid: 4.162,
    spotAvailable: true,
  },
  AUD: {
    exampleTWD: 30000,
    foreignAtCash: 1374,
    foreignAtMarketMid: 1394,
    foreignAtBankMid: 1399,
    diffForeign: 20,
    diffTWD: 447,
    diffPct: 1.5,
    cashSell: 21.84,
    cashBuy: 21.06,
    marketMid: 21.51463,
    bankMid: 21.45,
    spotAvailable: true,
  },
  CAD: {
    exampleTWD: 30000,
    foreignAtCash: 1280,
    foreignAtMarketMid: 1304,
    foreignAtBankMid: 1305,
    diffForeign: 24,
    diffTWD: 559,
    diffPct: 1.9,
    cashSell: 23.44,
    cashBuy: 22.53,
    marketMid: 23.003312,
    bankMid: 22.985,
    spotAvailable: true,
  },
  SGD: {
    exampleTWD: 30000,
    foreignAtCash: 1166,
    foreignAtMarketMid: 1181,
    foreignAtBankMid: 1187,
    diffForeign: 15,
    diffTWD: 366,
    diffPct: 1.2,
    cashSell: 25.72,
    cashBuy: 24.81,
    marketMid: 25.405859,
    bankMid: 25.265,
    spotAvailable: true,
  },
  CHF: {
    exampleTWD: 30000,
    foreignAtCash: 777,
    foreignAtMarketMid: 784,
    foreignAtBankMid: 790,
    diffForeign: 7,
    diffTWD: 260,
    diffPct: 0.9,
    cashSell: 38.59,
    cashBuy: 37.39,
    marketMid: 38.255547,
    bankMid: 37.99,
    spotAvailable: true,
  },
  NZD: {
    exampleTWD: 30000,
    foreignAtCash: 1657,
    foreignAtMarketMid: 1684,
    foreignAtBankMid: 1696,
    diffForeign: 27,
    diffTWD: 492,
    diffPct: 1.7,
    cashSell: 18.11,
    cashBuy: 17.26,
    marketMid: 17.812929,
    bankMid: 17.685,
    spotAvailable: true,
  },
  THB: {
    exampleTWD: 30000,
    foreignAtCash: 29118,
    foreignAtMarketMid: 30901,
    foreignAtBankMid: 32075,
    diffForeign: 1783,
    diffTWD: 1731,
    diffPct: 6.1,
    cashSell: 1.0303,
    cashBuy: 0.8403,
    marketMid: 0.970856,
    bankMid: 0.9353,
    spotAvailable: true,
  },
  PHP: {
    exampleTWD: 30000,
    foreignAtCash: 51697,
    foreignAtMarketMid: 58201,
    foreignAtBankMid: 58332,
    diffForeign: 6504,
    diffTWD: 3352,
    diffPct: 12.6,
    cashSell: 0.5803,
    cashBuy: 0.4483,
    marketMid: 0.515452,
    bankMid: 0.5143,
    spotAvailable: false,
  },
  IDR: {
    exampleTWD: 30000,
    foreignAtCash: 14423077,
    foreignAtMarketMid: 16737239,
    foreignAtBankMid: 17341040,
    diffForeign: 2314162,
    diffTWD: 4148,
    diffPct: 16,
    cashSell: 0.00208,
    cashBuy: 0.00138,
    marketMid: 0.001792,
    bankMid: 0.00173,
    spotAvailable: false,
  },
  MYR: {
    exampleTWD: 30000,
    foreignAtCash: 3561,
    foreignAtMarketMid: 3780,
    foreignAtBankMid: 3915,
    diffForeign: 219,
    diffTWD: 1739,
    diffPct: 6.2,
    cashSell: 8.425,
    cashBuy: 6.9,
    marketMid: 7.936508,
    bankMid: 7.6625,
    spotAvailable: false,
  },
  VND: {
    exampleTWD: 30000,
    foreignAtCash: 20833333,
    foreignAtMarketMid: 23556311,
    foreignAtBankMid: 24291498,
    diffForeign: 2722978,
    diffTWD: 3468,
    diffPct: 13.1,
    cashSell: 0.00144,
    cashBuy: 0.00103,
    marketMid: 0.001274,
    bankMid: 0.001235,
    spotAvailable: false,
  },
} as const;

/** 牌告時間（台北時間，YYYY/MM/DD HH:mm:ss）：臺銀發布時間；來源未提供時為本站檢查時間 */
export const SEO_RATE_EXAMPLES_UPDATE_TIME = '2026/12/28 16:22:00';

/** 與 SEO_RATE_EXAMPLES_UPDATE_TIME 同一時間點的 ISO 8601，供 <time dateTime> */
export const SEO_RATE_EXAMPLES_UPDATE_TIME_ISO = '2026-12-28T08:22:00.000Z';

/** 臺灣銀行牌告發布時間（ISO 8601，供 <time dateTime>；來源未提供時為 null） */
export const SEO_RATE_EXAMPLES_SOURCE_PUBLISHED_AT: string | null = '2026-12-28T08:22:00.000Z';

export const SEO_RATE_EXAMPLES_BOARD_DATE: string | null = '2026-12-28';

/** 生成日期 */
export const SEO_RATE_EXAMPLES_DATE = '2026-12-28';
