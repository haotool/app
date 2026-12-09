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
 * 匯率時間：2026/12/09 22:21:00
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
    foreignAtMarketMid: 910,
    foreignAtBankMid: 910,
    diffForeign: 9,
    diffTWD: 287,
    diffPct: 1,
    cashSell: 33.285,
    cashBuy: 32.615,
    marketMid: 32.966308,
    bankMid: 32.95,
    spotAvailable: true,
  },
  JPY: {
    exampleTWD: 30000,
    foreignAtCash: 143954,
    foreignAtMarketMid: 146235,
    foreignAtBankMid: 148515,
    diffForeign: 2281,
    diffTWD: 468,
    diffPct: 1.6,
    cashSell: 0.2084,
    cashBuy: 0.1956,
    marketMid: 0.205149,
    bankMid: 0.202,
    spotAvailable: true,
  },
  EUR: {
    exampleTWD: 30000,
    foreignAtCash: 823,
    foreignAtMarketMid: 838,
    foreignAtBankMid: 838,
    diffForeign: 15,
    diffTWD: 537,
    diffPct: 1.8,
    cashSell: 36.46,
    cashBuy: 35.12,
    marketMid: 35.807641,
    bankMid: 35.79,
    spotAvailable: true,
  },
  GBP: {
    exampleTWD: 30000,
    foreignAtCash: 682,
    foreignAtMarketMid: 700,
    foreignAtBankMid: 698,
    diffForeign: 18,
    diffTWD: 782,
    diffPct: 2.7,
    cashSell: 44.02,
    cashBuy: 41.9,
    marketMid: 42.872454,
    bankMid: 42.96,
    spotAvailable: true,
  },
  CNY: {
    exampleTWD: 30000,
    foreignAtCash: 5987,
    foreignAtMarketMid: 6063,
    foreignAtBankMid: 6085,
    diffForeign: 76,
    diffTWD: 377,
    diffPct: 1.3,
    cashSell: 5.011,
    cashBuy: 4.849,
    marketMid: 4.948046,
    bankMid: 4.93,
    spotAvailable: true,
  },
  KRW: {
    exampleTWD: 30000,
    foreignAtCash: 1103753,
    foreignAtMarketMid: 1200456,
    foreignAtBankMid: 1189061,
    diffForeign: 96703,
    diffTWD: 2417,
    diffPct: 8.8,
    cashSell: 0.02718,
    cashBuy: 0.02328,
    marketMid: 0.02499,
    bankMid: 0.02523,
    spotAvailable: false,
  },
  HKD: {
    exampleTWD: 30000,
    foreignAtCash: 7034,
    foreignAtMarketMid: 7129,
    foreignAtBankMid: 7206,
    diffForeign: 95,
    diffTWD: 399,
    diffPct: 1.3,
    cashSell: 4.265,
    cashBuy: 4.061,
    marketMid: 4.208311,
    bankMid: 4.163,
    spotAvailable: true,
  },
  AUD: {
    exampleTWD: 30000,
    foreignAtCash: 1353,
    foreignAtMarketMid: 1384,
    foreignAtBankMid: 1377,
    diffForeign: 31,
    diffTWD: 666,
    diffPct: 2.3,
    cashSell: 22.17,
    cashBuy: 21.39,
    marketMid: 21.677867,
    bankMid: 21.78,
    spotAvailable: true,
  },
  CAD: {
    exampleTWD: 30000,
    foreignAtCash: 1270,
    foreignAtMarketMid: 1297,
    foreignAtBankMid: 1295,
    diffForeign: 27,
    diffTWD: 621,
    diffPct: 2.1,
    cashSell: 23.62,
    cashBuy: 22.71,
    marketMid: 23.131014,
    bankMid: 23.165,
    spotAvailable: true,
  },
  SGD: {
    exampleTWD: 30000,
    foreignAtCash: 1159,
    foreignAtMarketMid: 1177,
    foreignAtBankMid: 1180,
    diffForeign: 18,
    diffTWD: 452,
    diffPct: 1.5,
    cashSell: 25.88,
    cashBuy: 24.97,
    marketMid: 25.490046,
    bankMid: 25.425,
    spotAvailable: true,
  },
  CHF: {
    exampleTWD: 30000,
    foreignAtCash: 768,
    foreignAtMarketMid: 778,
    foreignAtBankMid: 780,
    diffForeign: 10,
    diffTWD: 382,
    diffPct: 1.3,
    cashSell: 39.04,
    cashBuy: 37.84,
    marketMid: 38.543072,
    bankMid: 38.44,
    spotAvailable: true,
  },
  NZD: {
    exampleTWD: 30000,
    foreignAtCash: 1639,
    foreignAtMarketMid: 1682,
    foreignAtBankMid: 1678,
    diffForeign: 43,
    diffTWD: 762,
    diffPct: 2.6,
    cashSell: 18.3,
    cashBuy: 17.45,
    marketMid: 17.835167,
    bankMid: 17.875,
    spotAvailable: true,
  },
  THB: {
    exampleTWD: 30000,
    foreignAtCash: 28958,
    foreignAtMarketMid: 30806,
    foreignAtBankMid: 31881,
    diffForeign: 1848,
    diffTWD: 1800,
    diffPct: 6.4,
    cashSell: 1.036,
    cashBuy: 0.846,
    marketMid: 0.97385,
    bankMid: 0.941,
    spotAvailable: true,
  },
  PHP: {
    exampleTWD: 30000,
    foreignAtCash: 51653,
    foreignAtMarketMid: 58423,
    foreignAtBankMid: 58275,
    diffForeign: 6770,
    diffTWD: 3476,
    diffPct: 13.1,
    cashSell: 0.5808,
    cashBuy: 0.4488,
    marketMid: 0.5135,
    bankMid: 0.5148,
    spotAvailable: false,
  },
  IDR: {
    exampleTWD: 30000,
    foreignAtCash: 14423077,
    foreignAtMarketMid: 16708243,
    foreignAtBankMid: 17341040,
    diffForeign: 2285166,
    diffTWD: 4103,
    diffPct: 15.8,
    cashSell: 0.00208,
    cashBuy: 0.00138,
    marketMid: 0.001796,
    bankMid: 0.00173,
    spotAvailable: false,
  },
  MYR: {
    exampleTWD: 30000,
    foreignAtCash: 3534,
    foreignAtMarketMid: 3771,
    foreignAtBankMid: 3883,
    diffForeign: 237,
    diffTWD: 1886,
    diffPct: 6.7,
    cashSell: 8.489,
    cashBuy: 6.964,
    marketMid: 7.955323,
    bankMid: 7.7265,
    spotAvailable: false,
  },
  VND: {
    exampleTWD: 30000,
    foreignAtCash: 20833333,
    foreignAtMarketMid: 23636854,
    foreignAtBankMid: 24291498,
    diffForeign: 2803521,
    diffTWD: 3558,
    diffPct: 13.5,
    cashSell: 0.00144,
    cashBuy: 0.00103,
    marketMid: 0.001269,
    bankMid: 0.001235,
    spotAvailable: false,
  },
} as const;

/** 牌告時間（台北時間，YYYY/MM/DD HH:mm:ss）：臺銀發布時間；來源未提供時為本站檢查時間 */
export const SEO_RATE_EXAMPLES_UPDATE_TIME = '2026/12/09 22:21:00';

/** 與 SEO_RATE_EXAMPLES_UPDATE_TIME 同一時間點的 ISO 8601，供 <time dateTime> */
export const SEO_RATE_EXAMPLES_UPDATE_TIME_ISO = '2026-12-09T14:21:00.000Z';

/** 臺灣銀行牌告發布時間（ISO 8601，供 <time dateTime>；來源未提供時為 null） */
export const SEO_RATE_EXAMPLES_SOURCE_PUBLISHED_AT: string | null = '2026-12-09T14:21:00.000Z';

export const SEO_RATE_EXAMPLES_BOARD_DATE: string | null = '2026-12-09';

/** 生成日期 */
export const SEO_RATE_EXAMPLES_DATE = '2026-12-10';
