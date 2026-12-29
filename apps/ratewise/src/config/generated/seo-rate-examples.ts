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
 * 匯率時間：2026/12/29 16:21:00
 * 生成日期：2026-12-29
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
    foreignAtMarketMid: 906,
    foreignAtBankMid: 910,
    diffForeign: 5,
    diffTWD: 169,
    diffPct: 0.6,
    cashSell: 33.3,
    cashBuy: 32.63,
    marketMid: 33.112583,
    bankMid: 32.965,
    spotAvailable: true,
  },
  JPY: {
    exampleTWD: 30000,
    foreignAtCash: 145068,
    foreignAtMarketMid: 147464,
    foreignAtBankMid: 149701,
    diffForeign: 2396,
    diffTWD: 488,
    diffPct: 1.7,
    cashSell: 0.2068,
    cashBuy: 0.194,
    marketMid: 0.203439,
    bankMid: 0.2004,
    spotAvailable: true,
  },
  EUR: {
    exampleTWD: 30000,
    foreignAtCash: 838,
    foreignAtMarketMid: 850,
    foreignAtBankMid: 854,
    diffForeign: 12,
    diffTWD: 427,
    diffPct: 1.4,
    cashSell: 35.8,
    cashBuy: 34.46,
    marketMid: 35.290796,
    bankMid: 35.13,
    spotAvailable: true,
  },
  GBP: {
    exampleTWD: 30000,
    foreignAtCash: 694,
    foreignAtMarketMid: 710,
    foreignAtBankMid: 712,
    diffForeign: 16,
    diffTWD: 678,
    diffPct: 2.3,
    cashSell: 43.2,
    cashBuy: 41.08,
    marketMid: 42.22438,
    bankMid: 42.14,
    spotAvailable: true,
  },
  CNY: {
    exampleTWD: 30000,
    foreignAtCash: 5981,
    foreignAtMarketMid: 6066,
    foreignAtBankMid: 6079,
    diffForeign: 85,
    diffTWD: 421,
    diffPct: 1.4,
    cashSell: 5.016,
    cashBuy: 4.854,
    marketMid: 4.945598,
    bankMid: 4.935,
    spotAvailable: true,
  },
  KRW: {
    exampleTWD: 30000,
    foreignAtCash: 1110289,
    foreignAtMarketMid: 1211275,
    foreignAtBankMid: 1196649,
    diffForeign: 100986,
    diffTWD: 2501,
    diffPct: 9.1,
    cashSell: 0.02702,
    cashBuy: 0.02312,
    marketMid: 0.024767,
    bankMid: 0.02507,
    spotAvailable: false,
  },
  HKD: {
    exampleTWD: 30000,
    foreignAtCash: 7039,
    foreignAtMarketMid: 7111,
    foreignAtBankMid: 7212,
    diffForeign: 72,
    diffTWD: 302,
    diffPct: 1,
    cashSell: 4.262,
    cashBuy: 4.058,
    marketMid: 4.219035,
    bankMid: 4.16,
    spotAvailable: true,
  },
  AUD: {
    exampleTWD: 30000,
    foreignAtCash: 1367,
    foreignAtMarketMid: 1391,
    foreignAtBankMid: 1392,
    diffForeign: 24,
    diffTWD: 519,
    diffPct: 1.8,
    cashSell: 21.94,
    cashBuy: 21.16,
    marketMid: 21.560088,
    bankMid: 21.55,
    spotAvailable: true,
  },
  CAD: {
    exampleTWD: 30000,
    foreignAtCash: 1280,
    foreignAtMarketMid: 1303,
    foreignAtBankMid: 1306,
    diffForeign: 23,
    diffTWD: 510,
    diffPct: 1.7,
    cashSell: 23.43,
    cashBuy: 22.52,
    marketMid: 23.031922,
    bankMid: 22.975,
    spotAvailable: true,
  },
  SGD: {
    exampleTWD: 30000,
    foreignAtCash: 1165,
    foreignAtMarketMid: 1181,
    foreignAtBankMid: 1186,
    diffForeign: 16,
    diffTWD: 413,
    diffPct: 1.4,
    cashSell: 25.76,
    cashBuy: 24.85,
    marketMid: 25.405213,
    bankMid: 25.305,
    spotAvailable: true,
  },
  CHF: {
    exampleTWD: 30000,
    foreignAtCash: 777,
    foreignAtMarketMid: 785,
    foreignAtBankMid: 789,
    diffForeign: 8,
    diffTWD: 298,
    diffPct: 1,
    cashSell: 38.62,
    cashBuy: 37.42,
    marketMid: 38.236531,
    bankMid: 38.02,
    spotAvailable: true,
  },
  NZD: {
    exampleTWD: 30000,
    foreignAtCash: 1652,
    foreignAtMarketMid: 1685,
    foreignAtBankMid: 1692,
    diffForeign: 33,
    diffTWD: 588,
    diffPct: 2,
    cashSell: 18.16,
    cashBuy: 17.31,
    marketMid: 17.804049,
    bankMid: 17.735,
    spotAvailable: true,
  },
  THB: {
    exampleTWD: 30000,
    foreignAtCash: 29008,
    foreignAtMarketMid: 30903,
    foreignAtBankMid: 31942,
    diffForeign: 1895,
    diffTWD: 1840,
    diffPct: 6.5,
    cashSell: 1.0342,
    cashBuy: 0.8442,
    marketMid: 0.970773,
    bankMid: 0.9392,
    spotAvailable: true,
  },
  PHP: {
    exampleTWD: 30000,
    foreignAtCash: 51697,
    foreignAtMarketMid: 58307,
    foreignAtBankMid: 58332,
    diffForeign: 6610,
    diffTWD: 3401,
    diffPct: 12.8,
    cashSell: 0.5803,
    cashBuy: 0.4483,
    marketMid: 0.514519,
    bankMid: 0.5143,
    spotAvailable: false,
  },
  IDR: {
    exampleTWD: 30000,
    foreignAtCash: 14423077,
    foreignAtMarketMid: 16729282,
    foreignAtBankMid: 17341040,
    diffForeign: 2306205,
    diffTWD: 4136,
    diffPct: 16,
    cashSell: 0.00208,
    cashBuy: 0.00138,
    marketMid: 0.001793,
    bankMid: 0.00173,
    spotAvailable: false,
  },
  MYR: {
    exampleTWD: 30000,
    foreignAtCash: 3556,
    foreignAtMarketMid: 3781,
    foreignAtBankMid: 3910,
    diffForeign: 225,
    diffTWD: 1781,
    diffPct: 6.3,
    cashSell: 8.436,
    cashBuy: 6.911,
    marketMid: 7.935248,
    bankMid: 7.6735,
    spotAvailable: false,
  },
  VND: {
    exampleTWD: 30000,
    foreignAtCash: 20833333,
    foreignAtMarketMid: 23562215,
    foreignAtBankMid: 24291498,
    diffForeign: 2728882,
    diffTWD: 3474,
    diffPct: 13.1,
    cashSell: 0.00144,
    cashBuy: 0.00103,
    marketMid: 0.001273,
    bankMid: 0.001235,
    spotAvailable: false,
  },
} as const;

/** 牌告時間（台北時間，YYYY/MM/DD HH:mm:ss）：臺銀發布時間；來源未提供時為本站檢查時間 */
export const SEO_RATE_EXAMPLES_UPDATE_TIME = '2026/12/29 16:21:00';

/** 與 SEO_RATE_EXAMPLES_UPDATE_TIME 同一時間點的 ISO 8601，供 <time dateTime> */
export const SEO_RATE_EXAMPLES_UPDATE_TIME_ISO = '2026-12-29T08:21:00.000Z';

/** 臺灣銀行牌告發布時間（ISO 8601，供 <time dateTime>；來源未提供時為 null） */
export const SEO_RATE_EXAMPLES_SOURCE_PUBLISHED_AT: string | null = '2026-12-29T08:21:00.000Z';

export const SEO_RATE_EXAMPLES_BOARD_DATE: string | null = '2026-12-29';

/** 生成日期 */
export const SEO_RATE_EXAMPLES_DATE = '2026-12-29';
