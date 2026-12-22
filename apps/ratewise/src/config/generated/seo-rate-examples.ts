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
 * 匯率時間：2026/12/22 09:26:00
 * 生成日期：2026-12-22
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
    diffTWD: 260,
    diffPct: 0.9,
    cashSell: 33.345,
    cashBuy: 32.675,
    marketMid: 33.055666,
    bankMid: 33.01,
    spotAvailable: true,
  },
  JPY: {
    exampleTWD: 30000,
    foreignAtCash: 144161,
    foreignAtMarketMid: 146847,
    foreignAtBankMid: 148736,
    diffForeign: 2686,
    diffTWD: 549,
    diffPct: 1.9,
    cashSell: 0.2081,
    cashBuy: 0.1953,
    marketMid: 0.204295,
    bankMid: 0.2017,
    spotAvailable: true,
  },
  EUR: {
    exampleTWD: 30000,
    foreignAtCash: 836,
    foreignAtMarketMid: 849,
    foreignAtBankMid: 852,
    diffForeign: 13,
    diffTWD: 458,
    diffPct: 1.6,
    cashSell: 35.9,
    cashBuy: 34.56,
    marketMid: 35.351928,
    bankMid: 35.23,
    spotAvailable: true,
  },
  GBP: {
    exampleTWD: 30000,
    foreignAtCash: 695,
    foreignAtMarketMid: 710,
    foreignAtBankMid: 713,
    diffForeign: 15,
    diffTWD: 626,
    diffPct: 2.1,
    cashSell: 43.15,
    cashBuy: 41.03,
    marketMid: 42.249356,
    bankMid: 42.09,
    spotAvailable: true,
  },
  CNY: {
    exampleTWD: 30000,
    foreignAtCash: 6006,
    foreignAtMarketMid: 6078,
    foreignAtBankMid: 6105,
    diffForeign: 72,
    diffTWD: 355,
    diffPct: 1.2,
    cashSell: 4.995,
    cashBuy: 4.833,
    marketMid: 4.935834,
    bankMid: 4.914,
    spotAvailable: true,
  },
  KRW: {
    exampleTWD: 30000,
    foreignAtCash: 1112760,
    foreignAtMarketMid: 1210574,
    foreignAtBankMid: 1199520,
    diffForeign: 97814,
    diffTWD: 2424,
    diffPct: 8.8,
    cashSell: 0.02696,
    cashBuy: 0.02306,
    marketMid: 0.024782,
    bankMid: 0.02501,
    spotAvailable: false,
  },
  HKD: {
    exampleTWD: 30000,
    foreignAtCash: 7022,
    foreignAtMarketMid: 7112,
    foreignAtBankMid: 7194,
    diffForeign: 90,
    diffTWD: 377,
    diffPct: 1.3,
    cashSell: 4.272,
    cashBuy: 4.068,
    marketMid: 4.218377,
    bankMid: 4.17,
    spotAvailable: true,
  },
  AUD: {
    exampleTWD: 30000,
    foreignAtCash: 1373,
    foreignAtMarketMid: 1399,
    foreignAtBankMid: 1398,
    diffForeign: 26,
    diffTWD: 561,
    diffPct: 1.9,
    cashSell: 21.85,
    cashBuy: 21.07,
    marketMid: 21.441283,
    bankMid: 21.46,
    spotAvailable: true,
  },
  CAD: {
    exampleTWD: 30000,
    foreignAtCash: 1280,
    foreignAtMarketMid: 1307,
    foreignAtBankMid: 1306,
    diffForeign: 27,
    diffTWD: 619,
    diffPct: 2.1,
    cashSell: 23.43,
    cashBuy: 22.52,
    marketMid: 22.946306,
    bankMid: 22.975,
    spotAvailable: true,
  },
  SGD: {
    exampleTWD: 30000,
    foreignAtCash: 1165,
    foreignAtMarketMid: 1182,
    foreignAtBankMid: 1186,
    diffForeign: 17,
    diffTWD: 421,
    diffPct: 1.4,
    cashSell: 25.75,
    cashBuy: 24.84,
    marketMid: 25.388443,
    bankMid: 25.295,
    spotAvailable: true,
  },
  CHF: {
    exampleTWD: 30000,
    foreignAtCash: 778,
    foreignAtMarketMid: 787,
    foreignAtBankMid: 790,
    diffForeign: 9,
    diffTWD: 328,
    diffPct: 1.1,
    cashSell: 38.56,
    cashBuy: 37.36,
    marketMid: 38.138825,
    bankMid: 37.96,
    spotAvailable: true,
  },
  NZD: {
    exampleTWD: 30000,
    foreignAtCash: 1655,
    foreignAtMarketMid: 1691,
    foreignAtBankMid: 1694,
    diffForeign: 36,
    diffTWD: 643,
    diffPct: 2.2,
    cashSell: 18.13,
    cashBuy: 17.28,
    marketMid: 17.741506,
    bankMid: 17.705,
    spotAvailable: true,
  },
  THB: {
    exampleTWD: 30000,
    foreignAtCash: 29140,
    foreignAtMarketMid: 31031,
    foreignAtBankMid: 32103,
    diffForeign: 1891,
    diffTWD: 1828,
    diffPct: 6.5,
    cashSell: 1.0295,
    cashBuy: 0.8395,
    marketMid: 0.966774,
    bankMid: 0.9345,
    spotAvailable: true,
  },
  PHP: {
    exampleTWD: 30000,
    foreignAtCash: 51635,
    foreignAtMarketMid: 58333,
    foreignAtBankMid: 58252,
    diffForeign: 6698,
    diffTWD: 3445,
    diffPct: 13,
    cashSell: 0.581,
    cashBuy: 0.449,
    marketMid: 0.514291,
    bankMid: 0.515,
    spotAvailable: false,
  },
  IDR: {
    exampleTWD: 30000,
    foreignAtCash: 14084507,
    foreignAtMarketMid: 16718491,
    foreignAtBankMid: 16853933,
    diffForeign: 2633984,
    diffTWD: 4726,
    diffPct: 18.7,
    cashSell: 0.00213,
    cashBuy: 0.00143,
    marketMid: 0.001794,
    bankMid: 0.00178,
    spotAvailable: false,
  },
  MYR: {
    exampleTWD: 30000,
    foreignAtCash: 3567,
    foreignAtMarketMid: 3803,
    foreignAtBankMid: 3923,
    diffForeign: 236,
    diffTWD: 1859,
    diffPct: 6.6,
    cashSell: 8.41,
    cashBuy: 6.885,
    marketMid: 7.888737,
    bankMid: 7.6475,
    spotAvailable: false,
  },
  VND: {
    exampleTWD: 30000,
    foreignAtCash: 20689655,
    foreignAtMarketMid: 23699711,
    foreignAtBankMid: 24096386,
    diffForeign: 3010056,
    diffTWD: 3810,
    diffPct: 14.5,
    cashSell: 0.00145,
    cashBuy: 0.00104,
    marketMid: 0.001266,
    bankMid: 0.001245,
    spotAvailable: false,
  },
} as const;

/** 牌告時間（台北時間，YYYY/MM/DD HH:mm:ss）：臺銀發布時間；來源未提供時為本站檢查時間 */
export const SEO_RATE_EXAMPLES_UPDATE_TIME = '2026/12/22 09:26:00';

/** 與 SEO_RATE_EXAMPLES_UPDATE_TIME 同一時間點的 ISO 8601，供 <time dateTime> */
export const SEO_RATE_EXAMPLES_UPDATE_TIME_ISO = '2026-12-22T01:26:00.000Z';

/** 臺灣銀行牌告發布時間（ISO 8601，供 <time dateTime>；來源未提供時為 null） */
export const SEO_RATE_EXAMPLES_SOURCE_PUBLISHED_AT: string | null = '2026-12-22T01:26:00.000Z';

export const SEO_RATE_EXAMPLES_BOARD_DATE: string | null = '2026-12-22';

/** 生成日期 */
export const SEO_RATE_EXAMPLES_DATE = '2026-12-22';
