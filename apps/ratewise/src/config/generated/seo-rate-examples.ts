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
 * 匯率時間：2026/12/16 16:21:00
 * 生成日期：2026-12-16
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
    diffTWD: 226,
    diffPct: 0.8,
    cashSell: 33.37,
    cashBuy: 32.7,
    marketMid: 33.118066,
    bankMid: 33.035,
    spotAvailable: true,
  },
  JPY: {
    exampleTWD: 30000,
    foreignAtCash: 144370,
    foreignAtMarketMid: 146677,
    foreignAtBankMid: 148957,
    diffForeign: 2307,
    diffTWD: 472,
    diffPct: 1.6,
    cashSell: 0.2078,
    cashBuy: 0.195,
    marketMid: 0.204531,
    bankMid: 0.2014,
    spotAvailable: true,
  },
  EUR: {
    exampleTWD: 30000,
    foreignAtCash: 832,
    foreignAtMarketMid: 843,
    foreignAtBankMid: 848,
    diffForeign: 11,
    diffTWD: 369,
    diffPct: 1.2,
    cashSell: 36.05,
    cashBuy: 34.71,
    marketMid: 35.606195,
    bankMid: 35.38,
    spotAvailable: true,
  },
  GBP: {
    exampleTWD: 30000,
    foreignAtCash: 694,
    foreignAtMarketMid: 706,
    foreignAtBankMid: 712,
    diffForeign: 12,
    diffTWD: 490,
    diffPct: 1.7,
    cashSell: 43.22,
    cashBuy: 41.1,
    marketMid: 42.513392,
    bankMid: 42.16,
    spotAvailable: true,
  },
  CNY: {
    exampleTWD: 30000,
    foreignAtCash: 6008,
    foreignAtMarketMid: 6075,
    foreignAtBankMid: 6107,
    diffForeign: 67,
    diffTWD: 329,
    diffPct: 1.1,
    cashSell: 4.993,
    cashBuy: 4.831,
    marketMid: 4.938272,
    bankMid: 4.912,
    spotAvailable: true,
  },
  KRW: {
    exampleTWD: 30000,
    foreignAtCash: 1126549,
    foreignAtMarketMid: 1214861,
    foreignAtBankMid: 1215559,
    diffForeign: 88312,
    diffTWD: 2181,
    diffPct: 7.8,
    cashSell: 0.02663,
    cashBuy: 0.02273,
    marketMid: 0.024694,
    bankMid: 0.02468,
    spotAvailable: false,
  },
  HKD: {
    exampleTWD: 30000,
    foreignAtCash: 7019,
    foreignAtMarketMid: 7100,
    foreignAtBankMid: 7191,
    diffForeign: 81,
    diffTWD: 340,
    diffPct: 1.1,
    cashSell: 4.274,
    cashBuy: 4.07,
    marketMid: 4.225632,
    bankMid: 4.172,
    spotAvailable: true,
  },
  AUD: {
    exampleTWD: 30000,
    foreignAtCash: 1389,
    foreignAtMarketMid: 1407,
    foreignAtBankMid: 1414,
    diffForeign: 18,
    diffTWD: 388,
    diffPct: 1.3,
    cashSell: 21.6,
    cashBuy: 20.82,
    marketMid: 21.320598,
    bankMid: 21.21,
    spotAvailable: true,
  },
  CAD: {
    exampleTWD: 30000,
    foreignAtCash: 1286,
    foreignAtMarketMid: 1307,
    foreignAtBankMid: 1311,
    diffForeign: 21,
    diffTWD: 473,
    diffPct: 1.6,
    cashSell: 23.33,
    cashBuy: 22.42,
    marketMid: 22.962113,
    bankMid: 22.875,
    spotAvailable: true,
  },
  SGD: {
    exampleTWD: 30000,
    foreignAtCash: 1166,
    foreignAtMarketMid: 1178,
    foreignAtBankMid: 1186,
    diffForeign: 12,
    diffTWD: 328,
    diffPct: 1.1,
    cashSell: 25.74,
    cashBuy: 24.83,
    marketMid: 25.458897,
    bankMid: 25.285,
    spotAvailable: true,
  },
  CHF: {
    exampleTWD: 30000,
    foreignAtCash: 782,
    foreignAtMarketMid: 786,
    foreignAtBankMid: 794,
    diffForeign: 4,
    diffTWD: 179,
    diffPct: 0.6,
    cashSell: 38.38,
    cashBuy: 37.18,
    marketMid: 38.150465,
    bankMid: 37.78,
    spotAvailable: true,
  },
  NZD: {
    exampleTWD: 30000,
    foreignAtCash: 1663,
    foreignAtMarketMid: 1690,
    foreignAtBankMid: 1703,
    diffForeign: 27,
    diffTWD: 488,
    diffPct: 1.7,
    cashSell: 18.04,
    cashBuy: 17.19,
    marketMid: 17.746544,
    bankMid: 17.615,
    spotAvailable: true,
  },
  THB: {
    exampleTWD: 30000,
    foreignAtCash: 28972,
    foreignAtMarketMid: 30773,
    foreignAtBankMid: 31898,
    diffForeign: 1801,
    diffTWD: 1756,
    diffPct: 6.2,
    cashSell: 1.0355,
    cashBuy: 0.8455,
    marketMid: 0.974894,
    bankMid: 0.9405,
    spotAvailable: true,
  },
  PHP: {
    exampleTWD: 30000,
    foreignAtCash: 51423,
    foreignAtMarketMid: 57881,
    foreignAtBankMid: 57982,
    diffForeign: 6458,
    diffTWD: 3348,
    diffPct: 12.6,
    cashSell: 0.5834,
    cashBuy: 0.4514,
    marketMid: 0.518302,
    bankMid: 0.5174,
    spotAvailable: false,
  },
  IDR: {
    exampleTWD: 30000,
    foreignAtCash: 14423077,
    foreignAtMarketMid: 16698132,
    foreignAtBankMid: 17341040,
    diffForeign: 2275055,
    diffTWD: 4087,
    diffPct: 15.8,
    cashSell: 0.00208,
    cashBuy: 0.00138,
    marketMid: 0.001797,
    bankMid: 0.00173,
    spotAvailable: false,
  },
  MYR: {
    exampleTWD: 30000,
    foreignAtCash: 3568,
    foreignAtMarketMid: 3788,
    foreignAtBankMid: 3924,
    diffForeign: 220,
    diffTWD: 1740,
    diffPct: 6.2,
    cashSell: 8.408,
    cashBuy: 6.883,
    marketMid: 7.920353,
    bankMid: 7.6455,
    spotAvailable: false,
  },
  VND: {
    exampleTWD: 30000,
    foreignAtCash: 20979021,
    foreignAtMarketMid: 23599643,
    foreignAtBankMid: 24489796,
    diffForeign: 2620622,
    diffTWD: 3331,
    diffPct: 12.5,
    cashSell: 0.00143,
    cashBuy: 0.00102,
    marketMid: 0.001271,
    bankMid: 0.001225,
    spotAvailable: false,
  },
} as const;

/** 牌告時間（台北時間，YYYY/MM/DD HH:mm:ss）：臺銀發布時間；來源未提供時為本站檢查時間 */
export const SEO_RATE_EXAMPLES_UPDATE_TIME = '2026/12/16 16:21:00';

/** 與 SEO_RATE_EXAMPLES_UPDATE_TIME 同一時間點的 ISO 8601，供 <time dateTime> */
export const SEO_RATE_EXAMPLES_UPDATE_TIME_ISO = '2026-12-16T08:21:00.000Z';

/** 臺灣銀行牌告發布時間（ISO 8601，供 <time dateTime>；來源未提供時為 null） */
export const SEO_RATE_EXAMPLES_SOURCE_PUBLISHED_AT: string | null = '2026-12-16T08:21:00.000Z';

export const SEO_RATE_EXAMPLES_BOARD_DATE: string | null = '2026-12-16';

/** 生成日期 */
export const SEO_RATE_EXAMPLES_DATE = '2026-12-16';
