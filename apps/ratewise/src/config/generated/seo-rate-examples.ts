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
 * 匯率時間：2026/12/23 16:20:00
 * 生成日期：2026-12-23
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
    diffTWD: 236,
    diffPct: 0.8,
    cashSell: 33.365,
    cashBuy: 32.695,
    marketMid: 33.102718,
    bankMid: 33.03,
    spotAvailable: true,
  },
  JPY: {
    exampleTWD: 30000,
    foreignAtCash: 144092,
    foreignAtMarketMid: 146484,
    foreignAtBankMid: 148662,
    diffForeign: 2392,
    diffTWD: 490,
    diffPct: 1.7,
    cashSell: 0.2082,
    cashBuy: 0.1954,
    marketMid: 0.204801,
    bankMid: 0.2018,
    spotAvailable: true,
  },
  EUR: {
    exampleTWD: 30000,
    foreignAtCash: 837,
    foreignAtMarketMid: 848,
    foreignAtBankMid: 853,
    diffForeign: 11,
    diffTWD: 389,
    diffPct: 1.3,
    cashSell: 35.86,
    cashBuy: 34.52,
    marketMid: 35.394471,
    bankMid: 35.19,
    spotAvailable: true,
  },
  GBP: {
    exampleTWD: 30000,
    foreignAtCash: 695,
    foreignAtMarketMid: 709,
    foreignAtBankMid: 713,
    diffForeign: 14,
    diffTWD: 563,
    diffPct: 1.9,
    cashSell: 43.15,
    cashBuy: 41.03,
    marketMid: 42.340588,
    bankMid: 42.09,
    spotAvailable: true,
  },
  CNY: {
    exampleTWD: 30000,
    foreignAtCash: 6001,
    foreignAtMarketMid: 6090,
    foreignAtBankMid: 6100,
    diffForeign: 89,
    diffTWD: 437,
    diffPct: 1.5,
    cashSell: 4.999,
    cashBuy: 4.837,
    marketMid: 4.926108,
    bankMid: 4.918,
    spotAvailable: true,
  },
  KRW: {
    exampleTWD: 30000,
    foreignAtCash: 1116902,
    foreignAtMarketMid: 1212168,
    foreignAtBankMid: 1204336,
    diffForeign: 95266,
    diffTWD: 2358,
    diffPct: 8.5,
    cashSell: 0.02686,
    cashBuy: 0.02296,
    marketMid: 0.024749,
    bankMid: 0.02491,
    spotAvailable: false,
  },
  HKD: {
    exampleTWD: 30000,
    foreignAtCash: 7024,
    foreignAtMarketMid: 7100,
    foreignAtBankMid: 7196,
    diffForeign: 76,
    diffTWD: 320,
    diffPct: 1.1,
    cashSell: 4.271,
    cashBuy: 4.067,
    marketMid: 4.2254,
    bankMid: 4.169,
    spotAvailable: true,
  },
  AUD: {
    exampleTWD: 30000,
    foreignAtCash: 1372,
    foreignAtMarketMid: 1394,
    foreignAtBankMid: 1397,
    diffForeign: 22,
    diffTWD: 486,
    diffPct: 1.6,
    cashSell: 21.87,
    cashBuy: 21.09,
    marketMid: 21.515556,
    bankMid: 21.48,
    spotAvailable: true,
  },
  CAD: {
    exampleTWD: 30000,
    foreignAtCash: 1279,
    foreignAtMarketMid: 1300,
    foreignAtBankMid: 1305,
    diffForeign: 21,
    diffTWD: 487,
    diffPct: 1.7,
    cashSell: 23.45,
    cashBuy: 22.54,
    marketMid: 23.069115,
    bankMid: 22.995,
    spotAvailable: true,
  },
  SGD: {
    exampleTWD: 30000,
    foreignAtCash: 1165,
    foreignAtMarketMid: 1179,
    foreignAtBankMid: 1186,
    diffForeign: 14,
    diffTWD: 353,
    diffPct: 1.2,
    cashSell: 25.75,
    cashBuy: 24.84,
    marketMid: 25.446588,
    bankMid: 25.295,
    spotAvailable: true,
  },
  CHF: {
    exampleTWD: 30000,
    foreignAtCash: 778,
    foreignAtMarketMid: 784,
    foreignAtBankMid: 790,
    diffForeign: 6,
    diffTWD: 236,
    diffPct: 0.8,
    cashSell: 38.58,
    cashBuy: 37.38,
    marketMid: 38.276047,
    bankMid: 37.98,
    spotAvailable: true,
  },
  NZD: {
    exampleTWD: 30000,
    foreignAtCash: 1656,
    foreignAtMarketMid: 1683,
    foreignAtBankMid: 1695,
    diffForeign: 27,
    diffTWD: 491,
    diffPct: 1.7,
    cashSell: 18.12,
    cashBuy: 17.27,
    marketMid: 17.823406,
    bankMid: 17.695,
    spotAvailable: true,
  },
  THB: {
    exampleTWD: 30000,
    foreignAtCash: 29056,
    foreignAtMarketMid: 30881,
    foreignAtBankMid: 32000,
    diffForeign: 1825,
    diffTWD: 1774,
    diffPct: 6.3,
    cashSell: 1.0325,
    cashBuy: 0.8425,
    marketMid: 0.971457,
    bankMid: 0.9375,
    spotAvailable: true,
  },
  PHP: {
    exampleTWD: 30000,
    foreignAtCash: 51582,
    foreignAtMarketMid: 58286,
    foreignAtBankMid: 58185,
    diffForeign: 6704,
    diffTWD: 3450,
    diffPct: 13,
    cashSell: 0.5816,
    cashBuy: 0.4496,
    marketMid: 0.514706,
    bankMid: 0.5156,
    spotAvailable: false,
  },
  IDR: {
    exampleTWD: 30000,
    foreignAtCash: 14423077,
    foreignAtMarketMid: 16695704,
    foreignAtBankMid: 17341040,
    diffForeign: 2272627,
    diffTWD: 4084,
    diffPct: 15.8,
    cashSell: 0.00208,
    cashBuy: 0.00138,
    marketMid: 0.001797,
    bankMid: 0.00173,
    spotAvailable: false,
  },
  MYR: {
    exampleTWD: 30000,
    foreignAtCash: 3559,
    foreignAtMarketMid: 3785,
    foreignAtBankMid: 3913,
    diffForeign: 226,
    diffTWD: 1791,
    diffPct: 6.3,
    cashSell: 8.429,
    cashBuy: 6.904,
    marketMid: 7.925814,
    bankMid: 7.6665,
    spotAvailable: false,
  },
  VND: {
    exampleTWD: 30000,
    foreignAtCash: 20833333,
    foreignAtMarketMid: 23648708,
    foreignAtBankMid: 24291498,
    diffForeign: 2815375,
    diffTWD: 3571,
    diffPct: 13.5,
    cashSell: 0.00144,
    cashBuy: 0.00103,
    marketMid: 0.001269,
    bankMid: 0.001235,
    spotAvailable: false,
  },
} as const;

/** 牌告時間（台北時間，YYYY/MM/DD HH:mm:ss）：臺銀發布時間；來源未提供時為本站檢查時間 */
export const SEO_RATE_EXAMPLES_UPDATE_TIME = '2026/12/23 16:20:00';

/** 與 SEO_RATE_EXAMPLES_UPDATE_TIME 同一時間點的 ISO 8601，供 <time dateTime> */
export const SEO_RATE_EXAMPLES_UPDATE_TIME_ISO = '2026-12-23T08:20:00.000Z';

/** 臺灣銀行牌告發布時間（ISO 8601，供 <time dateTime>；來源未提供時為 null） */
export const SEO_RATE_EXAMPLES_SOURCE_PUBLISHED_AT: string | null = '2026-12-23T08:20:00.000Z';

export const SEO_RATE_EXAMPLES_BOARD_DATE: string | null = '2026-12-23';

/** 生成日期 */
export const SEO_RATE_EXAMPLES_DATE = '2026-12-23';
